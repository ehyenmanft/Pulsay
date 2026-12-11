// Motor 100% Web/Static para GitHub Pages (sin necesidad de servidor backend)
import { APP_CONFIG } from './appConfig';

const GRAPH_VERSION = 'v22.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

const LS_CONFIG = 'pulsay_config_v1';
const LS_SESSION = 'pulsay_session_v1';
const LS_USERS = 'pulsay_users_v1';
const LS_DEMO_STATES = 'pulsay_demo_states_v1';
const LS_AMPLIFY_TOKEN = 'pulsay_amplify_token_v1';

async function hashPassword(password) {
  const data = new TextEncoder().encode(String(password));
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(String(password));
}

function getStoredUsers() {
  try {
    return JSON.parse(localStorage.getItem(LS_USERS) || '[]');
  } catch {
    return [];
  }
}

function saveStoredUsers(users) {
  localStorage.setItem(LS_USERS, JSON.stringify(users));
}

function getAmplifyToken() {
  try {
    return localStorage.getItem(LS_AMPLIFY_TOKEN) || '';
  } catch {
    return '';
  }
}

function saveAmplifyToken(token) {
  try {
    if (token) localStorage.setItem(LS_AMPLIFY_TOKEN, token);
    else localStorage.removeItem(LS_AMPLIFY_TOKEN);
  } catch {
    // ignore
  }
}

async function amplifyAuthRequest(path, body) {
  const baseUrl = APP_CONFIG.AMPLIFY_API_URL;
  const apiKey = APP_CONFIG.AMPLIFY_PUBLISHABLE_KEY;
  if (!baseUrl || !apiKey) return null;

  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      apikey: apiKey,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || `Error Amplify Auth (${res.status})`);
  }
  const headerToken = res.headers.get('set-auth-token') || '';
  const bodyToken = data?.token || data?.session?.token || '';
  if (headerToken || bodyToken) {
    saveAmplifyToken(headerToken || bodyToken);
  }
  return data;
}

export async function clearAmplifySession() {
  const baseUrl = APP_CONFIG.AMPLIFY_API_URL;
  const apiKey = APP_CONFIG.AMPLIFY_PUBLISHABLE_KEY;
  const token = getAmplifyToken();
  saveAmplifyToken('');
  if (!baseUrl || !apiKey) return;
  try {
    await fetch(`${baseUrl}/auth/sign-out`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({}),
    });
  } catch {
    // ignore
  }
}

async function syncProfileToAmplifyRest(profile) {
  const baseUrl = APP_CONFIG.AMPLIFY_API_URL;
  const apiKey = APP_CONFIG.AMPLIFY_PUBLISHABLE_KEY;
  if (!baseUrl || !apiKey) return;
  const token = getAmplifyToken();
  try {
    await fetch(`${baseUrl}/rest/user_profiles?on_conflict=user_id`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        user_id: profile.id,
        full_name: profile.name,
        email: profile.email,
        phone: profile.phone || '',
        company: profile.company || '',
      }),
    });
  } catch {
    // Si aún no existe la tabla user_profiles o bloquea RLS, se mantiene en sesión local
  }
}

async function fetchProfileFromAmplifyRest(userId, email) {
  const baseUrl = APP_CONFIG.AMPLIFY_API_URL;
  const apiKey = APP_CONFIG.AMPLIFY_PUBLISHABLE_KEY;
  if (!baseUrl || !apiKey) return null;
  const token = getAmplifyToken();
  const headers = {
    apikey: apiKey,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  try {
    if (userId) {
      const r = await fetch(`${baseUrl}/rest/user_profiles?user_id=eq.${encodeURIComponent(userId)}&limit=1`, {
        credentials: 'include',
        headers,
      });
      if (r.ok) {
        const rows = await r.json().catch(() => []);
        if (Array.isArray(rows) && rows[0]) return rows[0];
      }
    }
    if (email) {
      const r2 = await fetch(`${baseUrl}/rest/user_profiles?email=eq.${encodeURIComponent(email)}&limit=1`, {
        credentials: 'include',
        headers,
      });
      if (r2.ok) {
        const rows2 = await r2.json().catch(() => []);
        if (Array.isArray(rows2) && rows2[0]) return rows2[0];
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export async function registerPulSayUser({ fullName, email, phone, company = '', password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(fullName || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanCompany = String(company || '').trim();

  if (!cleanName || !cleanEmail || !cleanPhone) {
    throw new Error('Completa tu nombre, correo electrónico y teléfono de contacto.');
  }
  if (!password || String(password).length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.');
  }

  let amplifyUserId = null;
  try {
    const authRes = await amplifyAuthRequest('/auth/sign-up/email', {
      name: cleanName,
      email: cleanEmail,
      password: String(password),
    });
    amplifyUserId = authRes?.user?.id || null;
  } catch (err) {
    // Si Amplify rechazó por usuario duplicado o validación, propagar error real
    if (err.message && !err.message.toLowerCase().includes('failed to fetch')) {
      throw err;
    }
  }

  const users = getStoredUsers();
  const existingIdx = users.findIndex((u) => u.email === cleanEmail);
  if (!amplifyUserId && existingIdx >= 0) {
    throw new Error('Ya existe una cuenta registrada con ese correo electrónico.');
  }

  const passwordHash = await hashPassword(password);
  const newUser = {
    id: amplifyUserId || `usr_${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    company: cleanCompany,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    users[existingIdx] = { ...users[existingIdx], ...newUser };
  } else {
    users.push(newUser);
  }
  saveStoredUsers(users);
  await syncProfileToAmplifyRest(newUser);

  const session = {
    mode: 'pulsay',
    accessToken: '',
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      company: newUser.company,
      avatar: '',
      mode: 'pulsay',
      metaConnected: false,
      role: cleanCompany || 'Cuenta PulSay',
    },
  };
  saveClientSession(session);
  return session;
}

export async function loginPulSayUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Ingresa tu correo electrónico y contraseña.');
  }

  let amplifyUser = null;
  try {
    const authRes = await amplifyAuthRequest('/auth/sign-in/email', {
      email: cleanEmail,
      password: String(password),
    });
    amplifyUser = authRes?.user || null;
  } catch (err) {
    if (err.message && !err.message.toLowerCase().includes('failed to fetch')) {
      throw err;
    }
  }

  const users = getStoredUsers();
  const found = users.find((u) => u.email === cleanEmail);

  if (!amplifyUser) {
    if (!found) {
      throw new Error('No encontramos una cuenta con ese correo. Regístrate primero.');
    }
    const passwordHash = await hashPassword(password);
    if (found.passwordHash !== passwordHash) {
      throw new Error('Contraseña incorrecta.');
    }
  }

  let cloudProfile = null;
  if (amplifyUser) {
    cloudProfile = await fetchProfileFromAmplifyRest(amplifyUser.id, cleanEmail);
  }

  const profile = {
    id: amplifyUser?.id || found?.id || `usr_${Date.now()}`,
    name: cloudProfile?.full_name || found?.name || amplifyUser?.name || cleanEmail.split('@')[0],
    email: cloudProfile?.email || amplifyUser?.email || found?.email || cleanEmail,
    phone: cloudProfile?.phone || found?.phone || '',
    company: cloudProfile?.company || found?.company || '',
    avatar: found?.avatar || amplifyUser?.image || '',
    metaAccessToken: found?.metaAccessToken || '',
  };

  if (cloudProfile && !found) {
    users.push({
      id: profile.id,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      company: profile.company,
      createdAt: new Date().toISOString(),
    });
    saveStoredUsers(users);
  }

  const session = {
    mode: profile.metaAccessToken ? 'meta' : 'pulsay',
    accessToken: profile.metaAccessToken,
    user: {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      company: profile.company,
      avatar: profile.avatar,
      mode: profile.metaAccessToken ? 'meta' : 'pulsay',
      metaConnected: Boolean(profile.metaAccessToken),
      role: profile.company || (profile.metaAccessToken ? 'Cuenta Meta Conectada' : 'Cuenta PulSay'),
    },
  };
  saveClientSession(session);
  return session;
}

export function updatePulSayProfile(session, patch) {
  if (!session?.user) throw new Error('Sesión no activa');
  const nextUser = {
    ...session.user,
    name: patch.name !== undefined ? String(patch.name).trim() : session.user.name,
    email: patch.email !== undefined ? String(patch.email).trim() : session.user.email,
    phone: patch.phone !== undefined ? String(patch.phone).trim() : session.user.phone || '',
    company: patch.company !== undefined ? String(patch.company).trim() : session.user.company || '',
  };
  const nextSession = { ...session, user: nextUser };
  saveClientSession(nextSession);

  const users = getStoredUsers();
  const idx = users.findIndex((u) => u.id === session.user.id || u.email === session.user.email);
  if (idx >= 0) {
    users[idx] = {
      ...users[idx],
      name: nextUser.name,
      email: nextUser.email,
      phone: nextUser.phone,
      company: nextUser.company,
    };
    saveStoredUsers(users);
  }
  syncProfileToAmplifyRest(nextUser);
  return nextSession;
}

export function getClientConfig() {
  try {
    const local = JSON.parse(localStorage.getItem(LS_CONFIG) || '{}');
    return {
      ...local,
      metaAppId: local.metaAppId || APP_CONFIG.META_APP_ID,
      metaConfigId: local.metaConfigId || APP_CONFIG.META_CONFIG_ID,
      threadsAppId: local.threadsAppId || APP_CONFIG.THREADS_APP_ID || '',
      backendUrl: local.backendUrl || APP_CONFIG.BACKEND_URL,
    };
  } catch {
    return {
      metaAppId: APP_CONFIG.META_APP_ID,
      metaConfigId: APP_CONFIG.META_CONFIG_ID,
      threadsAppId: APP_CONFIG.THREADS_APP_ID || '',
      backendUrl: APP_CONFIG.BACKEND_URL,
    };
  }
}

export function saveClientConfig(patch) {
  const next = { ...getClientConfig(), ...patch };
  localStorage.setItem(LS_CONFIG, JSON.stringify(next));
  return next;
}

export function getClientSession() {
  try {
    return JSON.parse(localStorage.getItem(LS_SESSION) || 'null');
  } catch {
    return null;
  }
}

export function saveClientSession(session) {
  if (!session) {
    localStorage.removeItem(LS_SESSION);
  } else {
    localStorage.setItem(LS_SESSION, JSON.stringify(session));
  }
}

// ============================================================================
// Datos Demo Multi-Usuario persistidos en localStorage
// ============================================================================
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
          threadsHandle: '@boutiqueluna.of',
          whatsappNumber: '+52 55 8810 2930',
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
          message: 'Nueva colección cápsula ya disponible en tienda online.',
          createdAt: '2026-12-08T16:30:00Z',
          likes: 842,
          commentsCount: 34,
          reach: 18400,
          comments: [
            { id: 'c_701_1', author: 'valeria.r', text: '¿Hacen envíos a todo el país?', replied: false, replyText: '' },
          ],
        },
      ],
      conversations: [
        {
          id: 'conv_701',
          pageId: 'page_771',
          pageName: 'Boutique Luna Oficial',
          platform: 'Instagram DM',
          participantId: 'user_valeria_99',
          participantName: '@valeria.r',
          unread: true,
          updatedAt: '2026-12-09T11:20:00Z',
          messages: [
            { id: 'm_701_1', sender: 'user', text: 'Hola! Tienen el vestido lino en talla M?', createdAt: '2026-12-09T11:20:00Z' },
          ],
        },
        {
          id: 'conv_702',
          pageId: 'page_771',
          pageName: 'Boutique Luna Oficial',
          platform: 'WhatsApp',
          participantId: 'wa_5255901234',
          participantName: 'Camila Rojas (+52 55 9012 3411)',
          unread: true,
          updatedAt: '2026-12-09T12:05:00Z',
          messages: [
            { id: 'm_702_1', sender: 'user', text: 'Hola, ¿me confirman si ya salió mi pedido #4812?', createdAt: '2026-12-09T12:05:00Z' },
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
      adSets: [
        { id: 'adset_901', campaignId: 'cmp_901', name: 'Mujeres 24-42 Moda', status: 'ACTIVE', dailyBudget: 40, spend: 780, frequency: 2.1, ctr: 3.4, roas: 4.9 },
        { id: 'adset_902', campaignId: 'cmp_902', name: 'Visitantes Web 14d', status: 'PAUSED', dailyBudget: 25, spend: 630, frequency: 4.1, ctr: 1.6, roas: 3.14 },
      ],
      ads: [
        { id: 'ad_901', adSetId: 'adset_901', name: 'Reel Vestido Lino - Hook Verano', status: 'ACTIVE', spend: 510, ctr: 3.6, frequency: 2.0, conversions: 64, rejectedReason: '' },
        { id: 'ad_902', adSetId: 'adset_902', name: 'Carrusel Carrito 10% OFF', status: 'PAUSED', spend: 630, ctr: 1.6, frequency: 4.1, conversions: 21, rejectedReason: '' },
      ],
      audiences: [
        { id: 'aud_901', accountId: 'act_881029301', name: 'Compradores Web 180d', subtype: 'CUSTOM', size: 8400 },
        { id: 'aud_902', accountId: 'act_881029301', name: 'Lookalike 1% Compradores MX', subtype: 'LOOKALIKE', size: 420000 },
      ],
      scheduledPosts: [
        { id: 'sch_901', pageId: 'page_771', pageName: 'Boutique Luna Oficial', platforms: ['Facebook', 'Instagram'], message: 'Llegaron nuevos colores de lino para este fin de semana.', scheduledFor: '2026-12-11T17:00', status: 'PROGRAMADO' },
      ],
      rules: [
        { id: 'rule_901', name: 'Pausar si CPA > $22', metric: 'cpa', operator: '>', threshold: 22, action: 'PAUSE', active: true, lastTriggered: 'Nunca' },
      ],
      leads: [
        { id: 'lead_901', name: 'Mariana Paredes', email: 'mariana.p@gmail.com', phone: '+52 55 4120 8891', campaignName: 'Colección Verano - Conversiones', status: 'Nuevo', createdAt: '2026-12-09T11:10:00Z' },
      ],
      commentTriggers: [
        { id: 'trg_901', keyword: 'ENVIO', replyPublic: 'Hacemos envíos a todo el país en 24-48h. Te enviamos detalles por DM.', replyDm: 'Hola, aquí tienes nuestras tarifas y tiempos de envío a tu ciudad.' },
      ],
      quickReplies: [
        '¡Hola! Con gusto te comparto el catálogo y precios vigentes.',
        'Hacemos envíos a todo el país con entrega en 24 a 48 horas.',
      ],
      accountHealth: [
        { accountId: 'act_881029301', accountName: 'Boutique Luna - Ads', spendCap: 5000, currentSpend: 1840.5, balanceDue: 120.4, pixelStatus: 'ACTIVO', events24h: 418, rejectedAds: 0 },
      ],
    };
  }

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
        platform: 'Facebook + Instagram + Threads + WhatsApp',
        igHandle: '@tiendanova.mx',
        threadsHandle: '@tiendanova.mx',
        whatsappNumber: '+52 55 1049 2811',
        followers: 64200,
        reach30d: 218400,
        engagementRate: 4.3,
      },
      {
        id: 'page_201',
        name: 'CloudFlow SaaS',
        platform: 'Facebook + Instagram + Threads',
        igHandle: '@cloudflow.latam',
        threadsHandle: '@cloudflow.latam',
        whatsappNumber: '+52 55 2093 8471',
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
          { id: 'c_101_2', author: 'ana.sofia', text: 'Me encantó el mío, llegó súper rápido.', replied: true, replyText: '¡Gracias por tu compra Ana!' },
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
      {
        id: 'post_301',
        pageId: 'page_101',
        pageName: 'Tienda Nova MX',
        platform: 'Threads',
        message: 'Lanzamiento express en Threads: 3 consejos para preparar tus regalos navideños sin filas.',
        createdAt: '2026-12-09T12:30:00Z',
        likes: 94,
        commentsCount: 6,
        reach: 4120,
        comments: [
          { id: 'c_301_1', author: '@diego.trends', text: '¿El código navideño aplica en envíos internacionales?', replied: false, replyText: '' },
        ],
      },
    ],
    conversations: [
      {
        id: 'conv_101',
        pageId: 'page_101',
        pageName: 'Tienda Nova MX',
        platform: 'Instagram DM',
        participantId: 'user_laura_21',
        participantName: '@laura.gomez',
        unread: true,
        updatedAt: '2026-12-09T12:10:00Z',
        messages: [
          { id: 'm_101_1', sender: 'user', text: 'Hola, ¿el descuento del 20% aplica también en tienda física?', createdAt: '2026-12-09T12:10:00Z' },
        ],
      },
      {
        id: 'conv_201',
        pageId: 'page_201',
        pageName: 'CloudFlow SaaS',
        platform: 'Messenger',
        participantId: 'user_marcos_88',
        participantName: 'Marcos Herrera',
        unread: true,
        updatedAt: '2026-12-09T10:45:00Z',
        messages: [
          { id: 'm_201_1', sender: 'user', text: 'Buenos días, quisiera agendar una demo para 15 usuarios.', createdAt: '2026-12-09T10:40:00Z' },
          { id: 'm_201_2', sender: 'page', text: '¡Hola Marcos! Con gusto, ¿qué horario te funciona mejor?', createdAt: '2026-12-09T10:42:00Z' },
          { id: 'm_201_3', sender: 'user', text: 'Mañana a las 11am hora CDMX estaría perfecto.', createdAt: '2026-12-09T10:45:00Z' },
        ],
      },
      {
        id: 'conv_301',
        pageId: 'page_101',
        pageName: 'Tienda Nova MX',
        platform: 'WhatsApp',
        participantId: 'wa_5255412099',
        participantName: 'Andrea Morales (+52 55 4120 9901)',
        unread: true,
        updatedAt: '2026-12-09T12:40:00Z',
        messages: [
          { id: 'm_301_1', sender: 'user', text: 'Hola, quiero cotizar 10 kits corporativos con envío a CDMX.', createdAt: '2026-12-09T12:40:00Z' },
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
    adSets: [
      { id: 'adset_101', campaignId: 'cmp_101', name: 'Abierto MX 25-45', status: 'ACTIVE', dailyBudget: 110, spend: 1980, frequency: 1.9, ctr: 3.5, roas: 5.2 },
      { id: 'adset_102', campaignId: 'cmp_102', name: 'Intereses Tecnología', status: 'ACTIVE', dailyBudget: 95, spend: 2180, frequency: 3.6, ctr: 1.8, roas: 2.9 },
      { id: 'adset_301', campaignId: 'cmp_301', name: 'Radio 10km Clínica', status: 'ACTIVE', dailyBudget: 55, spend: 1290, frequency: 4.4, ctr: 1.4, roas: 1.7 },
    ],
    ads: [
      { id: 'ad_101', adSetId: 'adset_101', name: 'UGC Unboxing Kit Nova', status: 'ACTIVE', spend: 1980, ctr: 3.5, frequency: 1.9, conversions: 215, rejectedReason: '' },
      { id: 'ad_102', adSetId: 'adset_102', name: 'Estático Promoción 20% OFF', status: 'ACTIVE', spend: 1420, ctr: 1.8, frequency: 3.6, conversions: 64, rejectedReason: '' },
      { id: 'ad_301', adSetId: 'adset_301', name: 'Antes y Después Implantes', status: 'DISAPPROVED', spend: 0, ctr: 0, frequency: 0, conversions: 0, rejectedReason: 'Atributos personales (salud dental): evita el enfoque de antes/después directo.' },
    ],
    audiences: [
      { id: 'aud_101', accountId: 'act_104928110', name: 'Interactuaron IG 90d', subtype: 'ENGAGEMENT', size: 48200 },
      { id: 'aud_102', accountId: 'act_104928110', name: 'Lookalike 2% Compradores', subtype: 'LOOKALIKE', size: 680000 },
      { id: 'aud_201', accountId: 'act_209384712', name: 'Visitantes Página Pricing 30d', subtype: 'WEBSITE', size: 12400 },
    ],
    scheduledPosts: [
      { id: 'sch_101', pageId: 'page_101', pageName: 'Tienda Nova MX', platforms: ['Facebook', 'Instagram', 'Threads'], message: 'Preventa exclusiva de diciembre: 24 horas de envío gratis.', scheduledFor: '2026-12-10T18:00', status: 'PROGRAMADO' },
      { id: 'sch_201', pageId: 'page_201', pageName: 'CloudFlow SaaS', platforms: ['Facebook', 'Threads'], message: 'Caso de éxito: cómo reducir 6 horas semanales de conciliación.', scheduledFor: '2026-12-12T10:30', status: 'PROGRAMADO' },
    ],
    rules: [
      { id: 'rule_101', name: 'Pausar si ROAS < 2.0x', metric: 'roas', operator: '<', threshold: 2.0, action: 'PAUSE', active: true, lastTriggered: 'Hoy 09:30' },
      { id: 'rule_102', name: 'Escalar +20% si ROAS > 4.2x', metric: 'roas', operator: '>', threshold: 4.2, action: 'SCALE_20', active: true, lastTriggered: 'Ayer 18:15' },
    ],
    leads: [
      { id: 'lead_101', name: 'Ing. Fernando Soto', email: 'fsoto@grupo-alfa.mx', phone: '+52 55 8832 1044', campaignName: 'Leads Demo - Directores TI', status: 'Nuevo', createdAt: '2026-12-09T14:15:00Z' },
      { id: 'lead_102', name: 'Dra. Lucía Méndez', email: 'lucia.mendez@clinicapro.mx', phone: '+52 33 2190 4412', campaignName: 'Implantes - Alcance Local 10km', status: 'Contactado', createdAt: '2026-12-09T11:40:00Z' },
      { id: 'lead_103', name: 'Carlos Villalobos', email: 'cvillalobos@fintech.io', phone: '+52 81 9012 3309', campaignName: 'Leads Demo - Directores TI', status: 'Cerrado', createdAt: '2026-12-08T16:20:00Z' },
    ],
    commentTriggers: [
      { id: 'trg_101', keyword: 'PRECIO', replyPublic: 'Te enviamos la lista de precios y promociones vigentes por mensaje directo.', replyDm: 'Hola, aquí tienes el catálogo con el 20% OFF de esta semana.' },
      { id: 'trg_201', keyword: 'SAP', replyPublic: 'Sí contamos con conector nativo para SAP. Te compartimos la ficha técnica por DM.', replyDm: 'Hola, te comparto cómo funciona nuestra integración con SAP en 5 minutos.' },
    ],
    quickReplies: [
      '¡Hola! Claro, te compartimos los detalles y disponibilidad por aquí.',
      'Con gusto agendamos una llamada de 15 minutos, ¿qué horario prefieres?',
      'El envío tarda de 24 a 48 horas hábiles a cualquier ciudad.',
    ],
    accountHealth: [
      { accountId: 'act_104928110', accountName: 'E-Commerce Principal MX', spendCap: 15000, currentSpend: 5420, balanceDue: 412.8, pixelStatus: 'ACTIVO', events24h: 1842, rejectedAds: 0 },
      { accountId: 'act_209384712', accountName: 'SaaS B2B Latam', spendCap: 10000, currentSpend: 3180, balanceDue: 280.0, pixelStatus: 'ACTIVO', events24h: 492, rejectedAds: 0 },
      { accountId: 'act_309112844', accountName: 'Clínica Dental Pro', spendCap: 2500, currentSpend: 1290, balanceDue: 95.5, pixelStatus: 'ALERTA', events24h: 18, rejectedAds: 1 },
    ],
  };
}

function getDemoMap() {
  try {
    return JSON.parse(localStorage.getItem(LS_DEMO_STATES) || '{}');
  } catch {
    return {};
  }
}

function getDemoState(demoUserId) {
  const map = getDemoMap();
  if (!map[demoUserId]) {
    map[demoUserId] = buildInitialDemoData(demoUserId);
    localStorage.setItem(LS_DEMO_STATES, JSON.stringify(map));
  }
  return map[demoUserId];
}

function saveDemoState(demoUserId, state) {
  const map = getDemoMap();
  map[demoUserId] = state;
  localStorage.setItem(LS_DEMO_STATES, JSON.stringify(map));
}

function readMetaUserStore(userId) {
  const empty = { rules: [], triggers: [], leadOverrides: {}, localScheduled: [], threadsCreds: null };
  if (!userId) return empty;
  try {
    const raw = localStorage.getItem(`pulsay_meta_store_v1_${userId}`);
    if (!raw) return empty;
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

function writeMetaUserStore(userId, patch) {
  if (!userId) return;
  const current = readMetaUserStore(userId);
  const next = { ...current, ...patch };
  localStorage.setItem(`pulsay_meta_store_v1_${userId}`, JSON.stringify(next));
  return next;
}

export async function saveThreadsCredentials(session, { threadsUserId = '', threadsAccessToken = '', profile = null }) {
  const cleanToken = String(threadsAccessToken || '').trim();
  let cleanId = String(threadsUserId || '').trim();
  let resolvedProfile = profile;

  if (cleanToken && (!resolvedProfile || !cleanId)) {
    try {
      const meUrl = new URL('https://graph.threads.net/v1.0/me');
      meUrl.searchParams.set('fields', 'id,username,name,threads_profile_picture_url,threads_biography');
      meUrl.searchParams.set('access_token', cleanToken);
      const res = await fetch(meUrl.toString());
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.id) {
        cleanId = String(data.id);
        resolvedProfile = {
          id: cleanId,
          username: data.username || '',
          name: data.name || (data.username ? `@${data.username}` : 'Cuenta Threads'),
          avatar: data.threads_profile_picture_url || '',
          biography: data.threads_biography || '',
        };
      }
    } catch {
      // Usar valores provistos si falla autodetección
    }
  }

  if (!cleanId) {
    throw new Error('No se pudo detectar el Threads User ID. Verifica el token o ingrésalo manualmente.');
  }

  return writeMetaUserStore(session?.user?.id, {
    threadsCreds: {
      threadsUserId: cleanId,
      threadsAccessToken: cleanToken,
      profile: resolvedProfile || null,
    },
  });
}

export function removeThreadsCredentials(session) {
  return writeMetaUserStore(session?.user?.id, { threadsCreds: null });
}

export function startThreadsBrowserOAuth(threadsAppId) {
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const state = `pulsay_threads_${Math.random().toString(36).slice(2, 12)}`;
  try {
    sessionStorage.setItem('pulsay_threads_oauth_state', state);
  } catch {
    // ignore
  }
  const authUrl = new URL('https://www.threads.com/oauth/authorize');
  authUrl.searchParams.set('client_id', threadsAppId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', 'threads_basic,threads_content_publish');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('state', state);
  window.location.href = authUrl.toString();
}

async function fetchThreadsAccountData(threadsCreds) {
  if (!threadsCreds?.threadsAccessToken) {
    return { profile: null, posts: [] };
  }
  const token = threadsCreds.threadsAccessToken;
  let profile = threadsCreds.profile || {
    id: threadsCreds.threadsUserId || '',
    username: '',
    name: 'Cuenta Threads',
    avatar: '',
    biography: '',
  };
  const posts = [];

  try {
    const [meRes, threadsRes] = await Promise.all([
      fetch(
        `https://graph.threads.net/v1.0/me?fields=id,username,name,threads_profile_picture_url,threads_biography&access_token=${encodeURIComponent(token)}`
      ),
      fetch(
        `https://graph.threads.net/v1.0/me/threads?fields=id,text,media_type,media_url,permalink,timestamp&limit=10&access_token=${encodeURIComponent(token)}`
      ),
    ]);
    if (meRes.ok) {
      const meData = await meRes.json().catch(() => ({}));
      if (meData.id) {
        profile = {
          id: String(meData.id),
          username: meData.username || profile.username || '',
          name: meData.name || (meData.username ? `@${meData.username}` : profile.name),
          avatar: meData.threads_profile_picture_url || profile.avatar || '',
          biography: meData.threads_biography || profile.biography || '',
        };
      }
    }
    if (threadsRes.ok) {
      const tData = await threadsRes.json().catch(() => ({}));
      const pageLabel = profile.username ? `@${profile.username}` : profile.name || 'Threads';
      for (const item of tData.data || []) {
        posts.push({
          id: `th_${item.id}`,
          pageId: profile.id || threadsCreds.threadsUserId || 'threads',
          pageName: pageLabel,
          platform: 'Threads',
          message: item.text || '(Hilo multimedia)',
          imageUrl: item.media_type === 'IMAGE' ? item.media_url || '' : '',
          permalink: item.permalink || '',
          createdAt: item.timestamp || new Date().toISOString(),
          likes: 0,
          commentsCount: 0,
          reach: 0,
          comments: [],
        });
      }
    }
  } catch {
    // Mantener caché de perfil si Threads API no responde
  }

  return { profile, posts };
}

export function saveWhatsAppCredentials(session, { wabaId, phoneNumberId, displayPhone, verifiedName }) {
  return writeMetaUserStore(session?.user?.id, {
    whatsappCreds: {
      wabaId: (wabaId || '').trim(),
      phoneNumberId: (phoneNumberId || '').trim(),
      displayPhone: (displayPhone || '').trim(),
      verifiedName: (verifiedName || '').trim() || 'WhatsApp Business',
    },
  });
}

export function removeWhatsAppCredentials(session) {
  return writeMetaUserStore(session?.user?.id, { whatsappCreds: null });
}

async function resolveManualWhatsAppAccount(metaExtras, token = null) {
  const wc = metaExtras?.whatsappCreds;
  if (!wc?.phoneNumberId && !wc?.wabaId) return null;

  if (wc.wabaId && token) {
    try {
      const wabaRes = await metaFetch(
        `/${wc.wabaId}?fields=id,name,phone_numbers{id,display_phone_number,verified_name,quality_rating}`,
        token
      );
      return {
        id: wabaRes.id || wc.wabaId,
        name: wabaRes.name || wc.verifiedName || 'WhatsApp Business',
        businessName: 'Vinculación directa PulSay',
        manual: true,
        phones: wabaRes.phone_numbers?.data || (wc.phoneNumberId
          ? [{ id: wc.phoneNumberId, display_phone_number: wc.displayPhone || wc.phoneNumberId, verified_name: wc.verifiedName, quality_rating: 'CONNECTED' }]
          : []),
      };
    } catch {
      // Fallback a credenciales guardadas manualmente
    }
  }

  return {
    id: wc.wabaId || `waba_${wc.phoneNumberId}`,
    name: wc.verifiedName || 'WhatsApp Business',
    businessName: 'Vinculación directa PulSay',
    manual: true,
    phones: [
      {
        id: wc.phoneNumberId,
        display_phone_number: wc.displayPhone || wc.phoneNumberId,
        verified_name: wc.verifiedName || 'WhatsApp Business',
        quality_rating: 'MANUAL',
      },
    ],
  };
}

// ============================================================================
// Meta Graph API directo desde el navegador (para GitHub Pages)
// ============================================================================
async function metaFetch(endpoint, accessToken, options = {}) {
  const sep = endpoint.includes('?') ? '&' : '?';
  const url = `${GRAPH_BASE}${endpoint}${sep}access_token=${encodeURIComponent(accessToken)}`;
  const method = (options.method || 'GET').toUpperCase();
  const hasBody = options.body !== undefined && options.body !== null;
  const res = await fetch(url, {
    method,
    ...(hasBody ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options.body) } : {}),
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data?.error?.message || `Error HTTP ${res.status} en Meta API`);
  }
  return data;
}

export function startMetaBrowserOAuth(metaAppId, metaConfigId = '', reauthorize = false, useStandardScopes = false) {
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const authUrl = new URL(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`);
  authUrl.searchParams.set('client_id', metaAppId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'token');
  if (reauthorize) {
    authUrl.searchParams.set('auth_type', 'rerequest');
  }

  if (metaConfigId && !useStandardScopes) {
    authUrl.searchParams.set('config_id', metaConfigId);
    authUrl.searchParams.set('override_default_response_type', 'true');
  } else {
    const scopes = [
      'public_profile',
      'email',
      'ads_read',
      'ads_management',
      'business_management',
      'pages_show_list',
      'pages_read_engagement',
      'pages_manage_posts',
      'pages_messaging',
      'instagram_basic',
      'instagram_manage_insights',
      'instagram_content_publish',
      'instagram_manage_messages',
      'whatsapp_business_management',
      'whatsapp_business_messaging',
    ].join(',');
    authUrl.searchParams.set('scope', scopes);
  }

  window.location.href = authUrl.toString();
}

async function fetchFacebookProfile(accessToken) {
  let me;
  try {
    me = await metaFetch('/me?fields=id,name,first_name,last_name,email,picture.type(large)', accessToken);
  } catch {
    me = await metaFetch('/me?fields=id,name,picture.type(large)', accessToken);
  }
  return {
    id: me.id || '',
    name: me.name || '',
    firstName: me.first_name || '',
    lastName: me.last_name || '',
    email: me.email || '',
    avatar: me.picture?.data?.url || '',
    readOnly: true,
    syncedAt: new Date().toISOString(),
  };
}

export async function completeMetaBrowserOAuthFromHash() {
  if (!window.location.hash || !window.location.hash.includes('access_token=')) {
    return null;
  }
  const params = new URLSearchParams(window.location.hash.substring(1));
  const accessToken = params.get('access_token');
  if (!accessToken) return null;

  // Limpiar hash de la URL por seguridad
  window.history.replaceState({}, document.title, window.location.pathname + window.location.search);

  const prevSession = getClientSession();
  const fbProfile = await fetchFacebookProfile(accessToken);
  const mergedUser = {
    id: prevSession?.user?.id || fbProfile.id,
    metaId: fbProfile.id,
    name: prevSession?.user?.name || fbProfile.name,
    email: prevSession?.user?.email || fbProfile.email || '',
    phone: prevSession?.user?.phone || '',
    company: prevSession?.user?.company || '',
    avatar: fbProfile.avatar || prevSession?.user?.avatar || '',
    facebookProfile: fbProfile,
    mode: 'meta',
    metaConnected: true,
    role: prevSession?.user?.company || 'Cuenta Meta Conectada',
  };

  if (prevSession?.user) {
    const users = getStoredUsers();
    const idx = users.findIndex((u) => u.id === prevSession.user.id || u.email === prevSession.user.email);
    if (idx >= 0) {
      users[idx] = {
        ...users[idx],
        metaAccessToken: accessToken,
        avatar: mergedUser.avatar,
      };
      saveStoredUsers(users);
    }
  }

  const session = {
    mode: 'meta',
    accessToken,
    user: mergedUser,
  };
  saveClientSession(session);
  return session;
}

export async function loginWithMetaToken(accessToken) {
  const fbProfile = await fetchFacebookProfile(accessToken.trim());
  const session = {
    mode: 'meta',
    accessToken: accessToken.trim(),
    user: {
      id: fbProfile.id,
      metaId: fbProfile.id,
      name: fbProfile.name,
      email: fbProfile.email || '',
      avatar: fbProfile.avatar || '',
      facebookProfile: fbProfile,
      mode: 'meta',
      metaConnected: true,
      role: 'Cuenta Meta Conectada',
    },
  };
  saveClientSession(session);
  return session;
}

export async function clientGetOverview(session) {
  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    const defaults = buildInitialDemoData(session.user.id);
    const metaExtras = readMetaUserStore(session.user?.id);
    const manualWa = await resolveManualWhatsAppAccount(metaExtras, null);
    return {
      mode: 'demo',
      adAccounts: state.adAccounts,
      campaigns: state.campaigns,
      pages: state.pages,
      whatsappAccounts: manualWa ? [manualWa] : [],
      posts: state.posts,
      conversations: state.conversations || [],
      timeseries: state.timeseries,
      adSets: state.adSets || defaults.adSets,
      ads: state.ads || defaults.ads,
      audiences: state.audiences || defaults.audiences,
      scheduledPosts: state.scheduledPosts || defaults.scheduledPosts,
      rules: state.rules || defaults.rules,
      leads: state.leads || defaults.leads,
      commentTriggers: state.commentTriggers || defaults.commentTriggers,
      quickReplies: state.quickReplies || defaults.quickReplies,
      accountHealth: state.accountHealth || defaults.accountHealth,
    };
  }

  if (session.mode === 'pulsay' || !session.accessToken) {
    const metaExtras = readMetaUserStore(session.user?.id);
    const [manualWa, threadsData] = await Promise.all([
      resolveManualWhatsAppAccount(metaExtras, null),
      fetchThreadsAccountData(metaExtras.threadsCreds),
    ]);
    return {
      mode: 'pulsay',
      metaConnected: false,
      userProfile: {
        id: session.user?.id || '',
        name: session.user?.name || '',
        email: session.user?.email || '',
        phone: session.user?.phone || '',
        company: session.user?.company || '',
        avatar: session.user?.avatar || '',
      },
      businesses: [],
      instagramProfiles: [],
      adAccounts: [],
      campaigns: [],
      pages: [],
      whatsappAccounts: manualWa ? [manualWa] : [],
      threadsConnected: Boolean(metaExtras.threadsCreds?.threadsAccessToken && metaExtras.threadsCreds?.threadsUserId),
      threadsProfile: threadsData.profile,
      posts: threadsData.posts,
      conversations: [],
      timeseries: [],
      adSets: [],
      ads: [],
      audiences: [],
      scheduledPosts: metaExtras.localScheduled || [],
      rules: metaExtras.rules || [],
      leads: [],
      commentTriggers: metaExtras.triggers || metaExtras.commentTriggers || [],
      quickReplies: [
        '¡Hola! Con gusto te compartimos los detalles.',
        '¿En qué podemos ayudarte hoy?',
      ],
      accountHealth: [],
    };
  }

  const token = session.accessToken;
  const metaDiagnostics = {
    granted: [],
    declined: [],
    errors: [],
  };

  let facebookProfile = session.user?.facebookProfile || null;
  let userProfile = {
    id: session.user?.metaId || session.user?.id || '',
    name: session.user?.name || '',
    email: session.user?.email || '',
    phone: session.user?.phone || '',
    company: session.user?.company || '',
    avatar: session.user?.avatar || '',
  };
  try {
    const fb = await fetchFacebookProfile(token);
    facebookProfile = fb;
    userProfile = {
      id: fb.id || userProfile.id,
      name: userProfile.name || fb.name,
      email: userProfile.email || fb.email,
      phone: userProfile.phone || '',
      company: userProfile.company || '',
      avatar: fb.avatar || userProfile.avatar,
    };
  } catch (err) {
    metaDiagnostics.errors.push(`Perfil (/me): ${err.message}`);
  }

  try {
    const permsRes = await metaFetch('/me/permissions', token);
    for (const p of permsRes.data || []) {
      if (p.status === 'granted') metaDiagnostics.granted.push(p.permission);
      else metaDiagnostics.declined.push(`${p.permission} (${p.status})`);
    }
  } catch (err) {
    metaDiagnostics.errors.push(`Permisos (/me/permissions): ${err.message}`);
  }

  let adAccountsRes = { data: [] };
  try {
    adAccountsRes = await metaFetch(
      '/me/adaccounts?fields=id,name,currency,account_status,spend_cap,amount_spent,balance,disable_reason,funding_source_details,insights.date_preset(last_30d){spend,impressions,clicks,ctr,actions,action_values}',
      token
    );
  } catch {
    try {
      adAccountsRes = await metaFetch(
        '/me/adaccounts?fields=id,name,currency,account_status,spend_cap,amount_spent,balance,insights.date_preset(last_30d){spend,impressions,clicks,ctr,actions,action_values}',
        token
      );
    } catch (err) {
      metaDiagnostics.errors.push(`Cuentas Ads (/me/adaccounts): ${err.message}`);
    }
  }

  const adAccounts = (adAccountsRes.data || []).map((acc) => {
    const ins = acc.insights?.data?.[0] || {};
    const spend = parseFloat(ins.spend || 0);
    const clicks = parseInt(ins.clicks || 0, 10);
    const impressions = parseInt(ins.impressions || 0, 10);
    const ctr = parseFloat(ins.ctr || 0);
    const purchaseVal = (ins.action_values || []).find((a) => a.action_type?.includes('purchase'));
    const purchaseCount = (ins.actions || []).find((a) => a.action_type?.includes('purchase') || a.action_type?.includes('lead'));
    const revenue = parseFloat(purchaseVal?.value || 0);
    const conversions = parseInt(purchaseCount?.value || 0, 10);

    return {
      id: acc.id,
      name: acc.name || acc.id,
      currency: acc.currency || 'USD',
      status: acc.account_status === 1 ? 'ACTIVE' : 'PAUSED',
      spendCap: acc.spend_cap ? parseFloat(acc.spend_cap) / 100 : 0,
      balanceDue: acc.balance ? parseFloat(acc.balance) / 100 : 0,
      fundingSource: acc.funding_source_details?.display_string || '',
      disableReason: acc.disable_reason || 0,
      spend,
      revenue,
      roas: spend > 0 ? +(revenue / spend).toFixed(2) : 0,
      impressions,
      clicks,
      conversions,
      cpa: conversions > 0 ? +(spend / conversions).toFixed(2) : 0,
      ctr,
    };
  });

  const campaigns = [];
  const adSets = [];
  const ads = [];
  const audiences = [];
  const pixels = [];
  const adBreakdowns = [];

  for (const acc of adAccounts.slice(0, 5)) {
    try {
      const pxRes = await metaFetch(`/${acc.id}/adspixels?fields=id,name,last_fired_time&limit=10`, token);
      for (const px of pxRes.data || []) {
        pixels.push({
          id: px.id,
          accountId: acc.id,
          accountName: acc.name,
          name: px.name || px.id,
          lastFiredTime: px.last_fired_time || '',
        });
      }
    } catch {
      // Pixel read optional
    }

    try {
      const brRes = await metaFetch(
        `/${acc.id}/insights?date_preset=last_30d&breakdowns=publisher_platform&fields=spend,impressions,clicks,ctr&limit=10`,
        token
      );
      for (const row of brRes.data || []) {
        adBreakdowns.push({
          accountId: acc.id,
          accountName: acc.name,
          platform: row.publisher_platform || 'meta',
          spend: parseFloat(row.spend || 0),
          impressions: parseInt(row.impressions || 0, 10),
          clicks: parseInt(row.clicks || 0, 10),
          ctr: parseFloat(row.ctr || 0),
        });
      }
    } catch {
      // Breakdowns optional
    }
    try {
      const cmpRes = await metaFetch(
        `/${acc.id}/campaigns?fields=id,name,objective,status,daily_budget,insights.date_preset(last_30d){spend,impressions,clicks,ctr,actions,action_values}&limit=25`,
        token
      );
      for (const cmp of cmpRes.data || []) {
        const ins = cmp.insights?.data?.[0] || {};
        const spend = parseFloat(ins.spend || 0);
        const clicks = parseInt(ins.clicks || 0, 10);
        const impressions = parseInt(ins.impressions || 0, 10);
        const ctr = parseFloat(ins.ctr || 0);
        const purchaseVal = (ins.action_values || []).find((a) => a.action_type?.includes('purchase'));
        const purchaseCount = (ins.actions || []).find((a) => a.action_type?.includes('purchase') || a.action_type?.includes('lead'));
        const revenue = parseFloat(purchaseVal?.value || 0);
        const conversions = parseInt(purchaseCount?.value || 0, 10);

        campaigns.push({
          id: cmp.id,
          accountId: acc.id,
          accountName: acc.name,
          name: cmp.name,
          objective: cmp.objective || 'CONVERSIONS',
          status: cmp.status,
          dailyBudget: cmp.daily_budget ? parseFloat(cmp.daily_budget) / 100 : 0,
          spend,
          revenue,
          roas: spend > 0 ? +(revenue / spend).toFixed(2) : 0,
          cpa: conversions > 0 ? +(spend / conversions).toFixed(2) : 0,
          ctr,
          clicks,
          impressions,
        });
      }
    } catch {
      // Continuar con la siguiente cuenta
    }

    try {
      const asRes = await metaFetch(
        `/${acc.id}/adsets?fields=id,campaign_id,name,status,daily_budget,insights.date_preset(last_30d){spend,frequency,ctr,action_values}&limit=25`,
        token
      );
      for (const as of asRes.data || []) {
        const ins = as.insights?.data?.[0] || {};
        const spend = parseFloat(ins.spend || 0);
        const rev = (ins.action_values || []).find((a) => a.action_type?.includes('purchase'));
        const revenue = parseFloat(rev?.value || 0);
        adSets.push({
          id: as.id,
          campaignId: as.campaign_id,
          name: as.name,
          status: as.status,
          dailyBudget: as.daily_budget ? parseFloat(as.daily_budget) / 100 : 0,
          spend,
          frequency: parseFloat(ins.frequency || 0),
          ctr: parseFloat(ins.ctr || 0),
          roas: spend > 0 ? +(revenue / spend).toFixed(2) : 0,
        });
      }
    } catch {
      // Ignorar si falta permiso
    }

    try {
      const adsRes = await metaFetch(
        `/${acc.id}/ads?fields=id,adset_id,name,effective_status,ad_review_feedback,insights.date_preset(last_30d){spend,ctr,frequency,actions}&limit=25`,
        token
      );
      for (const ad of adsRes.data || []) {
        const ins = ad.insights?.data?.[0] || {};
        const conv = (ins.actions || []).find((a) => a.action_type?.includes('purchase') || a.action_type?.includes('lead'));
        const fb = ad.ad_review_feedback?.global ? Object.values(ad.ad_review_feedback.global).join(', ') : '';
        ads.push({
          id: ad.id,
          adSetId: ad.adset_id,
          name: ad.name,
          status: ad.effective_status,
          spend: parseFloat(ins.spend || 0),
          ctr: parseFloat(ins.ctr || 0),
          frequency: parseFloat(ins.frequency || 0),
          conversions: parseInt(conv?.value || 0, 10),
          rejectedReason: fb,
        });
      }
    } catch {
      // Ignorar
    }

    try {
      const audRes = await metaFetch(
        `/${acc.id}/customaudiences?fields=id,name,subtype,approximate_count_lower_bound&limit=20`,
        token
      );
      for (const aud of audRes.data || []) {
        audiences.push({
          id: aud.id,
          accountId: acc.id,
          name: aud.name,
          subtype: aud.subtype || 'CUSTOM',
          size: aud.approximate_count_lower_bound || 0,
        });
      }
    } catch {
      // Ignorar
    }
  }

  let pagesRes = { data: [] };
  try {
    pagesRes = await metaFetch(
      '/me/accounts?fields=id,name,category,fan_count,link,picture{url},access_token,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography}',
      token
    );
  } catch (err) {
    metaDiagnostics.errors.push(`Páginas (/me/accounts): ${err.message}`);
  }

  // También consultar Business Manager por páginas (propias y de cliente), cuentas IG y WhatsApp Business
  const pageMap = new Map();
  for (const pg of pagesRes.data || []) {
    pageMap.set(pg.id, pg);
  }
  const businesses = [];
  const businessUsers = [];
  const catalogs = [];
  const standaloneIgMap = new Map();
  const whatsappAccounts = [];
  try {
    let bizRes;
    try {
      bizRes = await metaFetch(
        '/me/businesses?fields=id,name,verification_status,business_users{id,name,email,role},owned_product_catalogs{id,name,product_count},owned_pages{id,name,category,fan_count,link,picture{url},access_token,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography}},client_pages{id,name,category,fan_count,link,picture{url},access_token,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography}},owned_instagram_accounts{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography},owned_whatsapp_business_accounts{id,name,phone_numbers{id,display_phone_number,verified_name,quality_rating},message_templates{name,status,language}}',
        token
      );
    } catch {
      bizRes = await metaFetch(
        '/me/businesses?fields=id,name,verification_status,owned_pages{id,name,category,fan_count,link,picture{url},access_token,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography}},client_pages{id,name,category,fan_count,link,picture{url},access_token,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography}},owned_instagram_accounts{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography},owned_whatsapp_business_accounts{id,name,phone_numbers{id,display_phone_number,verified_name,quality_rating},message_templates{name,status,language}}',
        token
      );
    }
    for (const biz of bizRes.data || []) {
      businesses.push({
        id: biz.id,
        name: biz.name,
        verificationStatus: biz.verification_status || 'unverified',
      });
      for (const bu of biz.business_users?.data || []) {
        businessUsers.push({
          id: bu.id,
          businessId: biz.id,
          businessName: biz.name,
          name: bu.name || bu.email || bu.id,
          email: bu.email || '',
          role: bu.role || 'EMPLOYEE',
        });
      }
      for (const cat of biz.owned_product_catalogs?.data || []) {
        catalogs.push({
          id: cat.id,
          businessId: biz.id,
          businessName: biz.name,
          name: cat.name || cat.id,
          productCount: cat.product_count || 0,
        });
      }
      for (const pg of [...(biz.owned_pages?.data || []), ...(biz.client_pages?.data || [])]) {
        if (!pageMap.has(pg.id)) pageMap.set(pg.id, pg);
      }
      for (const igAcc of biz.owned_instagram_accounts?.data || []) {
        if (igAcc?.id && !standaloneIgMap.has(igAcc.id)) {
          standaloneIgMap.set(igAcc.id, { ...igAcc, businessName: biz.name });
        }
      }
      for (const wa of biz.owned_whatsapp_business_accounts?.data || []) {
        whatsappAccounts.push({
          id: wa.id,
          name: wa.name,
          businessName: biz.name,
          phones: wa.phone_numbers?.data || [],
          templates: (wa.message_templates?.data || []).filter((tpl) => tpl.status === 'APPROVED'),
        });
      }
    }
  } catch (err) {
    metaDiagnostics.errors.push(`Business Manager (/me/businesses): ${err.message}`);
  }

  const pages = [];
  const instagramProfiles = [];
  const seenIgIds = new Set();
  const posts = [];
  const conversations = [];
  const scheduledPosts = [];
  const leads = [];

  for (const pg of Array.from(pageMap.values()).slice(0, 10)) {
    const ig = pg.instagram_business_account;
    const pgToken = pg.access_token || token;
    if (ig?.id && !seenIgIds.has(ig.id)) {
      seenIgIds.add(ig.id);
      instagramProfiles.push({
        id: ig.id,
        username: ig.username || '',
        name: ig.name || pg.name,
        avatar: ig.profile_picture_url || '',
        followers: ig.followers_count || 0,
        follows: ig.follows_count || 0,
        mediaCount: ig.media_count || 0,
        biography: ig.biography || '',
        linkedPageName: pg.name,
      });
    }

    let reach30d = 0;
    let engagementRate = 0;
    try {
      const pgIns = await metaFetch(
        `/${pg.id}/insights?metric=page_impressions_unique,page_post_engagements&period=days_28`,
        pgToken
      );
      const impVal = (pgIns.data || []).find((m) => m.name === 'page_impressions_unique')?.values?.[0]?.value || 0;
      const engVal = (pgIns.data || []).find((m) => m.name === 'page_post_engagements')?.values?.[0]?.value || 0;
      reach30d = impVal;
      engagementRate = impVal > 0 ? +((engVal / impVal) * 100).toFixed(2) : 0;
    } catch {
      // Ignorar si faltan insights de página
    }

    pages.push({
      id: pg.id,
      igId: ig?.id || null,
      name: pg.name,
      category: pg.category || 'Página de Facebook',
      avatar: pg.picture?.data?.url || '',
      link: pg.link || '',
      platform: ig ? 'Facebook + Instagram' : 'Facebook',
      igHandle: ig ? `@${ig.username}` : '-',
      followers: (pg.fan_count || 0) + (ig?.followers_count || 0),
      reach30d,
      engagementRate,
    });

    // 1. Posts de Facebook Page
    try {
      const feedRes = await metaFetch(
        `/${pg.id}/posts?fields=id,message,full_picture,permalink_url,created_time,likes.summary(true),comments.limit(5){id,from,message}&limit=10`,
        pgToken
      );
      for (const p of feedRes.data || []) {
        posts.push({
          id: p.id,
          pageId: pg.id,
          pageName: pg.name,
          platform: 'Facebook',
          imageUrl: p.full_picture || '',
          permalink: p.permalink_url || '',
          message: p.message || '(Publicación multimedia)',
          createdAt: p.created_time,
          likes: p.likes?.summary?.total_count || 0,
          commentsCount: p.comments?.data?.length || 0,
          reach: 0,
          comments: (p.comments?.data || []).map((c) => ({
            id: c.id,
            author: c.from?.name || 'Usuario',
            text: c.message,
            replied: false,
            replyText: '',
          })),
        });
      }
    } catch (err) {
      metaDiagnostics.errors.push(`Posts FB (${pg.name}): ${err.message}`);
    }

    // 2. Publicaciones de Instagram Business
    if (ig?.id) {
      try {
        const igMediaRes = await metaFetch(
          `/${ig.id}/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,comments.limit(5){id,username,text}&limit=10`,
          pgToken
        );
        for (const m of igMediaRes.data || []) {
          posts.push({
            id: m.id,
            pageId: pg.id,
            pageName: `${pg.name} (@${ig.username})`,
            platform: 'Instagram',
            imageUrl: m.thumbnail_url || m.media_url || '',
            permalink: m.permalink || '',
            message: m.caption || `(${m.media_type || 'Media IG'})`,
            createdAt: m.timestamp,
            likes: m.like_count || 0,
            commentsCount: m.comments_count || 0,
            reach: 0,
            comments: (m.comments?.data || []).map((c) => ({
              id: c.id,
              author: c.username || 'Usuario IG',
              text: c.text,
              replied: false,
              replyText: '',
            })),
          });
        }
      } catch (err) {
        metaDiagnostics.errors.push(`Media IG (${pg.name}): ${err.message}`);
      }
    }

    // 3. Conversaciones de Messenger
    try {
      const convRes = await metaFetch(
        `/${pg.id}/conversations?platform=messenger&fields=id,participants,updated_time,messages.limit(10){id,from,message,created_time}&limit=10`,
        pgToken
      );
      for (const conv of convRes.data || []) {
        const other = (conv.participants?.data || []).find((p) => p.id !== pg.id) || {};
        const msgs = (conv.messages?.data || [])
          .slice()
          .reverse()
          .map((m) => ({
            id: m.id,
            sender: m.from?.id === pg.id ? 'page' : 'user',
            text: m.message || '(Adjunto)',
            createdAt: m.created_time,
          }));
        conversations.push({
          id: conv.id,
          pageId: pg.id,
          pageName: pg.name,
          platform: 'Messenger',
          participantId: other.id || '',
          participantName: other.name || 'Usuario de Messenger',
          unread: msgs.length > 0 && msgs[msgs.length - 1].sender === 'user',
          updatedAt: conv.updated_time,
          messages: msgs,
        });
      }
    } catch (err) {
      metaDiagnostics.errors.push(`Messenger (${pg.name}): ${err.message}`);
    }

    // 4. Conversaciones de Instagram Direct (IG DM)
    try {
      const igConvRes = await metaFetch(
        `/${pg.id}/conversations?platform=instagram&fields=id,participants,updated_time,messages.limit(10){id,from,message,created_time}&limit=10`,
        pgToken
      );
      for (const conv of igConvRes.data || []) {
        const other = (conv.participants?.data || []).find((p) => p.id !== pg.id && p.id !== ig?.id) || {};
        const msgs = (conv.messages?.data || [])
          .slice()
          .reverse()
          .map((m) => ({
            id: m.id,
            sender: m.from?.id === pg.id || m.from?.id === ig?.id ? 'page' : 'user',
            text: m.message || '(Adjunto)',
            createdAt: m.created_time,
          }));
        conversations.push({
          id: conv.id,
          pageId: pg.id,
          pageName: pg.name,
          platform: 'Instagram DM',
          participantId: other.id || '',
          participantName: other.username ? `@${other.username}` : other.name || 'Usuario IG',
          unread: msgs.length > 0 && msgs[msgs.length - 1].sender === 'user',
          updatedAt: conv.updated_time,
          messages: msgs,
        });
      }
    } catch (err) {
      metaDiagnostics.errors.push(`IG DM (${pg.name}): ${err.message}`);
    }

    // 5. Publicaciones programadas
    try {
      const schRes = await metaFetch(
        `/${pg.id}/scheduled_posts?fields=id,message,scheduled_publish_time&limit=10`,
        pgToken
      );
      for (const s of schRes.data || []) {
        scheduledPosts.push({
          id: s.id,
          pageId: pg.id,
          pageName: pg.name,
          platforms: ['Facebook'],
          message: s.message || '(Publicación programada)',
          scheduledFor: s.scheduled_publish_time
            ? new Date(s.scheduled_publish_time * 1000).toISOString().slice(0, 16)
            : '',
          status: 'PROGRAMADO',
        });
      }
    } catch {
      // Ignorar
    }

    // 6. Meta Lead Ads
    try {
      const formsRes = await metaFetch(
        `/${pg.id}/leadgen_forms?fields=id,name,leads.limit(10){id,created_time,field_data}&limit=5`,
        pgToken
      );
      for (const form of formsRes.data || []) {
        for (const ld of form.leads?.data || []) {
          const getField = (k) =>
            (ld.field_data || []).find((f) => f.name?.toLowerCase().includes(k))?.values?.[0] || '';
          leads.push({
            id: ld.id,
            name: getField('name') || getField('nombre') || 'Prospecto Meta',
            email: getField('email') || '-',
            phone: getField('phone') || getField('tel') || '-',
            campaignName: form.name || 'Formulario Meta',
            status: 'Nuevo',
            createdAt: ld.created_time,
          });
        }
      }
    } catch {
      // Ignorar
    }
  }

  // 7. Cuentas de Instagram Business en Portafolio sin página asociada
  for (const igAcc of standaloneIgMap.values()) {
    if (seenIgIds.has(igAcc.id)) continue;
    seenIgIds.add(igAcc.id);
    instagramProfiles.push({
      id: igAcc.id,
      username: igAcc.username || '',
      name: igAcc.name || `@${igAcc.username || igAcc.id}`,
      avatar: igAcc.profile_picture_url || '',
      followers: igAcc.followers_count || 0,
      follows: igAcc.follows_count || 0,
      mediaCount: igAcc.media_count || 0,
      biography: igAcc.biography || '',
      linkedPageName: igAcc.businessName || 'Portafolio Business',
    });
    try {
      const igMediaRes = await metaFetch(
        `/${igAcc.id}/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,comments.limit(5){id,username,text}&limit=12`,
        token
      );
      for (const m of igMediaRes.data || []) {
        posts.push({
          id: m.id,
          pageId: igAcc.id,
          pageName: igAcc.username ? `@${igAcc.username}` : igAcc.name || 'Instagram',
          platform: 'Instagram',
          imageUrl: m.thumbnail_url || m.media_url || '',
          permalink: m.permalink || '',
          message: m.caption || `(${m.media_type || 'Media IG'})`,
          createdAt: m.timestamp,
          likes: m.like_count || 0,
          commentsCount: m.comments_count || 0,
          reach: 0,
          comments: (m.comments?.data || []).map((c) => ({
            id: c.id,
            author: c.username || 'Usuario IG',
            text: c.text,
            replied: false,
            replyText: '',
          })),
        });
      }
    } catch (err) {
      metaDiagnostics.errors.push(`Media IG (${igAcc.username || igAcc.id}): ${err.message}`);
    }
  }

  const timeseries = [];
  if (adAccounts.length > 0) {
    try {
      const dailyRes = await metaFetch(
        `/${adAccounts[0].id}/insights?date_preset=last_30d&time_increment=1&fields=date_start,spend,action_values`,
        token
      );
      for (const row of dailyRes.data || []) {
        const rev = (row.action_values || []).find((a) => a.action_type?.includes('purchase'));
        timeseries.push({
          date: row.date_start,
          spend: parseFloat(row.spend || 0),
          revenue: parseFloat(rev?.value || 0),
          organicReach: 0,
        });
      }
    } catch {
      // Ignorar
    }
  }

  const metaExtras = readMetaUserStore(session.user?.id);
  const [resolvedWa, threadsData] = await Promise.all([
    resolveManualWhatsAppAccount(metaExtras, token),
    fetchThreadsAccountData(metaExtras.threadsCreds),
  ]);
  if (resolvedWa && !whatsappAccounts.some((w) => w.id === resolvedWa.id)) {
    whatsappAccounts.unshift(resolvedWa);
  }
  const seenPostIds = new Set(posts.map((p) => p.id));
  for (const tp of threadsData.posts) {
    if (!seenPostIds.has(tp.id)) posts.push(tp);
  }

  const mergedLeads = leads.map((l) => {
    const ov = metaExtras.leadOverrides?.[l.id];
    return ov ? { ...l, status: ov.status || l.status, note: ov.note || '' } : { ...l, note: '' };
  });
  const mergedScheduled = [...(metaExtras.localScheduled || []), ...scheduledPosts];

  return {
    mode: 'meta',
    metaDiagnostics,
    userProfile,
    facebookProfile,
    businesses,
    businessUsers,
    catalogs,
    pixels,
    adBreakdowns,
    instagramProfiles,
    adAccounts,
    campaigns,
    pages,
    whatsappAccounts,
    threadsConnected: Boolean(metaExtras.threadsCreds?.threadsAccessToken && metaExtras.threadsCreds?.threadsUserId),
    threadsProfile: threadsData.profile,
    posts,
    conversations,
    timeseries,
    adSets,
    ads,
    audiences,
    scheduledPosts: mergedScheduled,
    rules: metaExtras.rules || [],
    leads: mergedLeads,
    commentTriggers: metaExtras.triggers || [],
    quickReplies: [
      '¡Hola! Con gusto te compartimos los detalles.',
      '¿En qué podemos ayudarte hoy?',
    ],
    accountHealth: adAccounts.map((a) => ({
      accountId: a.id,
      accountName: a.name,
      spendCap: a.spendCap || 0,
      currentSpend: a.spend,
      balanceDue: a.balanceDue || 0,
      fundingSource: a.fundingSource || '',
      disableReason: a.disableReason || 0,
      pixelStatus: pixels.some((px) => px.accountId === a.id) ? 'ACTIVO' : 'SIN PÍXEL',
      events24h: a.conversions,
      rejectedAds: ads.filter((ad) => ad.status === 'DISAPPROVED').length,
    })),
  };
}

function requireMetaToken(session) {
  if (!session?.accessToken) {
    throw new Error('Conecta tu cuenta de Meta para realizar esta acción.');
  }
  return session.accessToken;
}

export async function clientToggleCampaign(session, id, status) {
  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    const cmp = state.campaigns.find((c) => c.id === id);
    if (!cmp) throw new Error('Campaña no encontrada');
    cmp.status = status;
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const token = requireMetaToken(session);
  await metaFetch(`/${id}`, token, { method: 'POST', body: { status } });
  return { ok: true };
}

export async function clientUpdateBudget(session, id, dailyBudget) {
  const num = Number(dailyBudget);
  if (!Number.isFinite(num) || num <= 0) throw new Error('El presupuesto debe ser mayor a 0');

  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    const cmp = state.campaigns.find((c) => c.id === id);
    if (!cmp) throw new Error('Campaña no encontrada');
    cmp.dailyBudget = num;
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const token = requireMetaToken(session);
  await metaFetch(`/${id}`, token, {
    method: 'POST',
    body: { daily_budget: Math.round(num * 100) },
  });
  return { ok: true };
}

async function waitForIgContainer(containerId, token, maxAttempts = 12) {
  for (let i = 0; i < maxAttempts; i++) {
    const res = await metaFetch(`/${containerId}?fields=status_code,status`, token);
    const code = res?.status_code;
    if (code === 'FINISHED' || !code) return;
    if (code === 'ERROR' || code === 'EXPIRED') {
      throw new Error(`Instagram rechazó el archivo multimedia (${res?.status || code}).`);
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  throw new Error('Instagram tardó demasiado en procesar el archivo. Intenta de nuevo en unos segundos.');
}

async function resolvePageToken(accessToken, pageId) {
  if (!accessToken) return '';
  try {
    const pagesRes = await metaFetch('/me/accounts?fields=id,access_token', accessToken);
    const pg = (pagesRes.data || []).find((p) => p.id === pageId);
    return pg?.access_token || accessToken;
  } catch {
    return accessToken;
  }
}

export async function clientPublishPost(session, pageId, message, imageUrl = '', targetPlatform = 'Facebook', options = {}) {
  if (!message?.trim()) throw new Error('El texto no puede estar vacío');
  const { mediaType = 'post', mediaUrls = [] } = options;
  const urls = (mediaUrls.length ? mediaUrls : imageUrl?.trim() ? [imageUrl.trim()] : []).filter(Boolean);

  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    const page = state.pages.find((p) => p.id === pageId) || state.pages[0];
    state.posts.unshift({
      id: `post_${Date.now()}`,
      pageId: page.id,
      pageName: page.name,
      platform: targetPlatform,
      mediaType,
      imageUrl: urls[0] || '',
      message: message.trim(),
      createdAt: new Date().toISOString(),
      likes: 0,
      commentsCount: 0,
      reach: 120,
      comments: [],
    });
    saveDemoState(session.user.id, state);
    return { ok: true };
  }

  const token = requireMetaToken(session);
  const pagesRes = await metaFetch(
    '/me/accounts?fields=id,access_token,instagram_business_account{id}',
    token
  );
  const pg = (pagesRes.data || []).find((p) => p.id === pageId);
  const pageToken = pg?.access_token || session.accessToken;

  if (targetPlatform === 'Instagram') {
    const igId = pg?.instagram_business_account?.id;
    if (!igId) throw new Error('Esta página no tiene una cuenta de Instagram Business vinculada.');

    if (mediaType === 'carousel') {
      if (urls.length < 2) throw new Error('Un carrusel de Instagram requiere al menos 2 URLs de imagen.');
      const childIds = [];
      for (const u of urls.slice(0, 10)) {
        const child = await metaFetch(`/${igId}/media`, pageToken, {
          method: 'POST',
          body: { image_url: u, is_carousel_item: true },
        });
        childIds.push(child.id);
      }
      const parent = await metaFetch(`/${igId}/media`, pageToken, {
        method: 'POST',
        body: { media_type: 'CAROUSEL', children: childIds.join(','), caption: message.trim() },
      });
      await waitForIgContainer(parent.id, pageToken);
      await metaFetch(`/${igId}/media_publish`, pageToken, {
        method: 'POST',
        body: { creation_id: parent.id },
      });
      return { ok: true };
    }

    if (mediaType === 'reel') {
      if (!urls[0]) throw new Error('Para publicar un Reel en Instagram proporciona la URL pública del video (.mp4).');
      const container = await metaFetch(`/${igId}/media`, pageToken, {
        method: 'POST',
        body: { media_type: 'REELS', video_url: urls[0], caption: message.trim() },
      });
      await waitForIgContainer(container.id, pageToken);
      await metaFetch(`/${igId}/media_publish`, pageToken, {
        method: 'POST',
        body: { creation_id: container.id },
      });
      return { ok: true };
    }

    if (mediaType === 'story') {
      if (!urls[0]) throw new Error('Para publicar una Historia en Instagram proporciona una URL de imagen o video.');
      const isVideo = /\.(mp4|mov)$/i.test(urls[0]);
      const container = await metaFetch(`/${igId}/media`, pageToken, {
        method: 'POST',
        body: isVideo
          ? { media_type: 'STORIES', video_url: urls[0] }
          : { media_type: 'STORIES', image_url: urls[0] },
      });
      await waitForIgContainer(container.id, pageToken);
      await metaFetch(`/${igId}/media_publish`, pageToken, {
        method: 'POST',
        body: { creation_id: container.id },
      });
      return { ok: true };
    }

    if (!urls[0]) throw new Error('Para publicar en Instagram necesitas proporcionar una URL pública de imagen.');
    const container = await metaFetch(`/${igId}/media`, pageToken, {
      method: 'POST',
      body: { image_url: urls[0], caption: message.trim() },
    });
    await waitForIgContainer(container.id, pageToken);
    await metaFetch(`/${igId}/media_publish`, pageToken, {
      method: 'POST',
      body: { creation_id: container.id },
    });
    return { ok: true };
  }

  // Facebook: reel/video, carrusel de fotos, o post estándar
  if (mediaType === 'reel' && urls[0]) {
    await metaFetch(`/${pageId}/videos`, pageToken, {
      method: 'POST',
      body: { file_url: urls[0], description: message.trim() },
    });
    return { ok: true };
  }

  if (mediaType === 'carousel' && urls.length >= 2) {
    const attached = [];
    for (const u of urls.slice(0, 10)) {
      const up = await metaFetch(`/${pageId}/photos`, pageToken, {
        method: 'POST',
        body: { url: u, published: false },
      });
      attached.push({ media_fbid: up.id });
    }
    await metaFetch(`/${pageId}/feed`, pageToken, {
      method: 'POST',
      body: { message: message.trim(), attached_media: attached },
    });
    return { ok: true };
  }

  if (urls[0]) {
    await metaFetch(`/${pageId}/photos`, pageToken, {
      method: 'POST',
      body: { url: urls[0], caption: message.trim() },
    });
  } else {
    await metaFetch(`/${pageId}/feed`, pageToken, {
      method: 'POST',
      body: { message: message.trim() },
    });
  }
  return { ok: true };
}

export async function clientPublishMulti({
  session,
  targets = [],
  message,
  imageUrl = '',
  mediaType = 'post',
  mediaUrls = [],
  whatsappPhoneId = '',
  whatsappTo = '',
  whatsappTemplate = '',
  whatsappTemplateLang = 'es',
  whatsappTemplateParams = '',
}) {
  if (!message?.trim()) throw new Error('El texto no puede estar vacío');
  if (!targets || targets.length === 0) throw new Error('Selecciona al menos una cuenta y plataforma destino');

  const results = [];
  const store = readMetaUserStore(session?.user?.id);

  for (const t of targets) {
    try {
      if (t.platform === 'Threads') {
        if (session.mode === 'demo') {
          const state = getDemoState(session.user.id);
          const page = state.pages.find((p) => p.id === t.pageId) || state.pages[0];
          state.posts.unshift({
            id: `post_${Date.now()}_Threads`,
            pageId: page.id,
            pageName: page.name,
            platform: 'Threads',
            imageUrl: imageUrl?.trim() || '',
            message: message.trim(),
            createdAt: new Date().toISOString(),
            likes: 0,
            commentsCount: 0,
            reach: 180,
            comments: [],
          });
          saveDemoState(session.user.id, state);
          results.push({ target: `${t.pageName} (Threads)`, ok: true });
        } else {
          const creds = store.threadsCreds;
          if (!creds?.threadsAccessToken || !creds?.threadsUserId) {
            throw new Error('Configura tu Threads User ID y Token en Estudio / Configuración para publicar en Threads.');
          }
          const createUrl = new URL(`https://graph.threads.net/v1.0/${creds.threadsUserId}/threads`);
          createUrl.searchParams.set('media_type', imageUrl?.trim() ? 'IMAGE' : 'TEXT');
          if (imageUrl?.trim()) createUrl.searchParams.set('image_url', imageUrl.trim());
          createUrl.searchParams.set('text', message.trim());
          createUrl.searchParams.set('access_token', creds.threadsAccessToken);
          const cRes = await fetch(createUrl.toString(), { method: 'POST' });
          const cData = await cRes.json();
          if (!cRes.ok || cData.error) throw new Error(cData?.error?.message || 'Error creando hilo en Threads');

          const pubUrl = new URL(`https://graph.threads.net/v1.0/${creds.threadsUserId}/threads_publish`);
          pubUrl.searchParams.set('creation_id', cData.id);
          pubUrl.searchParams.set('access_token', creds.threadsAccessToken);
          const pRes = await fetch(pubUrl.toString(), { method: 'POST' });
          const pData = await pRes.json();
          if (!pRes.ok || pData.error) throw new Error(pData?.error?.message || 'Error publicando en Threads');
          results.push({ target: `${t.pageName} (Threads)`, ok: true });
        }
      } else if (t.platform === 'WhatsApp') {
        if (session.mode === 'demo') {
          const state = getDemoState(session.user.id);
          const page = state.pages.find((p) => p.id === t.pageId) || state.pages[0];
          state.posts.unshift({
            id: `post_${Date.now()}_WhatsApp`,
            pageId: page?.id || t.pageId,
            pageName: page?.name || t.pageName || 'WhatsApp Business',
            platform: 'WhatsApp Difusión',
            imageUrl: imageUrl?.trim() || '',
            message: message.trim(),
            createdAt: new Date().toISOString(),
            likes: 0,
            commentsCount: 0,
            reach: 240,
            comments: [],
          });
          saveDemoState(session.user.id, state);
          results.push({ target: `${t.pageName} (WhatsApp)`, ok: true });
        } else {
          if (!session?.accessToken) {
            throw new Error('Conecta tu cuenta de Meta para enviar mensajes por WhatsApp Cloud API.');
          }
          if (!whatsappPhoneId || !whatsappTo?.trim()) {
            throw new Error('Selecciona el Phone Number ID de WhatsApp y escribe el número destino (ej. 584121234567).');
          }
          const parsedParams = String(whatsappTemplateParams || '')
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean);
          const body = whatsappTemplate?.trim()
            ? {
                messaging_product: 'whatsapp',
                to: whatsappTo.trim(),
                type: 'template',
                template: {
                  name: whatsappTemplate.trim(),
                  language: { code: whatsappTemplateLang || 'es' },
                  ...(parsedParams.length > 0
                    ? {
                        components: [
                          {
                            type: 'body',
                            parameters: parsedParams.map((text) => ({ type: 'text', text })),
                          },
                        ],
                      }
                    : {}),
                },
              }
            : {
                messaging_product: 'whatsapp',
                to: whatsappTo.trim(),
                type: 'text',
                text: { body: message.trim() },
              };
          await metaFetch(`/${whatsappPhoneId}/messages`, session.accessToken, { method: 'POST', body });
          results.push({ target: `${t.pageName} (WhatsApp)`, ok: true });
        }
      } else {
        await clientPublishPost(session, t.pageId, message, imageUrl, t.platform, { mediaType, mediaUrls });
        results.push({ target: `${t.pageName} (${t.platform})`, ok: true });
      }
    } catch (err) {
      results.push({ target: `${t.pageName} (${t.platform})`, ok: false, error: err.message });
    }
  }
  return { results };
}

export async function clientEditPost(session, postId, newMessage) {
  if (!newMessage?.trim()) throw new Error('El texto no puede estar vacío');

  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    const post = state.posts.find((p) => p.id === postId);
    if (!post) throw new Error('Publicación no encontrada');
    post.message = newMessage.trim();
    saveDemoState(session.user.id, state);
    return { ok: true };
  }

  if (!session?.accessToken) {
    throw new Error('Conecta tu cuenta de Meta para editar publicaciones.');
  }
  const pageIdGuess = String(postId || '').includes('_') ? String(postId).split('_')[0] : '';
  const postToken = pageIdGuess ? await resolvePageToken(session.accessToken, pageIdGuess) : session.accessToken;
  await metaFetch(`/${postId}`, postToken, {
    method: 'POST',
    body: { message: newMessage.trim() },
  });
  return { ok: true };
}

export async function clientDeletePost(session, postId) {
  if (!session) throw new Error('Sesión expirada');
  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    state.posts = state.posts.filter((p) => p.id !== postId);
    saveDemoState(session.user.id, state);
    return { ok: true };
  }

  if (!session?.accessToken) {
    throw new Error('Conecta tu cuenta de Meta para eliminar publicaciones.');
  }
  const pageIdGuess = String(postId || '').includes('_') ? String(postId).split('_')[0] : '';
  const postToken = pageIdGuess ? await resolvePageToken(session.accessToken, pageIdGuess) : session.accessToken;
  await metaFetch(`/${postId}`, postToken, { method: 'DELETE' });
  return { ok: true };
}

export async function clientSendDm(session, conversationId, text) {
  if (!session) throw new Error('Sesión expirada');
  if (!text?.trim()) throw new Error('El mensaje no puede estar vacío');

  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    state.conversations = state.conversations || [];
    const conv = state.conversations.find((c) => c.id === conversationId);
    if (!conv) throw new Error('Conversación no encontrada');
    conv.messages.push({
      id: `m_${Date.now()}`,
      sender: 'page',
      text: text.trim(),
      createdAt: new Date().toISOString(),
    });
    conv.unread = false;
    conv.updatedAt = new Date().toISOString();
    saveDemoState(session.user.id, state);
    return { ok: true };
  }

  if (!session?.accessToken) {
    throw new Error('Conecta tu cuenta de Meta para enviar mensajes directos.');
  }

  const pagesRes = await metaFetch(
    '/me/accounts?fields=id,access_token,instagram_business_account{id},conversations.limit(15){id,participants}',
    session.accessToken
  );
  let targetPage = null;
  let targetConv = null;
  for (const pg of pagesRes.data || []) {
    const found = (pg.conversations?.data || []).find((c) => c.id === conversationId);
    if (found) {
      targetPage = pg;
      targetConv = found;
      break;
    }
    // También buscar en conversaciones de Instagram Business
    if (pg.instagram_business_account?.id) {
      try {
        const igConvs = await metaFetch(
          `/${pg.id}/conversations?platform=instagram&fields=id,participants&limit=15`,
          pg.access_token || session.accessToken
        );
        const foundIg = (igConvs.data || []).find((c) => c.id === conversationId);
        if (foundIg) {
          targetPage = pg;
          targetConv = foundIg;
          break;
        }
      } catch {
        // continuar con siguiente página
      }
    }
  }
  if (!targetPage || !targetConv) throw new Error('Conversación no encontrada');

  const ownIds = new Set([targetPage.id, targetPage.instagram_business_account?.id].filter(Boolean));
  const participant = (targetConv.participants?.data || []).find((pt) => !ownIds.has(pt.id));
  if (!participant?.id) throw new Error('No se encontró el destinatario de la conversación');

  const pageToken = targetPage.access_token || session.accessToken;
  await metaFetch(`/${targetPage.id}/messages`, pageToken, {
    method: 'POST',
    body: {
      messaging_type: 'RESPONSE',
      recipient: { id: participant.id },
      message: { text: text.trim() },
    },
  });
  return { ok: true };
}

export async function clientReplyComment(session, commentId, replyText, options = {}) {
  if (!session) throw new Error('Sesión expirada');
  if (!replyText?.trim()) throw new Error('La respuesta no puede estar vacía');

  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    for (const post of state.posts) {
      const c = post.comments.find((item) => item.id === commentId);
      if (c) {
        c.replied = true;
        c.replyText = replyText.trim();
        saveDemoState(session.user.id, state);
        return { ok: true };
      }
    }
    throw new Error('Comentario no encontrado');
  }

  if (!session?.accessToken) {
    throw new Error('Conecta tu cuenta de Meta para responder comentarios.');
  }

  const commentToken = options.pageId
    ? await resolvePageToken(session.accessToken, options.pageId)
    : session.accessToken;

  if (options.platform === 'Instagram') {
    await metaFetch(`/${commentId}/replies`, commentToken, {
      method: 'POST',
      body: { message: replyText.trim() },
    });
    return { ok: true };
  }

  try {
    await metaFetch(`/${commentId}/comments`, commentToken, {
      method: 'POST',
      body: { message: replyText.trim() },
    });
  } catch (err) {
    // Fallback para comentarios de Instagram cuando no se indicó plataforma
    await metaFetch(`/${commentId}/replies`, commentToken, {
      method: 'POST',
      body: { message: replyText.trim() },
    });
  }
  return { ok: true };
}

// ============================================================================
// Gemini API directo desde el navegador (con Function Calling) + Fallback local
// ============================================================================
function buildLocalFallback(message, metaContext) {
  const q = message.toLowerCase();
  const campaigns = metaContext.campaigns || [];
  const adAccounts = metaContext.adAccounts || [];
  const posts = metaContext.posts || [];

  const totalSpend = adAccounts.reduce((acc, a) => acc + a.spend, 0);
  const totalRev = adAccounts.reduce((acc, a) => acc + a.revenue, 0);
  const avgRoas = totalSpend > 0 ? (totalRev / totalSpend).toFixed(2) : '0.00';

  const bestCmp = [...campaigns].sort((a, b) => b.roas - a.roas)[0];
  const worstCmp = [...campaigns].filter((c) => c.status === 'ACTIVE').sort((a, b) => a.roas - b.roas)[0];
  const pendingComment = posts.flatMap((p) => p.comments || []).find((c) => !c.replied);
  const unreadDm = (metaContext.conversations || []).find((c) => c.unread);
  const newLead = (metaContext.leads || []).find((l) => l.status === 'Nuevo');
  const fatiguedAd = (metaContext.ads || []).find((a) => a.frequency >= 3.2 && a.ctr < 2.2);
  const rejectedAd = (metaContext.ads || []).find((a) => a.status === 'DISAPPROVED');
  const alertHealth = (metaContext.accountHealth || []).find((h) => h.pixelStatus === 'ALERTA' || h.rejectedAds > 0);
  const topWinnerAd = [...(metaContext.ads || [])].filter((a) => a.status === 'ACTIVE').sort((a, b) => b.conversions - a.conversions)[0];

  const proposedActions = [];
  const lines = [
    `**Resumen rápido (${adAccounts.length} cuentas)** *(Modo análisis inteligente)*:`,
    `- Gasto total: **$${totalSpend.toFixed(2)}** | Ingresos: **$${totalRev.toFixed(2)}** | ROAS global: **${avgRoas}x**`,
  ];

  if (bestCmp) {
    lines.push(`- Mejor campaña: **${bestCmp.name}** (${bestCmp.accountName}) con ROAS **${bestCmp.roas}x**.`);
  }

  if ((q.includes('pausa') || q.includes('optimiz') || q.includes('peor') || q.includes('recomend') || q.includes('accion')) && worstCmp) {
    lines.push(`- Alerta: **${worstCmp.name}** tiene el rendimiento más bajo (ROAS **${worstCmp.roas}x**, CPA **$${worstCmp.cpa}**).`);
    proposedActions.push({
      id: `act_${Date.now()}_1`,
      type: 'toggle_campaign_status',
      label: `Pausar "${worstCmp.name}"`,
      params: {
        campaignId: worstCmp.id,
        campaignName: worstCmp.name,
        nextStatus: 'PAUSED',
        reason: `ROAS bajo (${worstCmp.roas}x) y CPA elevado ($${worstCmp.cpa}).`,
      },
    });
  }

  if ((q.includes('escal') || q.includes('presupuesto') || q.includes('subir') || q.includes('optimiz')) && bestCmp) {
    const newBudget = Math.round(bestCmp.dailyBudget * 1.2);
    proposedActions.push({
      id: `act_${Date.now()}_2`,
      type: 'update_campaign_budget',
      label: `Subir presupuesto de "${bestCmp.name}" a $${newBudget}/día`,
      params: {
        campaignId: bestCmp.id,
        campaignName: bestCmp.name,
        dailyBudget: newBudget,
        reason: `ROAS sólido de ${bestCmp.roas}x; escalado seguro del +20%.`,
      },
    });
  }

  if ((q.includes('coment') || q.includes('respond') || q.includes('orgánic') || q.includes('organic')) && pendingComment) {
    lines.push(`- Comentario pendiente de **${pendingComment.author}**: *"${pendingComment.text}"*.`);
    proposedActions.push({
      id: `act_${Date.now()}_3`,
      type: 'reply_comment',
      label: `Responder a ${pendingComment.author}`,
      params: {
        commentId: pendingComment.id,
        author: pendingComment.author,
        replyText: `Hola ${pendingComment.author}, con gusto te ayudamos por mensaje directo con todos los detalles.`,
      },
    });
  }

  if ((q.includes('mensaj') || q.includes('dm') || q.includes('inbox') || q.includes('chat')) && unreadDm) {
    const lastMsg = unreadDm.messages[unreadDm.messages.length - 1]?.text || '';
    lines.push(`- Mensaje sin leer de **${unreadDm.participantName}** (${unreadDm.platform}): *"${lastMsg}"*.`);
    proposedActions.push({
      id: `act_${Date.now()}_4`,
      type: 'reply_dm',
      label: `Responder DM a ${unreadDm.participantName}`,
      params: {
        conversationId: unreadDm.id,
        participantName: unreadDm.participantName,
        replyText: `¡Hola ${unreadDm.participantName}! Claro que sí, con mucho gusto te confirmamos los detalles ahora mismo.`,
      },
    });
  }

  if ((q.includes('lead') || q.includes('prospect') || q.includes('crm') || q.includes('salud') || q.includes('audita')) && newLead) {
    lines.push(`- Lead nuevo sin contactar: **${newLead.name}** (${newLead.campaignName}, tel: ${newLead.phone}).`);
    proposedActions.push({
      id: `act_${Date.now()}_5`,
      type: 'update_lead_status',
      label: `Marcar a "${newLead.name}" como Contactado`,
      params: { leadId: newLead.id, leadName: newLead.name, status: 'Contactado' },
    });
  }

  if ((q.includes('fatiga') || q.includes('anuncio') || q.includes('creativ') || q.includes('salud') || q.includes('audita')) && (fatiguedAd || rejectedAd || alertHealth)) {
    if (rejectedAd) {
      lines.push(`- Anuncio rechazado: **${rejectedAd.name}** — *${rejectedAd.rejectedReason}*`);
    }
    if (fatiguedAd) {
      lines.push(`- Fatiga creativa detectada en **${fatiguedAd.name}** (frecuencia ${fatiguedAd.frequency}x, CTR ${fatiguedAd.ctr}%).`);
    }
    if (alertHealth) {
      lines.push(`- Alerta de Píxel en **${alertHealth.accountName}** (${alertHealth.events24h} eventos en 24h).`);
    }
    if (topWinnerAd) {
      proposedActions.push({
        id: `act_${Date.now()}_6`,
        type: 'duplicate_ad',
        label: `Duplicar anuncio ganador "${topWinnerAd.name}"`,
        params: { adId: topWinnerAd.id, adName: topWinnerAd.name },
      });
    }
  }

  if (q.includes('regla') || q.includes('automatiz')) {
    proposedActions.push({
      id: `act_${Date.now()}_7`,
      type: 'create_rule',
      label: 'Crear regla: Pausar si CPA > $35',
      params: {
        name: 'Protección CPA > $35',
        metric: 'cpa',
        operator: '>',
        threshold: 35,
        action: 'PAUSE',
      },
    });
  }

  if (q.includes('plan') || q.includes('semana') || q.includes('estrateg') || q.includes('calendario')) {
    const pages = metaContext.pages || [];
    const primaryPage = pages[0];
    lines.push('**Plan semanal sugerido (Ads + Contenido + Leads):**');
    if (bestCmp) {
      lines.push(`- **Ads:** Mantener/escalar **${bestCmp.name}** (ROAS ${bestCmp.roas}x) y revisar creatividades con frecuencia > 3.2x.`);
    }
    if (primaryPage) {
      lines.push(`- **Contenido (${primaryPage.name}):** 3 piezas esta semana (Lunes: Educativo/Objeciones, Miércoles: Prueba social/Caso real, Viernes: Oferta directa).`);
      proposedActions.push({
        id: `act_${Date.now()}_plan1`,
        type: 'schedule_post',
        label: `Programar post de prueba social en ${primaryPage.name}`,
        params: {
          pageId: primaryPage.id,
          platforms: ['Facebook', 'Instagram', 'Threads'],
          message: `Resultados reales de nuestra comunidad en ${primaryPage.name}. Escríbenos si quieres conocer cómo funciona.`,
          scheduledFor: '2026-12-11T11:00',
        },
      });
    }
    if (newLead || unreadDm) {
      lines.push('- **Conversión:** Dar seguimiento prioritario a los leads nuevos y DMs sin leer detectados hoy.');
    }
  }

  if (proposedActions.length === 0) {
    lines.push(
      '\nPrueba preguntando: *"Planifica mi semana en todas las cuentas"*, *"Audita salud, fatiga creativa y leads"* o *"¿Qué campaña debo pausar o escalar?"*.'
    );
  }

  return { reply: lines.join('\n'), proposedActions };
}

export function buildProactiveBriefing(metaContext, user) {
  const adAccounts = metaContext?.adAccounts || [];
  const campaigns = metaContext?.campaigns || [];
  const pages = metaContext?.pages || [];
  const unreadDms = (metaContext?.conversations || []).filter((c) => c.unread);
  const newLeads = (metaContext?.leads || []).filter((l) => l.status === 'Nuevo');
  const rejectedAds = (metaContext?.ads || []).filter((a) => a.status === 'DISAPPROVED');
  const fatiguedAds = (metaContext?.ads || []).filter((a) => a.frequency >= 3.2 && a.ctr < 2.2);
  const pendingComments = (metaContext?.posts || []).flatMap((p) => p.comments || []).filter((c) => !c.replied);

  const totalSpend = adAccounts.reduce((s, a) => s + a.spend, 0);
  const totalRev = adAccounts.reduce((s, a) => s + a.revenue, 0);
  const avgRoas = totalSpend > 0 ? (totalRev / totalSpend).toFixed(2) : '0.00';

  const lines = [
    `Hola **${user?.name || 'usuario'}**, ya estoy conectado a toda tu operación en Meta:`,
    `- **Alcance conectado:** ${adAccounts.length} cuentas publicitarias · ${campaigns.length} campañas · ${pages.length} marcas/páginas (FB, IG, Threads, WA).`,
    `- **Rendimiento global:** Gasto **$${totalSpend.toFixed(2)}** · Ingresos **$${totalRev.toFixed(2)}** · ROAS **${avgRoas}x**.`,
  ];

  const alerts = [];
  if (rejectedAds.length > 0) alerts.push(`${rejectedAds.length} anuncio rechazado`);
  if (fatiguedAds.length > 0) alerts.push(`${fatiguedAds.length} con fatiga creativa`);
  if (unreadDms.length > 0) alerts.push(`${unreadDms.length} DMs sin leer`);
  if (pendingComments.length > 0) alerts.push(`${pendingComments.length} comentarios pendientes`);
  if (newLeads.length > 0) alerts.push(`${newLeads.length} leads nuevos`);

  if (alerts.length > 0) {
    lines.push(`- **Prioridades detectadas hoy:** ${alerts.join(' · ')}.`);
  }

  lines.push('\nPuedo sugerir optimizaciones, planificar tu semana o ejecutar acciones en cualquiera de tus cuentas. ¿Por dónde empezamos?');

  const proposedActions = [];
  const worstCmp = [...campaigns].filter((c) => c.status === 'ACTIVE').sort((a, b) => a.roas - b.roas)[0];
  if (worstCmp && worstCmp.roas < 2.2) {
    proposedActions.push({
      id: `brief_pause_${Date.now()}`,
      type: 'toggle_campaign_status',
      label: `Pausar campaña baja "${worstCmp.name}" (${worstCmp.roas}x)`,
      params: {
        campaignId: worstCmp.id,
        campaignName: worstCmp.name,
        nextStatus: 'PAUSED',
        reason: `ROAS actual de ${worstCmp.roas}x por debajo del objetivo.`,
      },
    });
  }
  if (unreadDms[0]) {
    proposedActions.push({
      id: `brief_dm_${Date.now()}`,
      type: 'reply_dm',
      label: `Responder DM a ${unreadDms[0].participantName}`,
      params: {
        conversationId: unreadDms[0].id,
        participantName: unreadDms[0].participantName,
        replyText: `Hola ${unreadDms[0].participantName}, con gusto te atendemos. Aquí tienes la información solicitada.`,
      },
    });
  }

  return { reply: lines.join('\n'), proposedActions };
}

export async function clientAskGemini({ message, history = [], session }) {
  const metaContext = await clientGetOverview(session);
  const { geminiApiKey, backendUrl } = getClientConfig();

  if (backendUrl) {
    const res = await fetch(`${backendUrl.replace(/\/$/, '')}/api/gemini/chat`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history, metaContext, userName: session.user.name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error en el servidor de IA');
    return data;
  }

  if (!geminiApiKey) {
    return buildLocalFallback(message, metaContext);
  }

  const systemInstruction = `Eres el asistente estratégico de PulSay, un estratega senior de Meta Ads y Redes Sociales conectado al dashboard de ${session.user.name}.
Responde siempre en español, de forma clara, directa y accionable.
Tienes acceso a los datos en tiempo real de todas las cuentas del usuario.
Si el usuario pide tomar una acción o detectas una optimización clara, usa las funciones (tools) declaradas para proponerla.

DATOS ACTUALES DE META DEL USUARIO:
${JSON.stringify(metaContext)}`;

  const tools = [
    {
      functionDeclarations: [
        {
          name: 'toggle_campaign_status',
          description: 'Pausa o activa una campaña publicitaria de Meta Ads.',
          parameters: {
            type: 'OBJECT',
            properties: {
              campaignId: { type: 'STRING' },
              campaignName: { type: 'STRING' },
              nextStatus: { type: 'STRING', description: 'ACTIVE o PAUSED' },
              reason: { type: 'STRING' },
            },
            required: ['campaignId', 'campaignName', 'nextStatus', 'reason'],
          },
        },
        {
          name: 'update_campaign_budget',
          description: 'Actualiza el presupuesto diario en USD de una campaña.',
          parameters: {
            type: 'OBJECT',
            properties: {
              campaignId: { type: 'STRING' },
              campaignName: { type: 'STRING' },
              dailyBudget: { type: 'NUMBER' },
              reason: { type: 'STRING' },
            },
            required: ['campaignId', 'campaignName', 'dailyBudget', 'reason'],
          },
        },
        {
          name: 'publish_post',
          description: 'Publica un nuevo post orgánico en Facebook / Instagram.',
          parameters: {
            type: 'OBJECT',
            properties: {
              pageId: { type: 'STRING' },
              pageName: { type: 'STRING' },
              message: { type: 'STRING' },
            },
            required: ['pageId', 'pageName', 'message'],
          },
        },
        {
          name: 'reply_comment',
          description: 'Responde a un comentario pendiente.',
          parameters: {
            type: 'OBJECT',
            properties: {
              commentId: { type: 'STRING' },
              author: { type: 'STRING' },
              replyText: { type: 'STRING' },
            },
            required: ['commentId', 'author', 'replyText'],
          },
        },
        {
          name: 'reply_dm',
          description: 'Responde a un mensaje privado (Messenger o Instagram DM) en una conversación.',
          parameters: {
            type: 'OBJECT',
            properties: {
              conversationId: { type: 'STRING' },
              participantName: { type: 'STRING' },
              replyText: { type: 'STRING' },
            },
            required: ['conversationId', 'participantName', 'replyText'],
          },
        },
        {
          name: 'duplicate_ad',
          description: 'Duplica un anuncio ganador para escalar o reemplazar creatividades con fatiga.',
          parameters: {
            type: 'OBJECT',
            properties: {
              adId: { type: 'STRING' },
              adName: { type: 'STRING' },
            },
            required: ['adId', 'adName'],
          },
        },
        {
          name: 'update_lead_status',
          description: 'Actualiza el estado de un prospecto en el CRM de Meta Lead Ads (Nuevo, Contactado, Cerrado).',
          parameters: {
            type: 'OBJECT',
            properties: {
              leadId: { type: 'STRING' },
              leadName: { type: 'STRING' },
              status: { type: 'STRING' },
            },
            required: ['leadId', 'leadName', 'status'],
          },
        },
        {
          name: 'create_rule',
          description: 'Crea una regla automatizada para Meta Ads (PAUSE o SCALE_20).',
          parameters: {
            type: 'OBJECT',
            properties: {
              name: { type: 'STRING' },
              metric: { type: 'STRING', description: 'roas, cpa o ctr' },
              operator: { type: 'STRING', description: '> o <' },
              threshold: { type: 'NUMBER' },
              action: { type: 'STRING', description: 'PAUSE o SCALE_20' },
            },
            required: ['name', 'metric', 'operator', 'threshold', 'action'],
          },
        },
        {
          name: 'schedule_post',
          description: 'Programa una publicación futura en el calendario editorial de Meta.',
          parameters: {
            type: 'OBJECT',
            properties: {
              pageId: { type: 'STRING' },
              platforms: { type: 'ARRAY', items: { type: 'STRING' } },
              message: { type: 'STRING' },
              scheduledFor: { type: 'STRING', description: 'YYYY-MM-DDTHH:mm' },
            },
            required: ['pageId', 'message', 'scheduledFor'],
          },
        },
      ],
    },
  ];

  const contents = [
    ...history.slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        tools,
        generationConfig: { temperature: 0.3 },
      }),
    }
  );

  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data?.error?.message || 'Error al llamar a Gemini API');
  }

  const parts = data.candidates?.[0]?.content?.parts || [];
  const textParts = parts.filter((p) => p.text).map((p) => p.text);
  const fnParts = parts.filter((p) => p.functionCall).map((p) => p.functionCall);

  const proposedActions = fnParts.map((fc, idx) => {
    let label = fc.name;
    if (fc.name === 'toggle_campaign_status') {
      label = `${fc.args.nextStatus === 'PAUSED' ? 'Pausar' : 'Activar'} "${fc.args.campaignName}"`;
    } else if (fc.name === 'update_campaign_budget') {
      label = `Cambiar presupuesto de "${fc.args.campaignName}" a $${fc.args.dailyBudget}/día`;
    } else if (fc.name === 'publish_post') {
      label = `Publicar en "${fc.args.pageName}"`;
    } else if (fc.name === 'reply_comment') {
      label = `Responder a ${fc.args.author}`;
    } else if (fc.name === 'reply_dm') {
      label = `Responder DM a ${fc.args.participantName}`;
    } else if (fc.name === 'duplicate_ad') {
      label = `Duplicar anuncio "${fc.args.adName}"`;
    } else if (fc.name === 'update_lead_status') {
      label = `Marcar lead "${fc.args.leadName}" como ${fc.args.status}`;
    } else if (fc.name === 'create_rule') {
      label = `Crear regla "${fc.args.name}"`;
    } else if (fc.name === 'schedule_post') {
      label = `Programar publicación (${fc.args.scheduledFor})`;
    }
    return {
      id: `act_${Date.now()}_${idx}`,
      type: fc.name,
      label,
      params: fc.args,
    };
  });

  return {
    reply:
      textParts.join('\n') ||
      'He preparado las siguientes acciones recomendadas. Confirma las que quieras ejecutar:',
    proposedActions,
  };
}

// ============================================================================
// Estudio Creativo IA: Generación de contenido basada en métricas reales
// ============================================================================
function buildLocalContentProposals({ page, objective, format, tone, topic, metaContext }) {
  const bestCmp = [...(metaContext.campaigns || [])].sort((a, b) => b.roas - a.roas)[0];
  const topPost = [...(metaContext.posts || [])].sort((a, b) => (b.likes || 0) - (a.likes || 0))[0];
  const pendingQuestion = (metaContext.posts || [])
    .flatMap((p) => p.comments || [])
    .find((c) => !c.replied)?.text;

  const subject = topic?.trim() || page?.name || 'tu producto estrella';
  const hookRef = bestCmp ? `ROAS ${bestCmp.roas}x en "${bestCmp.name}"` : 'tus mejores métricas orgánicas';

  return [
    {
      id: `idea_${Date.now()}_1`,
      angle: `Ángulo de Prueba Social & Conversión (${objective})`,
      whyItWorks: `Aprovecha el impulso de ${hookRef} con un gancho directo orientado a acción.`,
      hook: `¿Sigues dudando si ${subject} es para ti? Mira lo que logran nuestros clientes en su primera semana.`,
      copy: `¿Sigues dudando si ${subject} es para ti?\n\nEsta semana activamos beneficios especiales para nuestra comunidad de ${page?.name || 'Meta'}. Resultados comprobados, atención personalizada y envío rápido.\n\nComenta "INFO" o escríbenos por mensaje directo para recibir asesoría hoy mismo.\n\n#${(page?.name || 'marca').replace(/\s+/g, '')} #MetaAds #Resultados`,
      visualIdea: format.includes('Reel')
        ? 'Video vertical 15s: 3s gancho con texto grande + 8s demostración rápida del producto + 4s testimonio real y CTA.'
        : 'Carrusel de 3 láminas: Portada con beneficio principal, lámina 2 con prueba social/reseña, lámina 3 con oferta y CTA.',
      cta: 'Enviar mensaje / Comprar ahora',
    },
    {
      id: `idea_${Date.now()}_2`,
      angle: 'Ángulo Educativo / Respuesta a Objeciones',
      whyItWorks: pendingQuestion
        ? `Responde directamente a dudas reales detectadas en tus comentarios ("${pendingQuestion}").`
        : `Refuerza la autoridad de ${page?.name || 'tu marca'} con tono ${tone.toLowerCase()}.`,
      hook: `Lo que nadie te cuenta antes de elegir ${subject} (guía rápida en 3 puntos).`,
      copy: `Lo que nadie te cuenta antes de elegir ${subject}:\n\n1. Calidad verificada desde el primer uso.\n2. Acompañamiento real si tienes dudas antes o después de tu compra.\n3. Garantía y soporte directo por este canal.\n\n${topPost ? `Inspirado en lo que más les gustó de nuestra comunidad (${topPost.likes} reacciones).` : ''}\n\nGuarda este post para tenerlo a la mano y compártelo con alguien que lo necesite.`,
      visualIdea: 'Imagen limpia con tipografía clara (fondo oscuro o de marca) enumerando los 3 puntos clave.',
      cta: 'Guardar publicación / Comentar duda',
    },
    {
      id: `idea_${Date.now()}_3`,
      angle: 'Ángulo Oferta / Urgencia Controlada',
      whyItWorks: `Diseñado para acelerar cierres en tráfico tibio y retargeting (${format}).`,
      hook: `Últimas horas para aprovechar ${subject} con condiciones preferenciales.`,
      copy: `Últimas horas para aprovechar ${subject} con condiciones preferenciales en ${page?.name || 'nuestra tienda'}.\n\nSi ya habías visto nuestras publicaciones anteriores, este es el mejor momento para dar el paso.\n\nEscríbenos ahora o haz clic en el enlace de nuestra bio antes de que cierre la promoción.`,
      visualIdea: 'Foto de producto en primer plano con etiqueta minimalista de "Cupos limitados / Últimas horas".',
      cta: 'Aprovechar oferta hoy',
    },
  ];
}

export async function clientGenerateContentIdeas({ session, pageId, objective, format, tone, topic }) {
  const metaContext = await clientGetOverview(session);
  const page = (metaContext.pages || []).find((p) => p.id === pageId) || metaContext.pages?.[0];
  const { geminiApiKey } = getClientConfig();

  if (!geminiApiKey) {
    return {
      proposals: buildLocalContentProposals({ page, objective, format, tone, topic, metaContext }),
      usedFallback: true,
    };
  }

  const prompt = `Eres un director creativo y estratega de Meta Ads + Redes Sociales.
Analiza las métricas reales de la cuenta y genera exactamente 3 propuestas de contenido altamente efectivas para:
- Página/Marca: ${page?.name || 'Cuenta Meta'} (${page?.igHandle || ''})
- Objetivo: ${objective}
- Formato: ${format}
- Tono: ${tone}
- Tema o producto específico: ${topic?.trim() || 'Elige el mejor tema según las campañas y posts con mejor rendimiento'}

DATOS REALES DE META (campañas, ROAS, posts, comentarios y mensajes):
${JSON.stringify({
    campaigns: metaContext.campaigns,
    topPosts: metaContext.posts,
    recentConversations: metaContext.conversations,
  })}

Responde ÚNICAMENTE con un JSON válido con esta estructura exacta (sin markdown ni texto extra):
{
  "proposals": [
    {
      "id": "p1",
      "angle": "Nombre del ángulo estratégico",
      "whyItWorks": "Por qué funcionará basándote en las métricas reales de esta cuenta",
      "hook": "Primera frase gancho para detener el scroll",
      "copy": "Texto completo listo para publicar con emojis, estructura legible y hashtags",
      "visualIdea": "Descripción concreta de la imagen, carrusel o guion de Reel",
      "cta": "Llamado a la acción recomendado"
    }
  ]
}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    }
  );

  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data?.error?.message || 'Error al generar contenido con Gemini');
  }

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  let parsed = {};
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Gemini devolvió un formato inesperado. Intenta generar de nuevo.');
  }
  return {
    proposals: (parsed.proposals || []).map((p, idx) => ({
      ...p,
      id: p.id || `idea_${Date.now()}_${idx}`,
    })),
    usedFallback: false,
  };
}

// ============================================================================
// Centro de Mandos Completo: Calendario, Reglas, Leads, AdSets, Audiencias, Triggers
// ============================================================================
function ensureDemoDefaults(session) {
  const state = getDemoState(session.user.id);
  const defaults = buildInitialDemoData(session.user.id);
  state.adSets = state.adSets || defaults.adSets;
  state.ads = state.ads || defaults.ads;
  state.audiences = state.audiences || defaults.audiences;
  state.scheduledPosts = state.scheduledPosts || defaults.scheduledPosts;
  state.rules = state.rules || defaults.rules;
  state.leads = state.leads || defaults.leads;
  state.commentTriggers = state.commentTriggers || defaults.commentTriggers;
  state.quickReplies = state.quickReplies || defaults.quickReplies;
  state.accountHealth = state.accountHealth || defaults.accountHealth;
  return state;
}

export async function clientSchedulePost({ session, id, pageId, platforms, message, imageUrl = '', scheduledFor }) {
  if (!message?.trim()) throw new Error('El texto no puede estar vacío');
  if (!scheduledFor) throw new Error('Selecciona fecha y hora de programación');

  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    const page = state.pages.find((p) => p.id === pageId) || state.pages[0];
    state.scheduledPosts.unshift({
      id: `sch_${Date.now()}`,
      pageId: page.id,
      pageName: page.name,
      platforms: platforms.length ? platforms : ['Facebook'],
      message: message.trim(),
      scheduledFor,
      status: 'PROGRAMADO',
    });
    saveDemoState(session.user.id, state);
    return { ok: true };
  }

  const plats = platforms?.length ? platforms : ['Facebook'];
  let pg = null;
  if (session.accessToken) {
    const pagesRes = await metaFetch('/me/accounts?fields=id,name,access_token', session.accessToken);
    pg = (pagesRes.data || []).find((p) => p.id === pageId);
  }

  if (plats.includes('Facebook')) {
    const token = requireMetaToken(session);
    if (!pageId) throw new Error('Selecciona una página de Facebook para programar.');
    const unixTs = Math.floor(new Date(scheduledFor).getTime() / 1000);
    await metaFetch(`/${pageId}/feed`, pg?.access_token || token, {
      method: 'POST',
      body: { message: message.trim(), published: false, scheduled_publish_time: unixTs },
    });
  }

  const extraPlats = plats.filter((p) => p !== 'Facebook');
  if (extraPlats.length > 0) {
    const store = readMetaUserStore(session.user?.id);
    const localScheduled = [
      {
        id: id || `local_sch_${Date.now()}`,
        pageId,
        pageName: pg?.name || 'Cuenta Meta',
        platforms: extraPlats,
        message: message.trim(),
        imageUrl: imageUrl || '',
        scheduledFor,
        status: 'PROGRAMADO (COLA LOCAL)',
      },
      ...(store.localScheduled || []),
    ];
    writeMetaUserStore(session.user?.id, { localScheduled });
  }
  return { ok: true };
}

export async function clientDeleteScheduledPost(session, id) {
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    state.scheduledPosts = state.scheduledPosts.filter((s) => s.id !== id);
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  if (String(id).startsWith('local_sch_')) {
    const store = readMetaUserStore(session.user?.id);
    writeMetaUserStore(session.user?.id, {
      localScheduled: (store.localScheduled || []).filter((s) => s.id !== id),
    });
    return { ok: true };
  }
  const token = requireMetaToken(session);
  await metaFetch(`/${id}`, token, { method: 'DELETE' });
  return { ok: true };
}

export async function clientToggleAdSet(session, adSetId, status) {
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    const adSet = state.adSets.find((a) => a.id === adSetId);
    if (!adSet) throw new Error('Conjunto no encontrado');
    adSet.status = status;
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const token = requireMetaToken(session);
  await metaFetch(`/${adSetId}`, token, { method: 'POST', body: { status } });
  return { ok: true };
}

export async function clientDuplicateAd(session, adId) {
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    const orig = state.ads.find((a) => a.id === adId);
    if (!orig) throw new Error('Anuncio no encontrado');
    state.ads.unshift({
      ...orig,
      id: `ad_${Date.now()}`,
      name: `${orig.name} (Copia)`,
      status: 'ACTIVE',
      frequency: 1.0,
      spend: 0,
      conversions: 0,
      rejectedReason: '',
    });
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const token = requireMetaToken(session);
  await metaFetch(`/${adId}/copies`, token, { method: 'POST', body: { status_option: 'ACTIVE' } });
  return { ok: true };
}

export async function clientCreateCampaignWizard({
  session,
  accountId,
  campaignName,
  objective = 'OUTCOME_SALES',
  dailyBudget = 25,
  adSetName,
  country = 'US',
  ageMin = 18,
  ageMax = 55,
  adName,
  headline,
  primaryText,
  imageUrl,
  linkUrl,
  pageId,
}) {
  if (!campaignName?.trim()) throw new Error('Ingresa un nombre para la campaña');
  if (!accountId) throw new Error('Selecciona una cuenta publicitaria');

  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    const cmpId = `cmp_${Date.now()}`;
    const asId = `as_${Date.now()}`;
    const adId = `ad_${Date.now()}`;
    state.campaigns.unshift({
      id: cmpId,
      accountId,
      name: campaignName.trim(),
      objective,
      status: 'PAUSED',
      dailyBudget: Number(dailyBudget || 25),
      spend: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      revenue: 0,
      roas: 0,
      ctr: 0,
    });
    state.adSets.unshift({
      id: asId,
      campaignId: cmpId,
      name: (adSetName || `${campaignName} - Conjunto 1`).trim(),
      status: 'PAUSED',
      dailyBudget: Number(dailyBudget || 25),
      frequency: 1.0,
      ctr: 0,
      roas: 0,
    });
    state.ads.unshift({
      id: adId,
      adSetId: asId,
      name: (adName || `${campaignName} - Anuncio 1`).trim(),
      status: 'PAUSED',
      frequency: 1.0,
      ctr: 0,
      spend: 0,
      conversions: 0,
      rejectedReason: '',
    });
    saveDemoState(session.user.id, state);
    return { ok: true, campaignId: cmpId };
  }

  requireMetaToken(session);
  const cmp = await metaFetch(`/${accountId}/campaigns`, session.accessToken, {
    method: 'POST',
    body: {
      name: campaignName.trim(),
      objective,
      status: 'PAUSED',
      special_ad_categories: [],
    },
  });

  const adSet = await metaFetch(`/${accountId}/adsets`, session.accessToken, {
    method: 'POST',
    body: {
      name: (adSetName || `${campaignName} - Conjunto`).trim(),
      campaign_id: cmp.id,
      daily_budget: Math.round(Number(dailyBudget || 25) * 100),
      billing_event: 'IMPRESSIONS',
      optimization_goal: objective === 'OUTCOME_TRAFFIC' ? 'LINK_CLICKS' : 'REACH',
      targeting: {
        geo_locations: { countries: [country || 'US'] },
        age_min: Number(ageMin || 18),
        age_max: Number(ageMax || 55),
      },
      status: 'PAUSED',
    },
  });

  if (pageId && linkUrl?.trim()) {
    const creative = await metaFetch(`/${accountId}/adcreatives`, session.accessToken, {
      method: 'POST',
      body: {
        name: `${campaignName} Creative`,
        object_story_spec: {
          page_id: pageId,
          link_data: {
            link: linkUrl.trim(),
            message: primaryText?.trim() || campaignName.trim(),
            name: headline?.trim() || campaignName.trim(),
            ...(imageUrl?.trim() ? { picture: imageUrl.trim() } : {}),
          },
        },
      },
    });
    await metaFetch(`/${accountId}/ads`, session.accessToken, {
      method: 'POST',
      body: {
        name: (adName || `${campaignName} - Anuncio`).trim(),
        adset_id: adSet.id,
        creative: { creative_id: creative.id },
        status: 'PAUSED',
      },
    });
  }
  return { ok: true, campaignId: cmp.id };
}

export async function clientCreateAudience({ session, accountId, name, subtype, originAudienceId, country = 'US', ratio = 0.02 }) {
  if (!name?.trim()) throw new Error('Ingresa un nombre para la audiencia');
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    state.audiences.unshift({
      id: `aud_${Date.now()}`,
      accountId: accountId || state.adAccounts[0]?.id,
      name: name.trim(),
      subtype: subtype || 'CUSTOM',
      size: subtype === 'LOOKALIKE' ? 350000 : 14200,
    });
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const token = requireMetaToken(session);
  if (subtype === 'LOOKALIKE') {
    if (!originAudienceId) throw new Error('Selecciona una audiencia origen para crear una Lookalike.');
    await metaFetch(`/${accountId}/customaudiences`, token, {
      method: 'POST',
      body: {
        name: name.trim(),
        subtype: 'LOOKALIKE',
        origin_audience_id: originAudienceId,
        lookalike_spec: { country: country || 'US', ratio: Number(ratio || 0.02), type: 'similarity' },
      },
    });
    return { ok: true };
  }
  await metaFetch(`/${accountId}/customaudiences`, token, {
    method: 'POST',
    body: { name: name.trim(), subtype: subtype || 'CUSTOM', customer_file_source: 'USER_PROVIDED_ONLY' },
  });
  return { ok: true };
}

export async function clientCreateRule({ session, id, accountId, name, metric, operator, threshold, action }) {
  if (!name?.trim()) throw new Error('Ingresa un nombre para la regla');
  const rule = {
    id: id || `rule_${Date.now()}`,
    name: name.trim(),
    metric,
    operator,
    threshold: Number(threshold),
    action,
    active: true,
    lastTriggered: 'Pendiente',
  };
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    state.rules.unshift(rule);
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const store = readMetaUserStore(session.user?.id);
  writeMetaUserStore(session.user?.id, { rules: [rule, ...(store.rules || [])] });
  if (accountId) {
    try {
      await metaFetch(`/${accountId}/adrules_library`, session.accessToken, {
        method: 'POST',
        body: {
          name: rule.name,
          evaluation_spec: {
            evaluation_type: 'SCHEDULE',
            filters: [{ field: 'entity_type', value: 'CAMPAIGN', operator: 'EQUAL' }],
          },
          execution_spec: { execution_type: action === 'PAUSE' ? 'PAUSE' : 'NOTIFICATION' },
        },
      });
    } catch {
      // Si el token no tiene ads_management avanzado, la regla opera en vivo desde PulSay
    }
  }
  return { ok: true };
}

export async function clientToggleRule(session, ruleId) {
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    const r = state.rules.find((item) => item.id === ruleId);
    if (!r) throw new Error('Regla no encontrada');
    r.active = !r.active;
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const store = readMetaUserStore(session.user?.id);
  const rules = (store.rules || []).map((r) => (r.id === ruleId ? { ...r, active: !r.active } : r));
  writeMetaUserStore(session.user?.id, { rules });
  return { ok: true };
}

export async function clientEvaluateRules(session, liveCampaigns = []) {
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    let executed = 0;
    for (const rule of state.rules.filter((r) => r.active)) {
      for (const cmp of state.campaigns) {
        const val = Number(cmp[rule.metric] || 0);
        const hit = rule.operator === '>' ? val > rule.threshold : val < rule.threshold;
        if (hit) {
          if (rule.action === 'PAUSE' && cmp.status === 'ACTIVE') {
            cmp.status = 'PAUSED';
            rule.lastTriggered = 'Ahora mismo';
            executed++;
          } else if (rule.action === 'SCALE_20' && cmp.status === 'ACTIVE') {
            cmp.dailyBudget = Math.round(cmp.dailyBudget * 1.2);
            rule.lastTriggered = 'Ahora mismo';
            executed++;
          }
        }
      }
    }
    saveDemoState(session.user.id, state);
    return { executed };
  }

  const store = readMetaUserStore(session.user?.id);
  let executed = 0;
  const updatedRules = [...(store.rules || [])];
  for (const rule of updatedRules.filter((r) => r.active)) {
    for (const cmp of liveCampaigns) {
      const val = Number(cmp[rule.metric] || 0);
      const hit = rule.operator === '>' ? val > rule.threshold : val < rule.threshold;
      if (hit && cmp.status === 'ACTIVE') {
        if (rule.action === 'PAUSE') {
          await clientToggleCampaign(session, cmp.id, 'PAUSED');
          rule.lastTriggered = 'Ejecutada en Meta';
          executed++;
        } else if (rule.action === 'SCALE_20' && cmp.dailyBudget > 0) {
          await clientUpdateBudget(session, cmp.id, Math.round(cmp.dailyBudget * 1.2));
          rule.lastTriggered = 'Escalada +20% en Meta';
          executed++;
        }
      }
    }
  }
  writeMetaUserStore(session.user?.id, { rules: updatedRules });
  return { executed };
}

export async function clientUpdateLeadStatus(session, leadId, status) {
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    const lead = state.leads.find((l) => l.id === leadId);
    if (!lead) throw new Error('Lead no encontrado');
    lead.status = status;
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const store = readMetaUserStore(session.user?.id);
  const prev = store.leadOverrides?.[leadId] || {};
  writeMetaUserStore(session.user?.id, {
    leadOverrides: { ...(store.leadOverrides || {}), [leadId]: { ...prev, status } },
  });
  return { ok: true };
}

export async function clientUpdateLeadNote(session, leadId, note) {
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    const lead = state.leads.find((l) => l.id === leadId);
    if (!lead) throw new Error('Lead no encontrado');
    lead.note = note;
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const store = readMetaUserStore(session.user?.id);
  const prev = store.leadOverrides?.[leadId] || {};
  writeMetaUserStore(session.user?.id, {
    leadOverrides: { ...(store.leadOverrides || {}), [leadId]: { ...prev, note } },
  });
  return { ok: true };
}

export async function clientCreateTrigger({ session, id, keyword, replyPublic, replyDm }) {
  if (!keyword?.trim()) throw new Error('Ingresa una palabra clave');
  const trg = {
    id: id || `trg_${Date.now()}`,
    keyword: keyword.trim().toUpperCase(),
    replyPublic: replyPublic?.trim() || 'Te enviamos la información por mensaje directo.',
    replyDm: replyDm?.trim() || 'Hola, aquí tienes los detalles solicitados.',
  };
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    state.commentTriggers.unshift(trg);
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const store = readMetaUserStore(session.user?.id);
  writeMetaUserStore(session.user?.id, { triggers: [trg, ...(store.triggers || [])] });
  return { ok: true };
}

export async function clientDeleteTrigger(session, id) {
  if (session.mode === 'demo') {
    const state = ensureDemoDefaults(session);
    state.commentTriggers = state.commentTriggers.filter((t) => t.id !== id);
    saveDemoState(session.user.id, state);
    return { ok: true };
  }
  const store = readMetaUserStore(session.user?.id);
  writeMetaUserStore(session.user?.id, {
    triggers: (store.triggers || []).filter((t) => t.id !== id),
  });
  return { ok: true };
}

export async function clientRunCommentTriggers(session, posts = [], triggers = []) {
  let replied = 0;
  for (const post of posts) {
    for (const c of post.comments || []) {
      if (c.replied) continue;
      const textUpper = (c.text || '').toUpperCase();
      const match = triggers.find((t) => textUpper.includes((t.keyword || '').toUpperCase()));
      if (match) {
        await clientReplyComment(session, c.id, match.replyPublic);
        replied++;
      }
    }
  }
  return { replied };
}

export async function clientAssignBusinessAsset({ session, assetId, userId, tasks = ['MANAGE'] }) {
  if (!assetId || !userId) throw new Error('Selecciona el activo y el usuario');
  if (session.mode === 'demo') return { ok: true };
  const token = requireMetaToken(session);
  await metaFetch(`/${assetId}/assigned_users`, token, {
    method: 'POST',
    body: { user: userId, tasks },
  });
  return { ok: true };
}
