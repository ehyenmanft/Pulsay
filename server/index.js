import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import {
  IS_SERVERLESS,
  createSession,
  deleteSession,
  getDemoState,
  getSession,
  getUserAutomation,
  isSessionRevoked,
  listAllUserAutomations,
  loginServerUser,
  registerServerUser,
  resolveDataDir,
  saveUserAutomation,
  sealSessionToken,
  signSessionId,
  unsealSessionToken,
  updateSession,
  updateServerUserProfile,
  verifySignedSessionId,
} from './store.js';
import {
  fetchMetaOverview,
  publishPagePost,
  replyToComment,
  toggleCampaignStatus,
  updateCampaignBudget,
} from './metaClient.js';
import { askGeminiCopilot, generateStudioProposals, getAiProviderStatus } from './geminiClient.js';
import { getMediaStorageDriver, uploadMediaBuffer } from './mediaStorage.js';
import {
  exchangeThreadsCodeForToken,
  getThreadsConfig,
  publishThreadsPost,
} from './threadsClient.js';
import {
  persistenceMiddleware,
  persistenceStatus,
  readDoc,
  writeDoc,
} from './persistence.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT || (IS_SERVERLESS ? 3000 : 3001));
const HOST = process.env.HOST || '0.0.0.0';
const RAW_CLIENT_URL = (process.env.CLIENT_URL || '').replace(/\/+$/, '');
const CLIENT_URL = RAW_CLIENT_URL || 'http://localhost:5173';
const ALLOWED_ORIGINS = CLIENT_URL.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean);
const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v22.0';
const COOKIE_NAME = 'meta_dash_sid';
const DATA_DIR = resolveDataDir();
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const WEBHOOK_EVENTS_FILE = path.join(DATA_DIR, 'webhook-events.json');
const SCHEDULED_QUEUE_FILE = path.join(DATA_DIR, 'scheduled-queue.json');

function resolvePublicOrigin(req) {
  const host = req.get('host');
  if (!host) return `http://localhost:${PORT}`;
  return `${req.protocol}://${host}`;
}

function resolveClientRedirectUrl(req) {
  return RAW_CLIENT_URL ? ALLOWED_ORIGINS[0] : resolvePublicOrigin(req);
}

const oauthStates = new Map();
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

function pruneOAuthStates() {
  const now = Date.now();
  for (const [k, ts] of oauthStates.entries()) {
    if (now - ts > OAUTH_STATE_TTL_MS) oauthStates.delete(k);
  }
}

function readJsonFile(filePath, fallback) {
  const val = readDoc(filePath, fallback);
  return val ?? fallback;
}

function writeJsonFile(filePath, data) {
  writeDoc(filePath, data);
}

const TRUSTED_EXACT_ORIGINS = new Set([
  'https://pulsay.amplify.app',
  'https://ehyenmanft.github.io',
  ...ALLOWED_ORIGINS,
]);

function createRateLimiter({ windowMs, max, label }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${label}:${ip}`;
    const entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      if (hits.size > 2000) {
        for (const [k, v] of hits.entries()) {
          if (now > v.resetAt) hits.delete(k);
        }
      }
      return next();
    }
    entry.count++;
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ error: 'Demasiadas solicitudes. Intenta nuevamente en unos minutos.' });
    }
    next();
  };
}

const authRateLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 35, label: 'auth' });
const aiRateLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 45, label: 'ai' });
const uploadRateLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, label: 'upload' });

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/+$/, '');
      if (
        TRUSTED_EXACT_ORIGINS.has(clean) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origen no permitido por CORS: ${origin}`));
    },
    credentials: true,
  })
);
app.use(
  express.json({
    limit: '15mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(cookieParser());
app.use('/api', persistenceMiddleware());
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    next();
  },
  express.static(UPLOADS_DIR)
);

function extractRawSessionToken(req) {
  const authHeader = req.headers?.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return req.cookies?.[COOKIE_NAME] || '';
}

function getAuthSession(req) {
  const raw = extractRawSessionToken(req);
  if (!raw) return null;
  if (raw.startsWith('s2.')) {
    const unsealed = unsealSessionToken(raw);
    if (!unsealed || !unsealed.user) return null;
    const sid = unsealed.sid || '';
    if (sid && isSessionRevoked(sid)) return null;
    const stored = sid ? getSession(sid) : null;
    const merged = stored ? { ...unsealed, ...stored, user: stored.user || unsealed.user } : unsealed;
    merged._sid = sid;
    return merged;
  }
  const sid = verifySignedSessionId(raw);
  if (!sid || isSessionRevoked(sid)) return null;
  const session = getSession(sid);
  if (session) session._sid = sid;
  return session;
}

function requireAuth(req, res, next) {
  const session = getAuthSession(req);
  if (!session) {
    return res.status(401).json({ error: 'No autenticado. Inicia sesión primero.' });
  }
  req.session = session;
  next();
}

function setSessionCookie(res, sid, sessionPayload = null) {
  const source = sessionPayload || (sid ? getSession(sid) : null);
  const token = source
    ? sealSessionToken({
        sid: sid || '',
        mode: source.mode || 'pulsay',
        accessToken: source.accessToken || '',
        user: source.user || null,
      })
    : signSessionId(sid);
  const isProd = process.env.NODE_ENV === 'production' || IS_SERVERLESS;
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 días
  });
  return token;
}

// ============================================================================
// Estado de configuración (sin exponer secretos)
// ============================================================================
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'pulsay-backend',
    runtime: IS_SERVERLESS ? 'serverless' : 'node-server',
    persistence: persistenceStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/auth/config-status', (_req, res) => {
  const threadsCfg = getThreadsConfig();
  const aiStatus = getAiProviderStatus();
  res.json({
    metaConfigured: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET),
    geminiConfigured: aiStatus.geminiConfigured,
    groqConfigured: aiStatus.groqConfigured,
    aiProvider: aiStatus.activeProvider,
    persistence: persistenceStatus().driver,
    threadsOAuthConfigured: Boolean(threadsCfg.appId && threadsCfg.appSecret),
    threadsAppId: threadsCfg.appId || '',
    mediaStorage: getMediaStorageDriver(),
  });
});

// ============================================================================
// OAuth 2.0 y Vinculación de Threads
// ============================================================================
app.post('/api/auth/threads/exchange', async (req, res) => {
  try {
    const { code, redirectUri } = req.body || {};
    if (!code || !redirectUri) {
      return res.status(400).json({ error: 'Faltan code y redirectUri de Threads' });
    }
    const result = await exchangeThreadsCodeForToken({ code, redirectUri });
    const session = getAuthSession(req);
    if (session?.user?.id) {
      saveUserAutomation(session.user.id, {
        threadsCreds: {
          threadsUserId: result.threadsUserId,
          threadsAccessToken: result.threadsAccessToken,
          profile: result.profile,
        },
      });
    }
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/threads/manual', requireAuth, (req, res) => {
  const { threadsUserId = '', threadsAccessToken = '', profile = null } = req.body || {};
  if (!threadsAccessToken.trim()) {
    return res.status(400).json({ error: 'Falta el Access Token de Threads' });
  }
  saveUserAutomation(req.session.user?.id, {
    threadsCreds: {
      threadsUserId: String(threadsUserId).trim(),
      threadsAccessToken: String(threadsAccessToken).trim(),
      profile,
    },
  });
  res.json({ ok: true });
});

app.delete('/api/auth/threads', requireAuth, (req, res) => {
  saveUserAutomation(req.session.user?.id, { threadsCreds: null });
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const session = getAuthSession(req);
  if (!session) return res.json({ authenticated: false, user: null });
  res.json({ authenticated: true, user: session.user });
});

// ============================================================================
// Inicio de sesión Demo Multi-Usuario y Cuentas PulSay
// ============================================================================
app.post('/api/auth/demo', (req, res) => {
  const { demoUserId = 'demo-admin' } = req.body || {};
  const state = getDemoState(demoUserId);
  const payload = {
    mode: 'demo',
    user: state.user,
  };
  const sid = createSession(payload);
  const sessionToken = setSessionCookie(res, sid, payload);
  res.json({ ok: true, user: state.user, sessionToken });
});

app.post('/api/auth/register', authRateLimit, (req, res) => {
  try {
    const user = registerServerUser(req.body || {});
    const payload = { mode: 'pulsay', accessToken: '', user };
    const sid = createSession(payload);
    const sessionToken = setSessionCookie(res, sid, payload);
    res.json({ ok: true, user, sessionToken });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/login', authRateLimit, (req, res) => {
  try {
    const user = loginServerUser(req.body || {});
    const payload = { mode: user.mode || 'pulsay', accessToken: '', user };
    const sid = createSession(payload);
    const sessionToken = setSessionCookie(res, sid, payload);
    res.json({ ok: true, user, sessionToken });
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
});

app.patch('/api/auth/profile', requireAuth, (req, res) => {
  try {
    const updated = updateServerUserProfile(req.session.user?.id, req.body || {});
    const mergedUser = updated || {
      ...req.session.user,
      ...(req.body?.name !== undefined ? { name: String(req.body.name).trim() } : {}),
      ...(req.body?.email !== undefined ? { email: String(req.body.email).trim() } : {}),
      ...(req.body?.phone !== undefined ? { phone: String(req.body.phone).trim() } : {}),
      ...(req.body?.company !== undefined ? { company: String(req.body.company).trim() } : {}),
    };
    if (req.session._sid) {
      updateSession(req.session._sid, { user: mergedUser });
    }
    const sessionToken = setSessionCookie(res, req.session._sid, {
      mode: req.session.mode,
      accessToken: req.session.accessToken,
      user: mergedUser,
    });
    res.json({ ok: true, user: mergedUser, sessionToken });
  } catch (err) {
    res.status(err.status || 400).json({ error: err.message });
  }
});

app.post('/api/auth/sync-session', authRateLimit, async (req, res) => {
  const { mode = 'pulsay', accessToken = '', user } = req.body || {};
  const existing = getAuthSession(req);

  // 1. Si sincroniza un token real de Meta, verificar identidad y activos directamente con Meta Graph API
  if (mode === 'meta' && accessToken && String(accessToken).trim().length >= 20) {
    try {
      const cleanToken = String(accessToken).trim();
      const meRes = await fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/me?fields=id,name,email,picture.type(large)&access_token=${encodeURIComponent(cleanToken)}`
      );
      const me = await meRes.json();
      if (!meRes.ok || me.error || !me.id) {
        return res.status(401).json({ error: 'Token de Meta inválido o expirado.' });
      }

      const pageIds = [];
      const igIds = [];
      try {
        const accRes = await fetch(
          `https://graph.facebook.com/${GRAPH_VERSION}/me/accounts?fields=id,instagram_business_account{id}&limit=50&access_token=${encodeURIComponent(cleanToken)}`
        );
        const accData = await accRes.json();
        for (const p of accData?.data || []) {
          if (p.id) pageIds.push(String(p.id));
          if (p.instagram_business_account?.id) igIds.push(String(p.instagram_business_account.id));
        }
      } catch {
        // Continuar aunque el usuario aún no tenga páginas asignadas
      }

      const verifiedUser = {
        id: String(me.id),
        name: me.name || user?.name || 'Usuario Meta',
        email: me.email || user?.email || '',
        avatar: me.picture?.data?.url || user?.avatar || '',
        mode: 'meta',
        role: 'Cuenta Meta Conectada',
      };

      const sid = existing && existing.user?.id === verifiedUser.id && existing._sid
        ? existing._sid
        : createSession({ mode: 'meta', accessToken: cleanToken, user: verifiedUser });
      updateSession(sid, { mode: 'meta', accessToken: cleanToken, user: verifiedUser });
      saveUserAutomation(verifiedUser.id, {
        accessToken: cleanToken,
        pageIds: [...new Set(pageIds)],
        igIds: [...new Set(igIds)],
      });
      const sessionToken = setSessionCookie(res, sid, { mode: 'meta', accessToken: cleanToken, user: verifiedUser });
      return res.json({ ok: true, user: verifiedUser, sessionToken });
    } catch {
      return res.status(401).json({ error: 'No se pudo verificar el token de Meta.' });
    }
  }

  // 2. Para cualquier otro modo, exigir sesión ya autenticada (sin permitir suplantación de user.id)
  if (!existing || !existing.user?.id) {
    return res.status(401).json({ error: 'Autenticación requerida para sincronizar sesión.' });
  }
  const safeUser = {
    ...existing.user,
    ...(user?.name ? { name: String(user.name).trim() } : {}),
  };
  if (existing._sid) updateSession(existing._sid, { mode: existing.mode, user: safeUser });
  const sessionToken = setSessionCookie(res, existing._sid, {
    mode: existing.mode,
    accessToken: existing.accessToken || '',
    user: safeUser,
  });
  return res.json({ ok: true, user: safeUser, sessionToken });
});

function resolveSafeReturnTo(req, rawReturnTo) {
  const fallback = resolveClientRedirectUrl(req);
  if (!rawReturnTo) return fallback;
  try {
    const parsed = new URL(String(rawReturnTo));
    const cleanOrigin = parsed.origin.replace(/\/+$/, '');
    if (
      TRUSTED_EXACT_ORIGINS.has(cleanOrigin) ||
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cleanOrigin)
    ) {
      return `${cleanOrigin}${parsed.pathname}`.replace(/\/+$/, '') || cleanOrigin;
    }
  } catch {
    // ignore invalid return_to
  }
  return fallback;
}

app.get('/api/auth/session-bootstrap', requireAuth, (req, res) => {
  const raw = extractRawSessionToken(req);
  const sessionToken =
    raw ||
    setSessionCookie(res, req.session._sid, {
      mode: req.session.mode,
      accessToken: req.session.accessToken || '',
      user: req.session.user,
    });
  res.json({
    ok: true,
    mode: req.session.mode || 'pulsay',
    user: req.session.user,
    accessToken: req.session.accessToken || '',
    sessionToken,
  });
});

// ============================================================================
// Inicio de sesión real con Meta OAuth 2.0 (Authorization Code → Token 60 días)
// ============================================================================
app.get('/api/auth/meta', (req, res) => {
  const appId = process.env.META_APP_ID;
  const redirectUri = process.env.META_REDIRECT_URI || `${resolvePublicOrigin(req)}/api/auth/meta/callback`;

  if (!appId || !process.env.META_APP_SECRET) {
    return res.status(400).json({
      error: 'Faltan META_APP_ID y META_APP_SECRET en el archivo .env.',
    });
  }

  const returnTo = resolveSafeReturnTo(req, req.query?.return_to);
  const state = crypto.randomBytes(16).toString('hex');
  const isProd = process.env.NODE_ENV === 'production' || IS_SERVERLESS;
  const sealedState = sealSessionToken({ state, returnTo, exp: Date.now() + OAUTH_STATE_TTL_MS });
  res.cookie('pulsay_oauth_state', sealedState, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: OAUTH_STATE_TTL_MS,
  });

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
    'instagram_manage_comments',
    'instagram_manage_messages',
    'whatsapp_business_management',
    'whatsapp_business_messaging',
    'leads_retrieval',
  ].join(',');

  const authUrl = new URL(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`);
  authUrl.searchParams.set('client_id', appId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('response_type', 'code');

  if (req.query?.reauthorize === '1') {
    authUrl.searchParams.set('auth_type', 'rerequest');
  }
  const configId = String(req.query?.config_id || '').trim();
  const useStandard = req.query?.standard === '1';
  if (configId && !useStandard) {
    authUrl.searchParams.set('config_id', configId);
    authUrl.searchParams.set('override_default_response_type', 'true');
  } else {
    authUrl.searchParams.set('scope', scopes);
  }

  res.redirect(authUrl.toString());
});

app.get('/api/auth/meta/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query;
  const sealedCookie = req.cookies?.pulsay_oauth_state || '';
  const unsealedState = unsealSessionToken(sealedCookie);
  const clientRedirectBase = resolveSafeReturnTo(req, unsealedState?.returnTo);
  const isProd = process.env.NODE_ENV === 'production' || IS_SERVERLESS;
  res.clearCookie('pulsay_oauth_state', { httpOnly: true, sameSite: 'lax', secure: isProd });

  if (error) {
    return res.redirect(`${clientRedirectBase}/?auth_error=${encodeURIComponent(error_description || error)}`);
  }

  const expectedState = String(unsealedState?.state || '');
  const providedState = String(state || '');
  const stateMatches =
    expectedState.length > 0 &&
    expectedState.length === providedState.length &&
    crypto.timingSafeEqual(Buffer.from(expectedState, 'utf8'), Buffer.from(providedState, 'utf8'));
  if (!stateMatches) {
    return res.redirect(`${clientRedirectBase}/?auth_error=${encodeURIComponent('Estado OAuth inválido o expirado')}`);
  }

  try {
    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;
    const redirectUri = process.env.META_REDIRECT_URI || `${resolvePublicOrigin(req)}/api/auth/meta/callback`;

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

    // 2. Extender a Long-Lived Token (60 días)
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

    // 3. Obtener perfil y activos (páginas/IG) del usuario de Meta
    const meRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/me?fields=id,name,email,picture.type(large)&access_token=${encodeURIComponent(accessToken)}`
    );
    const me = await meRes.json();
    if (!meRes.ok || me.error) {
      throw new Error(me?.error?.message || 'Error al leer perfil de Meta');
    }

    const pageIds = [];
    const igIds = [];
    try {
      const accRes = await fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/me/accounts?fields=id,instagram_business_account{id}&limit=50&access_token=${encodeURIComponent(accessToken)}`
      );
      const accData = await accRes.json();
      for (const p of accData?.data || []) {
        if (p.id) pageIds.push(String(p.id));
        if (p.instagram_business_account?.id) igIds.push(String(p.instagram_business_account.id));
      }
    } catch {
      // Continuar si el usuario aún no asignó páginas
    }

    const user = {
      id: String(me.id),
      name: me.name,
      email: me.email || '',
      avatar: me.picture?.data?.url || '',
      mode: 'meta',
      role: 'Cuenta Meta Conectada',
    };

    const payload = {
      mode: 'meta',
      accessToken,
      user,
    };
    const sid = createSession(payload);
    saveUserAutomation(user.id, {
      accessToken,
      pageIds: [...new Set(pageIds)],
      igIds: [...new Set(igIds)],
    });

    setSessionCookie(res, sid, payload);
    res.redirect(`${clientRedirectBase}/#meta_server_auth=1`);
  } catch (err) {
    res.redirect(`${clientRedirectBase}/?auth_error=${encodeURIComponent(err.message)}`);
  }
});

app.post('/api/auth/logout', (req, res) => {
  const raw = extractRawSessionToken(req);
  const unsealed = raw.startsWith('s2.') ? unsealSessionToken(raw) : null;
  const sid = unsealed?.sid || verifySignedSessionId(raw);
  if (sid) deleteSession(sid);
  const isProd = process.env.NODE_ENV === 'production' || IS_SERVERLESS;
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
  });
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
// Subida directa de multimedia (Drag & Drop + Cloudinary / S3-R2 / Local)
// ============================================================================
const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
};

app.post('/api/media/upload', requireAuth, uploadRateLimit, async (req, res) => {
  try {
    const { mimeType = '', dataBase64 = '' } = req.body || {};
    if (!dataBase64) return res.status(400).json({ error: 'Archivo vacío' });

    const ext = MIME_TO_EXT[mimeType];
    if (!ext) {
      return res.status(400).json({ error: 'Formato no soportado. Usa JPG, PNG, WEBP, GIF o MP4.' });
    }

    const cleanBase64 = String(dataBase64).replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    const safeName = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
    const dataUri = String(dataBase64).startsWith('data:') ? dataBase64 : `data:${mimeType};base64,${cleanBase64}`;

    const uploaded = await uploadMediaBuffer({
      buffer,
      dataUri,
      safeName,
      mimeType,
      uploadsDir: UPLOADS_DIR,
      req,
    });
    res.json({ ok: true, url: uploaded.url, provider: uploaded.provider });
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

function verifyMetaWebhookSignature(req) {
  const appSecret = process.env.META_APP_SECRET || '';
  if (!appSecret) return !IS_SERVERLESS && process.env.NODE_ENV !== 'production';
  const header = String(req.headers['x-hub-signature-256'] || '');
  if (!header.startsWith('sha256=') || !req.rawBody) return false;
  const provided = Buffer.from(header.slice(7), 'utf8');
  const expected = Buffer.from(
    crypto.createHmac('sha256', appSecret).update(req.rawBody).digest('hex'),
    'utf8'
  );
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(provided, expected);
}

app.post('/api/webhooks/meta', async (req, res) => {
  if (!verifyMetaWebhookSignature(req)) {
    return res.status(403).json({ error: 'Firma X-Hub-Signature-256 inválida' });
  }

  const events = readJsonFile(WEBHOOK_EVENTS_FILE, []);
  const newEvent = {
    id: `wh_${Date.now()}`,
    receivedAt: new Date().toISOString(),
    object: req.body?.object || 'unknown',
    entry: req.body?.entry || [],
  };
  events.unshift(newEvent);
  writeJsonFile(WEBHOOK_EVENTS_FILE, events.slice(0, 200));

  // Evaluar disparadores automáticos aislados por propietario del pageId (entry.id)
  try {
    if (req.body?.object === 'page' && Array.isArray(req.body?.entry)) {
      const automations = listAllUserAutomations();
      for (const entry of req.body.entry) {
        const entryPageId = String(entry?.id || '');
        if (!entryPageId || entryPageId === '0') continue;
        const ownerTriggers = Object.entries(automations)
          .filter(([, data]) => data?.accessToken && Array.isArray(data.pageIds) && data.pageIds.includes(entryPageId))
          .flatMap(([uid, data]) =>
            (data.triggers || [])
              .filter((t) => String(t?.keyword || '').trim().length > 0)
              .map((t) => ({ ...t, userId: uid, accessToken: data.accessToken }))
          );
        if (!ownerTriggers.length) continue;

        for (const ch of entry.changes || []) {
          if (ch.field === 'feed' && ch.value?.item === 'comment' && ch.value?.comment_id && ch.value?.message) {
            const msgUpper = String(ch.value.message).toUpperCase();
            const match = ownerTriggers.find((t) => msgUpper.includes(String(t.keyword).trim().toUpperCase()));
            if (match) {
              await replyToComment({ mode: 'meta', accessToken: match.accessToken }, ch.value.comment_id, match.replyPublic);
            }
          }
        }
      }
    }
  } catch {
    // No bloquear confirmación 200 al webhook de Meta
  }

  res.sendStatus(200);
});

app.get('/api/webhooks/events', requireAuth, (req, res) => {
  if (req.session.mode === 'demo') {
    return res.json({ events: [] });
  }
  const auto = getUserAutomation(req.session.user?.id);
  const ownedIds = new Set([...(auto.pageIds || []), ...(auto.igIds || [])].map(String));
  if (ownedIds.size === 0) {
    return res.json({ events: [] });
  }
  const allEvents = readJsonFile(WEBHOOK_EVENTS_FILE, []);
  const filtered = allEvents.filter((ev) =>
    Array.isArray(ev.entry) && ev.entry.some((en) => ownedIds.has(String(en?.id || '')))
  );
  res.json({ events: filtered });
});

app.get('/api/schedule/queue', requireAuth, (req, res) => {
  const queue = readJsonFile(SCHEDULED_QUEUE_FILE, []);
  const filtered = queue
    .filter((j) => j.userId === req.session.user?.id)
    .map((j) => ({ ...j, accessToken: undefined }));
  res.json({ queue: filtered });
});

app.post('/api/schedule/queue', requireAuth, (req, res) => {
  const { id, pageId, pageName, message, scheduledFor, platforms = ['Facebook'], imageUrl = '', accessToken = '' } = req.body || {};
  if (!message?.trim() || !scheduledFor) {
    return res.status(400).json({ error: 'Falta mensaje o fecha de programación' });
  }
  const queue = readJsonFile(SCHEDULED_QUEUE_FILE, []);
  const job = {
    id: id || `job_${Date.now()}`,
    userId: req.session.user?.id,
    accessToken: accessToken || req.session.accessToken || '',
    pageId,
    pageName: pageName || 'Página Meta',
    message: message.trim(),
    imageUrl: imageUrl || '',
    platforms,
    scheduledFor,
    status: 'PENDING',
  };
  queue.unshift(job);
  writeJsonFile(SCHEDULED_QUEUE_FILE, queue);
  res.json({ ok: true, job: { ...job, accessToken: undefined } });
});

app.delete('/api/schedule/queue/:id', requireAuth, (req, res) => {
  const queue = readJsonFile(SCHEDULED_QUEUE_FILE, []);
  const next = queue.filter((j) => !(j.id === req.params.id && j.userId === req.session.user?.id));
  writeJsonFile(SCHEDULED_QUEUE_FILE, next);
  res.json({ ok: true });
});

async function publishScheduledJob(job) {
  const token = job.accessToken;
  if (!token || !job.pageId) throw new Error('Sin token o página válida');

  const pageMetaRes = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${job.pageId}?fields=access_token,instagram_business_account{id}&access_token=${encodeURIComponent(token)}`
  );
  const pageMeta = await pageMetaRes.json().catch(() => ({}));
  const pageToken = pageMeta.access_token || token;

  for (const plat of job.platforms || ['Facebook']) {
    if (plat === 'Facebook') {
      if (job.imageUrl) {
        const res = await fetch(
          `https://graph.facebook.com/${GRAPH_VERSION}/${job.pageId}/photos?access_token=${encodeURIComponent(pageToken)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: job.imageUrl, caption: job.message }),
          }
        );
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data?.error?.message || 'Error publicando foto en Facebook');
      } else {
        await publishPagePost({ mode: 'meta', accessToken: token }, job.pageId, job.message);
      }
    } else if (plat === 'Instagram' && pageMeta.instagram_business_account?.id && job.imageUrl) {
      const igId = pageMeta.instagram_business_account.id;
      const createRes = await fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/${igId}/media?access_token=${encodeURIComponent(pageToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image_url: job.imageUrl, caption: job.message }),
        }
      );
      const createData = await createRes.json();
      if (!createRes.ok || createData.error) throw new Error(createData?.error?.message || 'Error creando media IG');
      await fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/${igId}/media_publish?access_token=${encodeURIComponent(pageToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ creation_id: createData.id }),
        }
      );
    } else if (plat === 'Threads') {
      const threadsCreds = getUserAutomation(job.userId)?.threadsCreds;
      if (threadsCreds?.threadsUserId && threadsCreds?.threadsAccessToken) {
        await publishThreadsPost({
          threadsUserId: threadsCreds.threadsUserId,
          threadsAccessToken: threadsCreds.threadsAccessToken,
          text: job.message,
          imageUrl: job.imageUrl,
        });
      }
    }
  }
}

async function processScheduledQueueTick() {
  const queue = readJsonFile(SCHEDULED_QUEUE_FILE, []);
  if (!queue.length) return { processed: 0, published: 0, failed: 0 };
  const now = Date.now();
  let changed = false;
  let published = 0;
  let failed = 0;

  for (const job of queue) {
    if (job.status !== 'PENDING') continue;
    if (new Date(job.scheduledFor).getTime() > now) continue;
    changed = true;
    try {
      await publishScheduledJob(job);
      job.status = 'PUBLISHED';
      job.publishedAt = new Date().toISOString();
      published++;
    } catch (err) {
      job.status = 'FAILED';
      job.error = err.message;
      failed++;
    }
  }
  if (changed) writeJsonFile(SCHEDULED_QUEUE_FILE, queue);
  return { processed: published + failed, published, failed };
}

if (!IS_SERVERLESS) {
  setInterval(processScheduledQueueTick, 60 * 1000).unref();
}

// ============================================================================
// Reglas Automáticas 24/7 y Disparadores en Servidor
// ============================================================================
app.get('/api/rules', requireAuth, (req, res) => {
  const state = getUserAutomation(req.session.user?.id);
  res.json({ rules: state.rules || [], triggers: state.triggers || [] });
});

app.post('/api/rules', requireAuth, (req, res) => {
  const { id, name, metric, operator, threshold, action } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ error: 'Ingresa un nombre para la regla' });
  const state = getUserAutomation(req.session.user?.id);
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
  saveUserAutomation(req.session.user?.id, {
    accessToken: req.session.accessToken || state.accessToken || '',
    rules: [rule, ...(state.rules || [])],
  });
  res.json({ ok: true, rule });
});

app.patch('/api/rules/:id/toggle', requireAuth, (req, res) => {
  const state = getUserAutomation(req.session.user?.id);
  const rules = (state.rules || []).map((r) => (r.id === req.params.id ? { ...r, active: !r.active } : r));
  saveUserAutomation(req.session.user?.id, { rules });
  res.json({ ok: true, rules });
});

async function evaluateUserRules(session, liveCampaigns = null) {
  const state = getUserAutomation(session.user?.id);
  const rules = [...(state.rules || [])];
  if (!rules.length || !session.accessToken) return { executed: 0 };

  let campaigns = liveCampaigns;
  if (!Array.isArray(campaigns)) {
    const overview = await fetchMetaOverview(session);
    campaigns = overview.campaigns || [];
  }

  let executed = 0;
  for (const rule of rules.filter((r) => r.active)) {
    for (const cmp of campaigns) {
      const val = Number(cmp[rule.metric] || 0);
      const hit = rule.operator === '>' ? val > rule.threshold : val < rule.threshold;
      if (hit && cmp.status === 'ACTIVE') {
        if (rule.action === 'PAUSE') {
          await toggleCampaignStatus(session, cmp.id, 'PAUSED');
          rule.lastTriggered = new Date().toISOString();
          executed++;
        } else if (rule.action === 'SCALE_20' && cmp.dailyBudget > 0) {
          await updateCampaignBudget(session, cmp.id, Math.round(cmp.dailyBudget * 1.2));
          rule.lastTriggered = new Date().toISOString();
          executed++;
        }
      }
    }
  }
  saveUserAutomation(session.user?.id, { rules });
  return { executed };
}

app.post('/api/rules/evaluate', requireAuth, async (req, res) => {
  try {
    const { campaigns } = req.body || {};
    const result = await evaluateUserRules(req.session, Array.isArray(campaigns) ? campaigns : null);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/triggers', requireAuth, (req, res) => {
  const { id, keyword, replyPublic, replyDm } = req.body || {};
  if (!keyword?.trim()) return res.status(400).json({ error: 'Ingresa una palabra clave' });
  const state = getUserAutomation(req.session.user?.id);
  const trg = {
    id: id || `trg_${Date.now()}`,
    keyword: keyword.trim().toUpperCase(),
    replyPublic: replyPublic?.trim() || 'Te enviamos la información por mensaje directo.',
    replyDm: replyDm?.trim() || 'Hola, aquí tienes los detalles solicitados.',
  };
  saveUserAutomation(req.session.user?.id, {
    accessToken: req.session.accessToken || state.accessToken || '',
    triggers: [trg, ...(state.triggers || [])],
  });
  res.json({ ok: true, trigger: trg });
});

app.delete('/api/triggers/:id', requireAuth, (req, res) => {
  const state = getUserAutomation(req.session.user?.id);
  const triggers = (state.triggers || []).filter((t) => t.id !== req.params.id);
  saveUserAutomation(req.session.user?.id, { triggers });
  res.json({ ok: true });
});

async function processRulesEvaluationTick() {
  const all = listAllUserAutomations();
  let accountsChecked = 0;
  let executed = 0;
  for (const [userId, state] of Object.entries(all)) {
    if (!state.accessToken || !(state.rules || []).some((r) => r.active)) continue;
    accountsChecked++;
    try {
      const res = await evaluateUserRules({ mode: 'meta', accessToken: state.accessToken, user: { id: userId } });
      executed += Number(res?.executed || 0);
    } catch {
      // Continuar con el resto de cuentas
    }
  }
  return { accountsChecked, executed };
}

if (!IS_SERVERLESS) {
  setInterval(processRulesEvaluationTick, 5 * 60 * 1000).unref();
}

async function handleCronTick(req, res) {
  const expectedSecret = process.env.CRON_SECRET || '';
  if (!expectedSecret) {
    if (IS_SERVERLESS || process.env.NODE_ENV === 'production') {
      return res.status(503).json({ error: 'CRON_SECRET no configurado en el servidor.' });
    }
  } else {
    const provided = String(req.headers['x-cron-secret'] || '');
    const a = Buffer.from(provided, 'utf8');
    const b = Buffer.from(expectedSecret, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({ error: 'CRON_SECRET inválido' });
    }
  }
  try {
    const queue = await processScheduledQueueTick();
    const rules = await processRulesEvaluationTick();
    res.json({
      ok: true,
      serverless: IS_SERVERLESS,
      queue,
      rules,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

app.post('/api/cron/tick', handleCronTick);

// ============================================================================
// Copiloto Gemini y Estudio Creativo IA
// ============================================================================
app.post('/api/gemini/chat', requireAuth, aiRateLimit, async (req, res) => {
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

app.post('/api/gemini/generate-content', requireAuth, aiRateLimit, async (req, res) => {
  try {
    const { pageName, objective, format, tone, topic, metaContext } = req.body || {};
    const result = await generateStudioProposals({
      pageName,
      objective,
      format,
      tone,
      topic,
      metaContext: metaContext || {},
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Servir frontend compilado si existe dist/ (excluyendo /api/*)
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Endpoint de API no encontrado' });
});

const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

export { app };

if (!process.env.PULSAY_TEST_MODE) {
  app.listen(PORT, HOST, () => {
    console.log(`PulSay Backend corriendo en http://${HOST}:${PORT}`);
  });
}
