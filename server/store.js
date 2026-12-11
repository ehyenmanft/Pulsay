import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readDoc, writeDoc } from './persistence.js';

export const IS_SERVERLESS = Boolean(
  process.env.AMPLIFY_COMPUTE ||
    process.env.AMPLIFY_BACKEND_URL ||
    process.env.AMPLIFY_APP_URL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.AWS_EXECUTION_ENV ||
    process.env.LAMBDA_TASK_ROOT
);

export function resolveDataDir() {
  if (process.env.PULSAY_DATA_DIR) {
    return path.resolve(process.env.PULSAY_DATA_DIR);
  }
  if (IS_SERVERLESS) {
    return path.join(os.tmpdir(), 'pulsay-data');
  }
  const preferred = path.resolve(process.cwd(), 'data');
  try {
    if (!fs.existsSync(preferred)) {
      fs.mkdirSync(preferred, { recursive: true });
    }
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    return path.join(os.tmpdir(), 'pulsay-data');
  }
}

export const DATA_DIR = resolveDataDir();
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const AUTOMATION_FILE = path.join(DATA_DIR, 'user-automation.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadSessions() {
  ensureDataDir();
  return readDoc(SESSIONS_FILE, {}) || {};
}

function saveSessions(sessions) {
  ensureDataDir();
  writeDoc(SESSIONS_FILE, sessions);
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

const getSecret = () => {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (IS_SERVERLESS || process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET obligatorio (mínimo 16 caracteres) en producción.');
  }
  return secret || 'dev-meta-gemini-secret-change-me';
};

const getEncryptionKey = () => crypto.createHash('sha256').update(getSecret()).digest();

export function sealSessionToken(sessionObj) {
  if (!sessionObj || typeof sessionObj !== 'object') return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const withExp = {
    ...sessionObj,
    exp: sessionObj.exp || Date.now() + SESSION_TTL_MS,
  };
  const payload = Buffer.from(JSON.stringify(withExp), 'utf8');
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `s2.${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function unsealSessionToken(token) {
  if (!token || typeof token !== 'string' || !token.startsWith('s2.')) return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [, ivB64, tagB64, dataB64] = parts;
  try {
    const iv = Buffer.from(ivB64, 'base64url');
    const tag = Buffer.from(tagB64, 'base64url');
    const encrypted = Buffer.from(dataB64, 'base64url');
    if (iv.length !== 12 || tag.length !== 16) return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    const parsed = JSON.parse(decrypted.toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.exp && Date.now() > Number(parsed.exp)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function signSessionId(sid) {
  const sig = crypto.createHmac('sha256', getSecret()).update(sid).digest('hex');
  return `${sid}.${sig}`;
}

export function verifySignedSessionId(token) {
  if (!token || !token.includes('.') || token.startsWith('s2.')) return null;
  const [sid, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', getSecret()).update(sid).digest('hex');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return sid;
}

export function createSession(userPayload) {
  const sessions = loadSessions();
  const sid = crypto.randomUUID();
  sessions[sid] = {
    sid,
    createdAt: new Date().toISOString(),
    ...userPayload,
  };
  saveSessions(sessions);
  return sid;
}

export function getSession(sid) {
  if (!sid) return null;
  const sessions = loadSessions();
  return sessions[sid] || null;
}

export function updateSession(sid, patch) {
  const sessions = loadSessions();
  if (!sessions[sid]) return null;
  sessions[sid] = { ...sessions[sid], ...patch };
  saveSessions(sessions);
  return sessions[sid];
}

export function deleteSession(sid) {
  if (!sid) return;
  const sessions = loadSessions();
  if (sessions[sid]) {
    delete sessions[sid];
  }
  const now = Date.now();
  const revoked = sessions._revoked && typeof sessions._revoked === 'object' ? { ...sessions._revoked } : {};
  for (const [k, exp] of Object.entries(revoked)) {
    if (Number(exp) < now) delete revoked[k];
  }
  revoked[sid] = now + SESSION_TTL_MS;
  sessions._revoked = revoked;
  saveSessions(sessions);
}

export function isSessionRevoked(sid) {
  if (!sid) return false;
  const sessions = loadSessions();
  const exp = sessions._revoked?.[sid];
  return Boolean(exp && Number(exp) >= Date.now());
}

// ============================================================================
// Persistencia de Usuarios PulSay (Multi-dispositivo en servidor)
// ============================================================================
function loadJsonMap(filePath, fallback) {
  ensureDataDir();
  const value = readDoc(filePath, fallback);
  return value ?? fallback;
}

function saveJsonMap(filePath, value) {
  ensureDataDir();
  writeDoc(filePath, value);
}

function hashPasswordScrypt(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function registerServerUser({ fullName, email, phone = '', company = '', password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(fullName || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanCompany = String(company || '').trim();

  if (!cleanName || !cleanEmail) {
    throw new Error('Completa tu nombre y correo electrónico.');
  }
  if (!password || String(password).length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.');
  }

  const users = loadJsonMap(USERS_FILE, []);
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('Ya existe una cuenta registrada con ese correo electrónico.');
  }

  const userRecord = {
    id: `usr_${crypto.randomUUID().slice(0, 12)}`,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    company: cleanCompany,
    passwordHash: hashPasswordScrypt(password),
    createdAt: new Date().toISOString(),
  };
  users.push(userRecord);
  saveJsonMap(USERS_FILE, users);

  return {
    id: userRecord.id,
    name: userRecord.name,
    email: userRecord.email,
    phone: userRecord.phone,
    company: userRecord.company,
    avatar: '',
    mode: 'pulsay',
    metaConnected: false,
    role: cleanCompany || 'Cuenta PulSay',
  };
}

export function loginServerUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Ingresa tu correo electrónico y contraseña.');
  }
  const users = loadJsonMap(USERS_FILE, []);
  const found = users.find((u) => u.email === cleanEmail);
  if (!found || !verifyPasswordScrypt(password, found.passwordHash)) {
    throw new Error('Correo electrónico o contraseña incorrectos.');
  }
  return {
    id: found.id,
    name: found.name,
    email: found.email,
    phone: found.phone || '',
    company: found.company || '',
    avatar: found.avatar || '',
    mode: found.metaAccessToken ? 'meta' : 'pulsay',
    metaConnected: Boolean(found.metaAccessToken),
    role: found.company || (found.metaAccessToken ? 'Cuenta Meta Conectada' : 'Cuenta PulSay'),
  };
}

export function updateServerUserProfile(userId, patch = {}) {
  if (!userId) return null;
  const users = loadJsonMap(USERS_FILE, []);
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const nextEmail = patch.email !== undefined ? String(patch.email).trim().toLowerCase() : undefined;
  if (nextEmail && users.some((u, i) => i !== idx && u.email === nextEmail)) {
    const err = new Error('Ya existe otra cuenta registrada con ese correo electrónico.');
    err.status = 409;
    throw err;
  }
  users[idx] = {
    ...users[idx],
    ...(patch.name !== undefined ? { name: String(patch.name).trim() } : {}),
    ...(nextEmail !== undefined ? { email: nextEmail } : {}),
    ...(patch.phone !== undefined ? { phone: String(patch.phone).trim() } : {}),
    ...(patch.company !== undefined ? { company: String(patch.company).trim() } : {}),
    updatedAt: new Date().toISOString(),
  };
  saveJsonMap(USERS_FILE, users);
  const u = users[idx];
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    company: u.company || '',
    avatar: u.avatar || '',
    mode: u.metaAccessToken ? 'meta' : 'pulsay',
    metaConnected: Boolean(u.metaAccessToken),
    role: u.company || 'Cuenta PulSay',
  };
}

// ============================================================================
// Persistencia de Reglas y Disparadores 24/7 por Usuario
// ============================================================================
export function getUserAutomation(userId) {
  if (!userId) return { rules: [], triggers: [], accessToken: '' };
  const all = loadJsonMap(AUTOMATION_FILE, {});
  return all[userId] || { rules: [], triggers: [], accessToken: '' };
}

export function saveUserAutomation(userId, patch) {
  if (!userId) return { rules: [], triggers: [], accessToken: '' };
  const all = loadJsonMap(AUTOMATION_FILE, {});
  const cur = all[userId] || { rules: [], triggers: [], accessToken: '' };
  all[userId] = { ...cur, ...patch, updatedAt: new Date().toISOString() };
  saveJsonMap(AUTOMATION_FILE, all);
  return all[userId];
}

export function listAllUserAutomations() {
  return loadJsonMap(AUTOMATION_FILE, {});
}

// ============================================================================
// Datos Demo Multi-Usuario (para probar sin credenciales de Meta todavía)
// ============================================================================
const demoStatesByUser = new Map();

function buildInitialDemoData(demoUserId) {
  if (demoUserId === 'demo-client') {
    return {
      user: {
        id: 'demo-client',
        name: 'Sofía Martínez (Cliente)',
        email: 'sofia@boutique-luna.com',
        avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Sofia',
        mode: 'demo',
        role: 'Cliente / Marca Única',
      },
      adAccounts: [
        {
          id: 'act_881029301',
          name: 'Boutique Luna - Ads',
          currency: 'USD',
          status: 'ACTIVE',
          spend: 1840.5,
          revenue: 7546.05,
          roas: 4.1,
          impressions: 142300,
          clicks: 3980,
          conversions: 132,
          cpa: 13.94,
          ctr: 2.8,
        },
      ],
      campaigns: [
        {
          id: 'cmp_901',
          accountId: 'act_881029301',
          accountName: 'Boutique Luna - Ads',
          name: 'Colección Verano - Conversiones',
          objective: 'OUTCOME_SALES',
          status: 'ACTIVE',
          dailyBudget: 65,
          spend: 1210.5,
          revenue: 5568.3,
          roas: 4.6,
          cpa: 11.87,
          ctr: 3.1,
          clicks: 2810,
          impressions: 90645,
        },
        {
          id: 'cmp_902',
          accountId: 'act_881029301',
          accountName: 'Boutique Luna - Ads',
          name: 'Retargeting Carrito Abandonado',
          objective: 'OUTCOME_SALES',
          status: 'PAUSED',
          dailyBudget: 25,
          spend: 630.0,
          revenue: 1977.75,
          roas: 3.14,
          cpa: 18.5,
          ctr: 2.26,
          clicks: 1170,
          impressions: 51655,
        },
      ],
      pages: [
        {
          id: 'page_771',
          name: 'Boutique Luna Oficial',
          platform: 'Facebook + Instagram',
          igHandle: '@boutiqueluna.of',
          followers: 28400,
          reach30d: 95200,
          engagementRate: 4.8,
        },
      ],
      posts: [
        {
          id: 'post_701',
          pageId: 'page_771',
          pageName: 'Boutique Luna Oficial',
          platform: 'Instagram',
          message: 'Nueva colección cápsula ya disponible en tienda online ✨',
          createdAt: '2026-12-08T16:30:00Z',
          likes: 842,
          commentsCount: 34,
          reach: 18400,
          comments: [
            { id: 'c_701_1', author: 'valeria.r', text: '¿Hacen envíos a todo el país?', replied: false, replyText: '' },
          ],
        },
      ],
      timeseries: [
        { date: '03 Dic', spend: 230, revenue: 910, organicReach: 11200 },
        { date: '04 Dic', spend: 255, revenue: 1080, organicReach: 12400 },
        { date: '05 Dic', spend: 240, revenue: 990, organicReach: 13100 },
        { date: '06 Dic', spend: 290, revenue: 1260, organicReach: 15800 },
        { date: '07 Dic', spend: 270, revenue: 1120, organicReach: 14200 },
        { date: '08 Dic', spend: 285, revenue: 1140, organicReach: 14900 },
        { date: '09 Dic', spend: 270.5, revenue: 1046.05, organicReach: 13600 },
      ],
    };
  }

  // Por defecto: demo-admin (Agencia / Dueño con múltiples cuentas)
  return {
    user: {
      id: 'demo-admin',
      name: 'James (Admin Multi-Cuenta)',
      email: 'james@agencia-growth.com',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=James',
      mode: 'demo',
      role: 'Administrador de Portafolio',
    },
    adAccounts: [
      {
        id: 'act_104928110',
        name: 'E-Commerce Principal MX',
        currency: 'USD',
        status: 'ACTIVE',
        spend: 5420.0,
        revenue: 23306.0,
        roas: 4.3,
        impressions: 410500,
        clicks: 11904,
        conversions: 412,
        cpa: 13.15,
        ctr: 2.9,
      },
      {
        id: 'act_209384712',
        name: 'SaaS B2B Latam',
        currency: 'USD',
        status: 'ACTIVE',
        spend: 3180.0,
        revenue: 9222.0,
        roas: 2.9,
        impressions: 185000,
        clicks: 4440,
        conversions: 98,
        cpa: 32.45,
        ctr: 2.4,
      },
      {
        id: 'act_309112844',
        name: 'Clínica Dental Pro',
        currency: 'USD',
        status: 'ACTIVE',
        spend: 1290.0,
        revenue: 2193.0,
        roas: 1.7,
        impressions: 98400,
        clicks: 1672,
        conversions: 34,
        cpa: 37.94,
        ctr: 1.7,
      },
    ],
    campaigns: [
      {
        id: 'cmp_101',
        accountId: 'act_104928110',
        accountName: 'E-Commerce Principal MX',
        name: 'Advantage+ Shopping - Top Sellers',
        objective: 'OUTCOME_SALES',
        status: 'ACTIVE',
        dailyBudget: 180,
        spend: 3240.0,
        revenue: 16200.0,
        roas: 5.0,
        cpa: 11.1,
        ctr: 3.35,
        clicks: 7920,
        impressions: 236417,
      },
      {
        id: 'cmp_102',
        accountId: 'act_104928110',
        accountName: 'E-Commerce Principal MX',
        name: 'Prospección Video UGC - Frío',
        objective: 'OUTCOME_SALES',
        status: 'ACTIVE',
        dailyBudget: 95,
        spend: 2180.0,
        revenue: 7106.0,
        roas: 3.26,
        cpa: 18.17,
        ctr: 2.29,
        clicks: 3984,
        impressions: 174083,
      },
      {
        id: 'cmp_201',
        accountId: 'act_209384712',
        accountName: 'SaaS B2B Latam',
        name: 'Leads Demo - Directores TI',
        objective: 'OUTCOME_LEADS',
        status: 'ACTIVE',
        dailyBudget: 120,
        spend: 3180.0,
        revenue: 9222.0,
        roas: 2.9,
        cpa: 32.45,
        ctr: 2.4,
        clicks: 4440,
        impressions: 185000,
      },
      {
        id: 'cmp_301',
        accountId: 'act_309112844',
        accountName: 'Clínica Dental Pro',
        name: 'Implantes - Alcance Local 10km',
        objective: 'OUTCOME_LEADS',
        status: 'ACTIVE',
        dailyBudget: 55,
        spend: 1290.0,
        revenue: 2193.0,
        roas: 1.7,
        cpa: 37.94,
        ctr: 1.7,
        clicks: 1672,
        impressions: 98400,
      },
    ],
    pages: [
      {
        id: 'page_101',
        name: 'Tienda Nova MX',
        platform: 'Facebook + Instagram',
        igHandle: '@tiendanova.mx',
        followers: 64200,
        reach30d: 218400,
        engagementRate: 4.3,
      },
      {
        id: 'page_201',
        name: 'CloudFlow SaaS',
        platform: 'Facebook + Instagram',
        igHandle: '@cloudflow.latam',
        followers: 19800,
        reach30d: 54100,
        engagementRate: 3.1,
      },
    ],
    posts: [
      {
        id: 'post_101',
        pageId: 'page_101',
        pageName: 'Tienda Nova MX',
        platform: 'Instagram',
        message: '¿Ya probaste nuestro kit más vendido con 20% OFF esta semana?',
        createdAt: '2026-12-09T09:15:00Z',
        likes: 1240,
        commentsCount: 48,
        reach: 31500,
        comments: [
          { id: 'c_101_1', author: 'carlos_m92', text: '¿Cuál es el precio con envío a Monterrey?', replied: false, replyText: '' },
          { id: 'c_101_2', author: 'ana.sofia', text: 'Me encantó el mío, llegó súper rápido 🙌', replied: true, replyText: '¡Gracias por tu compra Ana!' },
        ],
      },
      {
        id: 'post_201',
        pageId: 'page_201',
        pageName: 'CloudFlow SaaS',
        platform: 'Facebook',
        message: 'Cómo automatizamos reportes financieros en 5 minutos con IA.',
        createdAt: '2026-12-08T14:00:00Z',
        likes: 312,
        commentsCount: 15,
        reach: 12800,
        comments: [
          { id: 'c_201_1', author: 'Ing. Roberto Díaz', text: '¿Tienen integración con SAP?', replied: false, replyText: '' },
        ],
      },
    ],
    timeseries: [
      { date: '03 Dic', spend: 1290, revenue: 4650, organicReach: 34200 },
      { date: '04 Dic', spend: 1380, revenue: 4920, organicReach: 36900 },
      { date: '05 Dic', spend: 1410, revenue: 5110, organicReach: 38100 },
      { date: '06 Dic', spend: 1490, revenue: 5480, organicReach: 41200 },
      { date: '07 Dic', spend: 1350, revenue: 4790, organicReach: 37600 },
      { date: '08 Dic', spend: 1460, revenue: 5040, organicReach: 42300 },
      { date: '09 Dic', spend: 1510, revenue: 4731, organicReach: 42200 },
    ],
  };
}

export function getDemoState(demoUserId) {
  if (!demoStatesByUser.has(demoUserId)) {
    demoStatesByUser.set(demoUserId, buildInitialDemoData(demoUserId));
  }
  return demoStatesByUser.get(demoUserId);
}
