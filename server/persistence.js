import fs from 'node:fs';
import path from 'node:path';
import { createDatabaseConnector } from '@aws-amplifygen3/db-js';
import pg from 'pg';

// ============================================================================
// Persistencia de documentos JSON de PulSay
// - En AWS Amplify Gen 3 (AMPLIFY_BACKEND_BRANCH_ARN + AMPLIFY_DATABASE_HOST):
//   usa el PostgreSQL administrado de la rama mediante @aws-amplifygen3/db-js.
// - En local / Docker / Render: usa archivos JSON en disco (comportamiento previo).
// El código de negocio sigue siendo síncrono: se hidrata una caché en memoria al
// inicio de cada petición y los cambios se escriben en Postgres antes de responder.
// ============================================================================

const TABLE = 'pulsay_documents';
const HYDRATE_TTL_MS = 1500;

const docs = new Map();
const dirtyGen = new Map();
let writeSeq = 0;

let pool = null;
let poolPromise = null;
let schemaReady = false;
let lastHydrateAt = 0;
let hydratePromise = null;
let lastError = '';
let dbDisabledReason = '';

const wantsDb = () =>
  process.env.PULSAY_DB !== 'off' &&
  Boolean(process.env.AMPLIFY_BACKEND_BRANCH_ARN && process.env.AMPLIFY_DATABASE_HOST);

function docName(filePath) {
  return path.basename(String(filePath));
}

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function readFromDisk(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

function writeToDisk(filePath, value) {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(value, null, 2), 'utf-8');
  } catch {
    // El disco es solo caché cuando Postgres está activo
  }
}

export function isDbActive() {
  return wantsDb() && !dbDisabledReason;
}

async function getPool() {
  if (pool) return pool;
  if (!poolPromise) {
    poolPromise = (async () => {
      const connector = createDatabaseConnector();
      const cfg = await connector.pgConfig();
      const p = new pg.Pool({ ...cfg, max: 3 });
      p.on('error', (err) => {
        lastError = err.message;
      });
      pool = p;
      return p;
    })().catch((err) => {
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

async function ensureSchema(p) {
  if (schemaReady) return;
  await p.query(
    `CREATE TABLE IF NOT EXISTS ${TABLE} (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`
  );
  schemaReady = true;
}

export function readDoc(filePath, fallback) {
  if (!isDbActive()) return readFromDisk(filePath, fallback);
  const name = docName(filePath);
  return docs.has(name) ? clone(docs.get(name)) : fallback;
}

export function writeDoc(filePath, value) {
  writeToDisk(filePath, value);
  if (!isDbActive()) return;
  const name = docName(filePath);
  docs.set(name, clone(value));
  dirtyGen.set(name, ++writeSeq);
}

export async function hydrateDocs(force = false) {
  if (!isDbActive()) return;
  if (!force && Date.now() - lastHydrateAt < HYDRATE_TTL_MS) return;
  if (hydratePromise) return hydratePromise;
  hydratePromise = (async () => {
    try {
      const p = await getPool();
      await ensureSchema(p);
      const { rows } = await p.query(`SELECT key, value FROM ${TABLE}`);
      for (const row of rows) {
        if (!dirtyGen.has(row.key)) docs.set(row.key, row.value);
      }
      lastHydrateAt = Date.now();
      lastError = '';
    } catch (err) {
      lastError = err.message;
      throw err;
    } finally {
      hydratePromise = null;
    }
  })();
  return hydratePromise;
}

export async function flushDocs() {
  if (!isDbActive() || dirtyGen.size === 0) return;
  const p = await getPool();
  await ensureSchema(p);
  const snapshot = [...dirtyGen.entries()];
  for (const [name, gen] of snapshot) {
    const payload = JSON.stringify(docs.get(name) ?? null);
    await p.query(
      `INSERT INTO ${TABLE} (key, value, updated_at) VALUES ($1, $2::jsonb, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [name, payload]
    );
    if (dirtyGen.get(name) === gen) {
      dirtyGen.delete(name);
    }
  }
}

export function persistenceStatus() {
  return {
    driver: isDbActive() ? 'postgres' : 'file',
    connected: isDbActive() ? Boolean(pool) && schemaReady && !lastError : true,
    documents: isDbActive() ? docs.size : undefined,
    lastError: lastError || undefined,
  };
}

// Middleware Express: hidrata antes de la petición y persiste antes de responder
export function persistenceMiddleware() {
  return async (req, res, next) => {
    if (!isDbActive()) return next();
    const isHealth = req.path === '/health' || req.path === '/auth/config-status';
    try {
      await hydrateDocs();
    } catch {
      if (!isHealth) {
        return res.status(503).json({ error: 'Base de datos no disponible temporalmente. Intenta de nuevo.' });
      }
    }

    const wrap = (fnName) => {
      const original = res[fnName].bind(res);
      res[fnName] = (...args) => {
        flushDocs()
          .then(() => original(...args))
          .catch((err) => {
            lastError = err.message;
            if (!res.headersSent) {
              res.status(503);
              if (fnName === 'json') return original({ error: 'Error al guardar en base de datos. Intenta de nuevo.' });
              return res.end('Error al guardar en base de datos');
            }
          });
        return res;
      };
    };
    wrap('json');
    wrap('redirect');
    wrap('sendStatus');
    next();
  };
}
