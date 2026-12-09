import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadSessions() {
  ensureDataDir();
  if (!fs.existsSync(SESSIONS_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf-8'));
  } catch {
    return {};
  }
}

function saveSessions(sessions) {
  ensureDataDir();
  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2), 'utf-8');
}

const getSecret = () => process.env.SESSION_SECRET || 'dev-meta-gemini-secret-change-me';

export function signSessionId(sid) {
  const sig = crypto.createHmac('sha256', getSecret()).update(sid).digest('hex');
  return `${sid}.${sig}`;
}

export function verifySignedSessionId(token) {
  if (!token || !token.includes('.')) return null;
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
  const sessions = loadSessions();
  if (sessions[sid]) {
    delete sessions[sid];
    saveSessions(sessions);
  }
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
