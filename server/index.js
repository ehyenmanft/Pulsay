import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import {
  createSession,
  deleteSession,
  getDemoState,
  getSession,
  signSessionId,
  verifySignedSessionId,
} from './store.js';
import {
  fetchMetaOverview,
  publishPagePost,
  replyToComment,
  toggleCampaignStatus,
  updateCampaignBudget,
} from './metaClient.js';
import { askGeminiCopilot } from './geminiClient.js';

const app = express();
const PORT = process.env.PORT || 3001;
const CLIENT_URL = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v22.0';
const COOKIE_NAME = 'meta_dash_sid';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const WEBHOOK_EVENTS_FILE = path.join(DATA_DIR, 'webhook-events.json');
const SCHEDULED_QUEUE_FILE = path.join(DATA_DIR, 'scheduled-queue.json');

const oauthStates = new Map();
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

function pruneOAuthStates() {
  const now = Date.now();
  for (const [k, ts] of oauthStates.entries()) {
    if (now - ts > OAUTH_STATE_TTL_MS) oauthStates.delete(k);
  }
}

function readJsonFile(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '15mb' }));
app.use(cookieParser());
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

function getAuthSession(req) {
  const raw = req.cookies?.[COOKIE_NAME];
  const sid = verifySignedSessionId(raw);
  if (!sid) return null;
  return getSession(sid);
}

function requireAuth(req, res, next) {
  const session = getAuthSession(req);
  if (!session) {
    return res.status(401).json({ error: 'No autenticado. Inicia sesión primero.' });
  }
  req.session = session;
  next();
}

function setSessionCookie(res, sid) {
  res.cookie(COOKIE_NAME, signSessionId(sid), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 días
  });
}

// ============================================================================
// Estado de configuración (sin exponer secretos)
// ============================================================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'pulsay-backend', timestamp: new Date().toISOString() });
});

app.get('/api/auth/config-status', (_req, res) => {
  res.json({
    metaConfigured: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.get('/api/auth/me', (req, res) => {
  const session = getAuthSession(req);
  if (!session) return res.json({ authenticated: false, user: null });
  res.json({ authenticated: true, user: session.user });
});

// ============================================================================
// Inicio de sesión Demo Multi-Usuario
// ============================================================================
app.post('/api/auth/demo', (req, res) => {
  const { demoUserId = 'demo-admin' } = req.body || {};
  const state = getDemoState(demoUserId);
  const sid = createSession({
    mode: 'demo',
    user: state.user,
  });
  setSessionCookie(res, sid);
  res.json({ ok: true, user: state.user });
});

// ============================================================================
// Inicio de sesión real con Meta OAuth 2.0 (Multi-Usuario)
// ============================================================================
app.get('/api/auth/meta', (req, res) => {
  const appId = process.env.META_APP_ID;
  const redirectUri = process.env.META_REDIRECT_URI || `http://localhost:${PORT}/api/auth/meta/callback`;

  if (!appId || !process.env.META_APP_SECRET) {
    return res.status(400).json({
      error: 'Faltan META_APP_ID y META_APP_SECRET en el archivo .env.',
    });
  }

  pruneOAuthStates();
  const state = crypto.randomBytes(16).toString('hex');
  oauthStates.set(state, Date.now());

  const scopes = [
    'public_profile',
    'email',
    'ads_read',
    'ads_management',
    'business_management',
    'pages_show_list',
    'pages_read_engagement',
    'pages_manage_posts',
    'instagram_basic',
    'instagram_manage_insights',
  ].join(',');

  const authUrl = new URL(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`);
  authUrl.searchParams.set('client_id', appId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('scope', scopes);
  authUrl.searchParams.set('response_type', 'code');

  res.redirect(authUrl.toString());
});

app.get('/api/auth/meta/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query;

  if (error) {
    return res.redirect(`${CLIENT_URL}/?auth_error=${encodeURIComponent(error_description || error)}`);
  }

  if (!state || !oauthStates.has(state)) {
    return res.redirect(`${CLIENT_URL}/?auth_error=${encodeURIComponent('Estado OAuth inválido o expirado')}`);
  }
  const createdAt = oauthStates.get(state);
  oauthStates.delete(state);
  if (Date.now() - createdAt > OAUTH_STATE_TTL_MS) {
    return res.redirect(`${CLIENT_URL}/?auth_error=${encodeURIComponent('Estado OAuth expirado')}`);
  }

  try {
    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;
    const redirectUri = process.env.META_REDIRECT_URI || `http://localhost:${PORT}/api/auth/meta/callback`;

    // 1. Intercambiar code por Access Token
    const tokenUrl = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`);
    tokenUrl.searchParams.set('client_id', appId);
    tokenUrl.searchParams.set('client_secret', appSecret);
    tokenUrl.searchParams.set('redirect_uri', redirectUri);
    tokenUrl.searchParams.set('code', code);

    const tokenRes = await fetch(tokenUrl);
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || tokenData.error) {
      throw new Error(tokenData?.error?.message || 'Error al obtener token de Meta');
    }

    let accessToken = tokenData.access_token;

    // 2. Intentar extender a Long-Lived Token (60 días)
    try {
      const longUrl = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`);
      longUrl.searchParams.set('grant_type', 'fb_exchange_token');
      longUrl.searchParams.set('client_id', appId);
      longUrl.searchParams.set('client_secret', appSecret);
      longUrl.searchParams.set('fb_exchange_token', accessToken);
      const longRes = await fetch(longUrl);
      const longData = await longRes.json();
      if (longData.access_token) accessToken = longData.access_token;
    } catch {
      // Usar token estándar si falla la extensión
    }

    // 3. Obtener perfil del usuario de Meta
    const meRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/me?fields=id,name,email,picture.type(large)&access_token=${encodeURIComponent(accessToken)}`
    );
    const me = await meRes.json();
    if (!meRes.ok || me.error) {
      throw new Error(me?.error?.message || 'Error al leer perfil de Meta');
    }

    const user = {
      id: me.id,
      name: me.name,
      email: me.email || '',
      avatar: me.picture?.data?.url || '',
      mode: 'meta',
      role: 'Cuenta Meta Conectada',
    };

    const sid = createSession({
      mode: 'meta',
      accessToken,
      user,
    });

    setSessionCookie(res, sid);
    res.redirect(CLIENT_URL);
  } catch (err) {
    res.redirect(`${CLIENT_URL}/?auth_error=${encodeURIComponent(err.message)}`);
  }
});

app.post('/api/auth/logout', (req, res) => {
  const raw = req.cookies?.[COOKIE_NAME];
  const sid = verifySignedSessionId(raw);
  if (sid) deleteSession(sid);
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

// ============================================================================
// Rutas de Métricas y Acciones de Meta
// ============================================================================
app.get('/api/meta/overview', requireAuth, async (req, res) => {
  try {
    const data = await fetchMetaOverview(req.session);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/meta/campaigns/:id/toggle', requireAuth, async (req, res) => {
  try {
    const { status } = req.body || {};
    const result = await toggleCampaignStatus(req.session, req.params.id, status);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/meta/campaigns/:id/budget', requireAuth, async (req, res) => {
  try {
    const { dailyBudget } = req.body || {};
    const result = await updateCampaignBudget(req.session, req.params.id, dailyBudget);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/meta/posts', requireAuth, async (req, res) => {
  try {
    const { pageId, message } = req.body || {};
    const result = await publishPagePost(req.session, pageId, message);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/meta/comments/:id/reply', requireAuth, async (req, res) => {
  try {
    const { replyText } = req.body || {};
    const result = await replyToComment(req.session, req.params.id, replyText);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ============================================================================
// Subida directa de multimedia (Drag & Drop)
// ============================================================================
app.post('/api/media/upload', (req, res) => {
  try {
    const { filename = 'media.png', mimeType = '', dataBase64 = '' } = req.body || {};
    if (!dataBase64) return res.status(400).json({ error: 'Archivo vacío' });

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime'];
    if (!allowed.includes(mimeType)) {
      return res.status(400).json({ error: 'Formato no soportado. Usa JPG, PNG, WEBP, GIF o MP4.' });
    }

    const cleanBase64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    const ext = path.extname(filename) || (mimeType.startsWith('video/') ? '.mp4' : '.png');
    const safeName = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, safeName), buffer);

    const hostUrl = `${req.protocol}://${req.get('host')}`;
    res.json({ ok: true, url: `${hostUrl}/uploads/${safeName}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// Webhooks de Meta & WhatsApp Cloud API + Cola de Publicación en Segundo Plano
// ============================================================================
app.get('/api/webhooks/meta', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN || 'pulsay_verify_token';

  if (mode === 'subscribe' && token === verifyToken) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

app.post('/api/webhooks/meta', (req, res) => {
  const events = readJsonFile(WEBHOOK_EVENTS_FILE, []);
  events.unshift({
    id: `wh_${Date.now()}`,
    receivedAt: new Date().toISOString(),
    object: req.body?.object || 'unknown',
    entry: req.body?.entry || [],
  });
  writeJsonFile(WEBHOOK_EVENTS_FILE, events.slice(0, 200));
  res.sendStatus(200);
});

app.get('/api/webhooks/events', requireAuth, (_req, res) => {
  res.json({ events: readJsonFile(WEBHOOK_EVENTS_FILE, []) });
});

app.get('/api/schedule/queue', requireAuth, (_req, res) => {
  res.json({ queue: readJsonFile(SCHEDULED_QUEUE_FILE, []) });
});

app.post('/api/schedule/queue', requireAuth, (req, res) => {
  const { pageId, message, scheduledFor, platforms = ['Facebook'] } = req.body || {};
  if (!message?.trim() || !scheduledFor) {
    return res.status(400).json({ error: 'Falta mensaje o fecha de programación' });
  }
  const queue = readJsonFile(SCHEDULED_QUEUE_FILE, []);
  const job = {
    id: `job_${Date.now()}`,
    userId: req.session.user?.id,
    accessToken: req.session.accessToken || '',
    pageId,
    message: message.trim(),
    platforms,
    scheduledFor,
    status: 'PENDING',
  };
  queue.unshift(job);
  writeJsonFile(SCHEDULED_QUEUE_FILE, queue);
  res.json({ ok: true, job: { ...job, accessToken: undefined } });
});

setInterval(async () => {
  const queue = readJsonFile(SCHEDULED_QUEUE_FILE, []);
  if (!queue.length) return;
  const now = Date.now();
  let changed = false;

  for (const job of queue) {
    if (job.status !== 'PENDING') continue;
    if (new Date(job.scheduledFor).getTime() > now) continue;
    changed = true;
    try {
      if (job.accessToken && job.pageId) {
        await publishPagePost({ mode: 'meta', accessToken: job.accessToken }, job.pageId, job.message);
        job.status = 'PUBLISHED';
        job.publishedAt = new Date().toISOString();
      } else {
        job.status = 'FAILED';
        job.error = 'Sin token o página válida';
      }
    } catch (err) {
      job.status = 'FAILED';
      job.error = err.message;
    }
  }
  if (changed) writeJsonFile(SCHEDULED_QUEUE_FILE, queue);
}, 60 * 1000);

// ============================================================================
// Copiloto Gemini (Análisis + Propuesta de Acciones)
// ============================================================================
app.post('/api/gemini/chat', requireAuth, async (req, res) => {
  try {
    const { message, history = [], metaContext: bodyContext } = req.body || {};
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'El mensaje no puede estar vacío' });
    }
    const metaContext = bodyContext || (await fetchMetaOverview(req.session));
    const result = await askGeminiCopilot({
      message: message.trim(),
      history,
      metaContext,
      userName: req.session.user.name,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Servir frontend compilado si existe dist/
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`MetaPulse AI Backend corriendo en http://localhost:${PORT}`);
});
