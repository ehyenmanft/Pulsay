import fs from 'node:fs';
import path from 'node:path';
import { createDatabaseConnector } from '@aws-amplifygen3/db-js';
import pg from 'pg';

// ============================================================================
// Persistencia Relacional de PulSay en PostgreSQL (Amplify Gen 3)
// - En Amplify Gen 3 (AMPLIFY_BACKEND_BRANCH_ARN + AMPLIFY_DATABASE_HOST):
//   usa 6 tablas relacionales normalizadas con índices y migración automática
//   sin pérdida desde la tabla legacy `pulsay_documents`.
// - En local / Docker / Tests: usa archivos JSON en disco.
// ============================================================================

const LEGACY_TABLE = 'pulsay_documents';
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
let tableCounts = {};

const wantsDb = () =>
  process.env.PULSAY_DB !== 'off' &&
  !process.env.PULSAY_TEST_MODE &&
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
    // El disco es caché auxiliar cuando Postgres está activo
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
      const p = new pg.Pool({ ...cfg, max: 4 });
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
  await p.query(`
    CREATE TABLE IF NOT EXISTS pulsay_users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      company TEXT NOT NULL DEFAULT '',
      avatar TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      meta_access_token TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_pulsay_users_email ON pulsay_users (email);

    CREATE TABLE IF NOT EXISTS pulsay_sessions (
      sid TEXT PRIMARY KEY,
      user_id TEXT NOT NULL DEFAULT '',
      mode TEXT NOT NULL DEFAULT 'pulsay',
      payload JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_pulsay_sessions_user ON pulsay_sessions (user_id);

    CREATE TABLE IF NOT EXISTS pulsay_revoked_sessions (
      sid TEXT PRIMARY KEY,
      expires_at BIGINT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pulsay_user_automations (
      user_id TEXT PRIMARY KEY,
      access_token TEXT NOT NULL DEFAULT '',
      page_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
      ig_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
      rules JSONB NOT NULL DEFAULT '[]'::jsonb,
      triggers JSONB NOT NULL DEFAULT '[]'::jsonb,
      threads_creds JSONB,
      extra JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS pulsay_scheduled_jobs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      page_id TEXT NOT NULL DEFAULT '',
      page_name TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      platforms JSONB NOT NULL DEFAULT '[]'::jsonb,
      scheduled_for TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      access_token TEXT NOT NULL DEFAULT '',
      published_at TEXT,
      error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_pulsay_scheduled_jobs_user ON pulsay_scheduled_jobs (user_id);
    CREATE INDEX IF NOT EXISTS idx_pulsay_scheduled_jobs_status ON pulsay_scheduled_jobs (status);

    CREATE TABLE IF NOT EXISTS pulsay_webhook_events (
      id TEXT PRIMARY KEY,
      received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      object TEXT NOT NULL DEFAULT 'unknown',
      entry JSONB NOT NULL DEFAULT '[]'::jsonb
    );
    CREATE INDEX IF NOT EXISTS idx_pulsay_webhook_events_received ON pulsay_webhook_events (received_at DESC);
  `);

  // Migración automática sin pérdida desde tabla legacy pulsay_documents (solo si existe y hay datos por migrar)
  try {
    const legacyCheck = await p.query(`SELECT to_regclass($1) AS tbl`, [LEGACY_TABLE]);
    if (legacyCheck.rows?.[0]?.tbl) {
      const existingCounts = await p.query(`
        SELECT
          (SELECT count(*)::int FROM pulsay_users) AS users,
          (SELECT count(*)::int FROM pulsay_user_automations) AS automations,
          (SELECT count(*)::int FROM pulsay_scheduled_jobs) AS jobs,
          (SELECT count(*)::int FROM pulsay_webhook_events) AS webhooks
      `);
      const c = existingCounts.rows[0] || {};
      const isEmpty = (c.users || 0) === 0 && (c.automations || 0) === 0 && (c.jobs || 0) === 0 && (c.webhooks || 0) === 0;
      if (isEmpty) {
        const legacyRows = await p.query(`SELECT key, value FROM ${LEGACY_TABLE}`);
        for (const row of legacyRows.rows || []) {
          await syncRelationalDoc(p, row.key, row.value);
        }
      }
    }
  } catch {
    // Continuar aunque no exista tabla legacy
  }

  schemaReady = true;
}

async function hydrateFromRelational(p) {
  const [usersRes, sessionsRes, revokedRes, autoRes, jobsRes, whRes] = await Promise.all([
    p.query(`SELECT id, email, name, phone, company, avatar, password_hash, meta_access_token, created_at, updated_at FROM pulsay_users ORDER BY created_at ASC`),
    p.query(`SELECT sid, payload FROM pulsay_sessions`),
    p.query(`SELECT sid, expires_at FROM pulsay_revoked_sessions WHERE expires_at >= $1`, [Date.now()]),
    p.query(`SELECT user_id, access_token, page_ids, ig_ids, rules, triggers, threads_creds, extra, updated_at FROM pulsay_user_automations`),
    p.query(`SELECT id, user_id, page_id, page_name, message, image_url, platforms, scheduled_for, status, access_token, published_at, error FROM pulsay_scheduled_jobs ORDER BY created_at DESC`),
    p.query(`SELECT id, received_at, object, entry FROM pulsay_webhook_events ORDER BY received_at DESC LIMIT 200`),
  ]);

  const users = usersRes.rows.map((r) => ({
    id: r.id,
    email: r.email,
    name: r.name,
    phone: r.phone || '',
    company: r.company || '',
    avatar: r.avatar || '',
    passwordHash: r.password_hash,
    ...(r.meta_access_token ? { metaAccessToken: r.meta_access_token } : {}),
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : r.updated_at,
  }));

  const sessions = {};
  for (const r of sessionsRes.rows) {
    sessions[r.sid] = r.payload;
  }
  const revoked = {};
  for (const r of revokedRes.rows) {
    revoked[r.sid] = Number(r.expires_at);
  }
  sessions._revoked = revoked;

  const automations = {};
  for (const r of autoRes.rows) {
    automations[r.user_id] = {
      ...(r.extra && typeof r.extra === 'object' ? r.extra : {}),
      accessToken: r.access_token || '',
      pageIds: Array.isArray(r.page_ids) ? r.page_ids : [],
      igIds: Array.isArray(r.ig_ids) ? r.ig_ids : [],
      rules: Array.isArray(r.rules) ? r.rules : [],
      triggers: Array.isArray(r.triggers) ? r.triggers : [],
      ...(r.threads_creds ? { threadsCreds: r.threads_creds } : {}),
      updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : r.updated_at,
    };
  }

  const jobs = jobsRes.rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    pageId: r.page_id,
    pageName: r.page_name,
    message: r.message,
    imageUrl: r.image_url || '',
    platforms: Array.isArray(r.platforms) ? r.platforms : ['Facebook'],
    scheduledFor: r.scheduled_for,
    status: r.status,
    accessToken: r.access_token || '',
    ...(r.published_at ? { publishedAt: r.published_at } : {}),
    ...(r.error ? { error: r.error } : {}),
  }));

  const webhooks = whRes.rows.map((r) => ({
    id: r.id,
    receivedAt: r.received_at instanceof Date ? r.received_at.toISOString() : r.received_at,
    object: r.object,
    entry: Array.isArray(r.entry) ? r.entry : [],
  }));

  tableCounts = {
    users: users.length,
    sessions: sessionsRes.rows.length,
    automations: autoRes.rows.length,
    scheduledJobs: jobs.length,
    webhookEvents: webhooks.length,
  };

  const hydrated = {
    'users.json': users,
    'sessions.json': sessions,
    'user-automation.json': automations,
    'scheduled-queue.json': jobs,
    'webhook-events.json': webhooks,
  };
  for (const [k, v] of Object.entries(hydrated)) {
    if (!dirtyGen.has(k)) docs.set(k, v);
  }
}

async function syncRelationalDoc(p, name, value) {
  const client = await p.connect();
  try {
    await client.query('BEGIN');

    if (name === 'users.json' && Array.isArray(value)) {
      const ids = [];
      for (const u of value) {
        if (!u?.id || !u?.email) continue;
        ids.push(u.id);
        await client.query(
          `INSERT INTO pulsay_users (id, email, name, phone, company, avatar, password_hash, meta_access_token, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::timestamptz, now()), now())
           ON CONFLICT (id) DO UPDATE SET
             email = EXCLUDED.email,
             name = EXCLUDED.name,
             phone = EXCLUDED.phone,
             company = EXCLUDED.company,
             avatar = EXCLUDED.avatar,
             password_hash = EXCLUDED.password_hash,
             meta_access_token = EXCLUDED.meta_access_token,
             updated_at = now()`,
          [
            u.id,
            u.email,
            u.name || '',
            u.phone || '',
            u.company || '',
            u.avatar || '',
            u.passwordHash || '',
            u.metaAccessToken || '',
            u.createdAt || null,
          ]
        );
      }
      if (ids.length > 0) {
        await client.query(`DELETE FROM pulsay_users WHERE NOT (id = ANY($1::text[]))`, [ids]);
      }
    } else if (name === 'sessions.json' && value && typeof value === 'object') {
      const sids = [];
      for (const [sid, payload] of Object.entries(value)) {
        if (sid === '_revoked' || !payload || typeof payload !== 'object') continue;
        sids.push(sid);
        await client.query(
          `INSERT INTO pulsay_sessions (sid, user_id, mode, payload, updated_at)
           VALUES ($1, $2, $3, $4::jsonb, now())
           ON CONFLICT (sid) DO UPDATE SET
             user_id = EXCLUDED.user_id,
             mode = EXCLUDED.mode,
             payload = EXCLUDED.payload,
             updated_at = now()`,
          [sid, String(payload.user?.id || ''), String(payload.mode || 'pulsay'), JSON.stringify(payload)]
        );
      }
      if (sids.length > 0) {
        await client.query(`DELETE FROM pulsay_sessions WHERE NOT (sid = ANY($1::text[]))`, [sids]);
      } else {
        await client.query(`DELETE FROM pulsay_sessions`);
      }

      const revoked = value._revoked && typeof value._revoked === 'object' ? value._revoked : {};
      await client.query(`DELETE FROM pulsay_revoked_sessions WHERE expires_at < $1`, [Date.now()]);
      for (const [rsid, exp] of Object.entries(revoked)) {
        await client.query(
          `INSERT INTO pulsay_revoked_sessions (sid, expires_at) VALUES ($1, $2)
           ON CONFLICT (sid) DO UPDATE SET expires_at = EXCLUDED.expires_at`,
          [rsid, Number(exp)]
        );
      }
    } else if (name === 'user-automation.json' && value && typeof value === 'object') {
      for (const [uid, st] of Object.entries(value)) {
        if (!uid || !st || typeof st !== 'object') continue;
        const { accessToken, pageIds, igIds, rules, triggers, threadsCreds, updatedAt: _u, ...extra } = st;
        await client.query(
          `INSERT INTO pulsay_user_automations (user_id, access_token, page_ids, ig_ids, rules, triggers, threads_creds, extra, updated_at)
           VALUES ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, now())
           ON CONFLICT (user_id) DO UPDATE SET
             access_token = EXCLUDED.access_token,
             page_ids = EXCLUDED.page_ids,
             ig_ids = EXCLUDED.ig_ids,
             rules = EXCLUDED.rules,
             triggers = EXCLUDED.triggers,
             threads_creds = EXCLUDED.threads_creds,
             extra = EXCLUDED.extra,
             updated_at = now()`,
          [
            uid,
            accessToken || '',
            JSON.stringify(Array.isArray(pageIds) ? pageIds : []),
            JSON.stringify(Array.isArray(igIds) ? igIds : []),
            JSON.stringify(Array.isArray(rules) ? rules : []),
            JSON.stringify(Array.isArray(triggers) ? triggers : []),
            threadsCreds ? JSON.stringify(threadsCreds) : null,
            JSON.stringify(extra || {}),
          ]
        );
      }
    } else if (name === 'scheduled-queue.json' && Array.isArray(value)) {
      const ids = [];
      for (const j of value) {
        if (!j?.id) continue;
        ids.push(j.id);
        await client.query(
          `INSERT INTO pulsay_scheduled_jobs (id, user_id, page_id, page_name, message, image_url, platforms, scheduled_for, status, access_token, published_at, error)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12)
           ON CONFLICT (id) DO UPDATE SET
             status = EXCLUDED.status,
             published_at = EXCLUDED.published_at,
             error = EXCLUDED.error,
             message = EXCLUDED.message,
             image_url = EXCLUDED.image_url,
             platforms = EXCLUDED.platforms,
             scheduled_for = EXCLUDED.scheduled_for`,
          [
            j.id,
            String(j.userId || ''),
            String(j.pageId || ''),
            String(j.pageName || ''),
            String(j.message || ''),
            String(j.imageUrl || ''),
            JSON.stringify(Array.isArray(j.platforms) ? j.platforms : ['Facebook']),
            String(j.scheduledFor || ''),
            String(j.status || 'PENDING'),
            String(j.accessToken || ''),
            j.publishedAt || null,
            j.error || null,
          ]
        );
      }
      if (ids.length > 0) {
        await client.query(`DELETE FROM pulsay_scheduled_jobs WHERE NOT (id = ANY($1::text[]))`, [ids]);
      } else {
        await client.query(`DELETE FROM pulsay_scheduled_jobs`);
      }
    } else if (name === 'webhook-events.json' && Array.isArray(value)) {
      for (const ev of value.slice(0, 200)) {
        if (!ev?.id) continue;
        await client.query(
          `INSERT INTO pulsay_webhook_events (id, received_at, object, entry)
           VALUES ($1, COALESCE($2::timestamptz, now()), $3, $4::jsonb)
           ON CONFLICT (id) DO NOTHING`,
          [ev.id, ev.receivedAt || null, String(ev.object || 'unknown'), JSON.stringify(ev.entry || [])]
        );
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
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
      await hydrateFromRelational(p);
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
    await syncRelationalDoc(p, name, docs.get(name));
    if (dirtyGen.get(name) === gen) {
      dirtyGen.delete(name);
    }
  }
}

export function persistenceStatus() {
  return {
    driver: isDbActive() ? 'postgres' : 'file',
    schema: isDbActive() ? 'relational-v2' : 'json-file',
    connected: isDbActive() ? Boolean(pool) && schemaReady && !lastError : true,
    tables: isDbActive() ? tableCounts : undefined,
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
