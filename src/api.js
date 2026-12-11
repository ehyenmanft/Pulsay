import {
  clientAskGemini,
  clientAssignBusinessAsset,
  clientCreateAudience,
  clientCreateCampaignWizard,
  clientCreateRule,
  clientCreateTrigger,
  clientDeletePost,
  clientDeleteScheduledPost,
  clientDeleteTrigger,
  clientDuplicateAd,
  clientEditPost,
  clientEvaluateRules,
  clientGenerateContentIdeas,
  clientGetOverview,
  clientPublishMulti,
  clientPublishPost,
  clientReplyComment,
  clientRunCommentTriggers,
  clientSchedulePost,
  clientSendDm,
  clientToggleAdSet,
  clientToggleCampaign,
  clientToggleRule,
  clientUpdateBudget,
  clientUpdateLeadNote,
  clientUpdateLeadStatus,
  clearAmplifySession,
  completeMetaBrowserOAuthFromHash,
  getClientConfig,
  getClientSession,
  loginPulSayUser,
  loginWithMetaToken,
  registerPulSayUser,
  removeThreadsCredentials,
  removeWhatsAppCredentials,
  saveClientConfig,
  saveClientSession,
  saveThreadsCredentials,
  saveWhatsAppCredentials,
  startMetaBrowserOAuth,
  startThreadsBrowserOAuth,
  updatePulSayProfile,
} from './clientEngine';

const LS_BACKEND_TOKEN = 'pulsay_backend_token_v1';
let _healthCache = { ok: false, geminiConfigured: false, metaConfigured: false, threadsOAuthConfigured: false, threadsAppId: '', mediaStorage: 'local', checkedAt: 0 };

function getBackendToken() {
  try {
    return localStorage.getItem(LS_BACKEND_TOKEN) || '';
  } catch {
    return '';
  }
}

function saveBackendToken(token) {
  try {
    if (token) localStorage.setItem(LS_BACKEND_TOKEN, token);
    else localStorage.removeItem(LS_BACKEND_TOKEN);
  } catch {
    // ignore
  }
}

function resolveBackendBase() {
  const cfg = getClientConfig();
  if (cfg.backendUrl) {
    return cfg.backendUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname || '';
    if (host.endsWith('.github.io')) return null;
    return '';
  }
  return null;
}

async function probeBackend(force = false) {
  const base = resolveBackendBase();
  if (base === null) return { ok: false, geminiConfigured: false, metaConfigured: false };

  const now = Date.now();
  if (!force && now - _healthCache.checkedAt < 30000) {
    return _healthCache;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${base}/api/health`, { signal: controller.signal, credentials: 'include' });
    if (!res.ok) throw new Error('offline');
    let cfgData = {};
    try {
      const cfgRes = await fetch(`${base}/api/auth/config-status`, { signal: controller.signal, credentials: 'include' });
      if (cfgRes.ok) cfgData = await cfgRes.json();
    } catch {
      // ignore
    }
    _healthCache = {
      ok: true,
      geminiConfigured: Boolean(cfgData.geminiConfigured || cfgData.groqConfigured),
      groqConfigured: Boolean(cfgData.groqConfigured),
      aiProvider: cfgData.aiProvider || 'local',
      metaConfigured: Boolean(cfgData.metaConfigured),
      threadsOAuthConfigured: Boolean(cfgData.threadsOAuthConfigured),
      threadsAppId: cfgData.threadsAppId || '',
      mediaStorage: cfgData.mediaStorage || 'local',
      checkedAt: now,
    };
    return _healthCache;
  } catch {
    _healthCache = { ok: false, geminiConfigured: false, groqConfigured: false, aiProvider: 'local', metaConfigured: false, threadsOAuthConfigured: false, threadsAppId: '', mediaStorage: 'local', checkedAt: now };
    return _healthCache;
  } finally {
    clearTimeout(timer);
  }
}

async function syncSessionToBackend(session) {
  const base = resolveBackendBase();
  if (base === null || !session?.user) return null;
  try {
    const res = await fetch(`${base}/api/auth/sync-session`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(getBackendToken() ? { Authorization: `Bearer ${getBackendToken()}` } : {}),
      },
      body: JSON.stringify({
        mode: session.mode || 'pulsay',
        accessToken: session.accessToken || '',
        user: session.user,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    if (data.sessionToken) saveBackendToken(data.sessionToken);
    return data;
  } catch {
    return null;
  }
}

async function backendFetch(path, options = {}, retryOn401 = true) {
  const base = resolveBackendBase();
  if (base === null) throw new Error('Backend no configurado');
  const token = getBackendToken();
  const res = await fetch(`${base}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (res.status === 401 && retryOn401) {
    const session = getClientSession();
    if (session?.user) {
      const synced = await syncSessionToBackend(session);
      if (synced?.ok) {
        return backendFetch(path, options, false);
      }
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error del servidor (${res.status})`);
  }
  return data;
}

function requireSession() {
  const session = getClientSession();
  if (!session) throw new Error('Sesión expirada. Inicia sesión nuevamente.');
  return session;
}

async function completeThreadsOAuthFromQuery() {
  if (typeof window === 'undefined' || !window.location.search) return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state') || '';
  const err = params.get('error');
  if (!state.startsWith('pulsay_threads_') && !sessionStorage.getItem('pulsay_threads_oauth_state')) {
    return null;
  }
  const expectedState = sessionStorage.getItem('pulsay_threads_oauth_state') || '';
  sessionStorage.removeItem('pulsay_threads_oauth_state');

  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  window.history.replaceState({}, document.title, window.location.pathname);

  if (err) {
    throw new Error(params.get('error_description') || err);
  }
  if (!code || (expectedState && state !== expectedState)) {
    return null;
  }

  const exchange = await backendFetch('/api/auth/threads/exchange', {
    method: 'POST',
    body: JSON.stringify({ code: code.replace(/#_$/, ''), redirectUri: cleanUrl }),
  }, false);

  let session = getClientSession();
  if (!session) {
    session = {
      mode: 'pulsay',
      accessToken: '',
      user: {
        id: `th_${exchange.threadsUserId}`,
        name: exchange.profile?.name || 'Usuario Threads',
        email: '',
        avatar: exchange.profile?.avatar || '',
        mode: 'pulsay',
        metaConnected: false,
        role: 'Cuenta Threads Conectada',
      },
    };
    saveClientSession(session);
  }

  await saveThreadsCredentials(session, {
    threadsUserId: exchange.threadsUserId,
    threadsAccessToken: exchange.threadsAccessToken,
    profile: exchange.profile,
  });
  await syncSessionToBackend(session);
  return session;
}

export const api = {
  getConfigStatus: async () => {
    const cfg = getClientConfig();
    const health = await probeBackend();
    return {
      metaConfigured: Boolean(cfg.metaAppId || health.metaConfigured),
      geminiConfigured: Boolean(cfg.geminiApiKey || health.geminiConfigured || health.groqConfigured),
      groqConfigured: Boolean(health.groqConfigured),
      aiProvider: health.aiProvider || (cfg.geminiApiKey ? 'gemini' : 'local'),
      threadsOAuthConfigured: Boolean(health.threadsOAuthConfigured),
      threadsAppId: cfg.threadsAppId || health.threadsAppId || cfg.metaAppId || '',
      mediaStorage: health.mediaStorage || 'local',
      backendConnected: health.ok,
      config: cfg,
    };
  },
  saveConfig: async (patch) => {
    const cfg = saveClientConfig(patch);
    const health = await probeBackend(true);
    return {
      metaConfigured: Boolean(cfg.metaAppId || health.metaConfigured),
      geminiConfigured: Boolean(cfg.geminiApiKey || health.geminiConfigured || health.groqConfigured),
      groqConfigured: Boolean(health.groqConfigured),
      aiProvider: health.aiProvider || (cfg.geminiApiKey ? 'gemini' : 'local'),
      threadsOAuthConfigured: Boolean(health.threadsOAuthConfigured),
      threadsAppId: cfg.threadsAppId || health.threadsAppId || cfg.metaAppId || '',
      mediaStorage: health.mediaStorage || 'local',
      backendConnected: health.ok,
      config: cfg,
    };
  },
  getMe: async () => {
    const threadsSession = await completeThreadsOAuthFromQuery();
    if (threadsSession) {
      return { authenticated: true, user: threadsSession.user };
    }
    const isServerMetaReturn =
      typeof window !== 'undefined' && window.location.hash.includes('meta_server_auth=1');
    if (isServerMetaReturn) {
      try {
        window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
      } catch {
        // ignore
      }
      const base = resolveBackendBase();
      if (base !== null) {
        try {
          const bootRes = await fetch(`${base}/api/auth/session-bootstrap`, { credentials: 'include' });
          if (bootRes.ok) {
            const boot = await bootRes.json();
            if (boot?.ok && boot.user) {
              const session = {
                mode: boot.mode || 'meta',
                accessToken: boot.accessToken || '',
                user: boot.user,
              };
              saveClientSession(session);
              if (boot.sessionToken) saveBackendToken(boot.sessionToken);
              return { authenticated: true, user: boot.user };
            }
          }
        } catch {
          // continuar al flujo normal
        }
      }
    }
    const oauthSession = await completeMetaBrowserOAuthFromHash();
    if (oauthSession) {
      probeBackend().then((h) => h.ok && syncSessionToBackend(oauthSession));
      return { authenticated: true, user: oauthSession.user };
    }
    const session = getClientSession();
    if (!session) {
      const base = resolveBackendBase();
      if (base !== null) {
        try {
          const bootRes = await fetch(`${base}/api/auth/session-bootstrap`, { credentials: 'include' });
          if (bootRes.ok) {
            const boot = await bootRes.json();
            if (boot?.ok && boot.user) {
              saveClientSession({ mode: boot.mode || 'meta', accessToken: boot.accessToken || '', user: boot.user });
              if (boot.sessionToken) saveBackendToken(boot.sessionToken);
              return { authenticated: true, user: boot.user };
            }
          }
        } catch {
          // sin sesión previa en backend
        }
      }
      return { authenticated: false, user: null };
    }
    probeBackend().then((h) => h.ok && syncSessionToBackend(session));
    return { authenticated: true, user: session.user };
  },
  startMetaOAuth: async (reauthorize = false, useStandardScopes = false) => {
    const { metaAppId, metaConfigId } = getClientConfig();
    const health = await probeBackend();
    const base = resolveBackendBase();
    if (health.ok && health.metaConfigured && base !== null) {
      const params = new URLSearchParams();
      if (reauthorize) params.set('reauthorize', '1');
      if (useStandardScopes) params.set('standard', '1');
      if (metaConfigId && !useStandardScopes) params.set('config_id', metaConfigId);
      params.set('return_to', `${window.location.origin}${window.location.pathname}`);
      window.location.href = `${base}/api/auth/meta?${params.toString()}`;
      return;
    }
    if (!metaAppId) {
      throw new Error('Falta configurar el Meta App ID en appConfig.js.');
    }
    startMetaBrowserOAuth(metaAppId, metaConfigId, reauthorize, useStandardScopes);
  },
  startThreadsOAuth: async (customAppId = '') => {
    const health = await probeBackend();
    if (!health.ok) {
      throw new Error('Para conectar Threads en 1 clic activa el backend (VITE_BACKEND_URL) o pega tu Token abajo.');
    }
    const cfg = getClientConfig();
    const appId = customAppId || cfg.threadsAppId || health.threadsAppId;
    if (!appId) {
      throw new Error('Falta configurar THREADS_APP_ID y THREADS_APP_SECRET en Meta for Developers / Amplify para iniciar sesión con Threads.');
    }
    startThreadsBrowserOAuth(appId);
  },
  loginWithToken: async (token) => {
    const session = await loginWithMetaToken(token);
    const health = await probeBackend();
    if (health.ok) await syncSessionToBackend(session);
    return { ok: true, user: session.user };
  },
  registerAccount: async (payload) => {
    const session = await registerPulSayUser(payload);
    const health = await probeBackend();
    if (health.ok) {
      try {
        const reg = await backendFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify(payload),
        }, false);
        if (reg.sessionToken) saveBackendToken(reg.sessionToken);
      } catch {
        await syncSessionToBackend(session);
      }
    }
    return { ok: true, user: session.user };
  },
  loginAccount: async (payload) => {
    let session;
    try {
      session = await loginPulSayUser(payload);
    } catch (localErr) {
      const health = await probeBackend();
      if (!health.ok) throw localErr;
      const srv = await backendFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }, false);
      if (srv.sessionToken) saveBackendToken(srv.sessionToken);
      session = { mode: srv.user.mode || 'pulsay', accessToken: '', user: srv.user };
      saveClientSession(session);
      return { ok: true, user: session.user };
    }
    const health = await probeBackend();
    if (health.ok) await syncSessionToBackend(session);
    return { ok: true, user: session.user };
  },
  updateProfile: async (patch) => {
    const session = requireSession();
    const updated = updatePulSayProfile(session, patch);
    const health = await probeBackend();
    if (health.ok) {
      try {
        await backendFetch('/api/auth/profile', {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
      } catch {
        // Perfil ya guardado en sesión y Amplify
      }
    }
    return { ok: true, user: updated.user };
  },
  loginDemo: async (demoUserId) => {
    const session = {
      mode: 'demo',
      user:
        demoUserId === 'demo-client'
          ? {
            id: 'demo-client',
            name: 'Sofía Martínez (Cliente)',
            email: 'sofia@boutique-luna.com',
            avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Sofia',
            mode: 'demo',
            role: 'Cliente / Marca Única',
          }
          : {
            id: 'demo-admin',
            name: 'James (Admin Multi-Cuenta)',
            email: 'james@agencia-growth.com',
            avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=James',
            mode: 'demo',
            role: 'Administrador de Portafolio',
          },
    };
    saveClientSession(session);
    const health = await probeBackend();
    if (health.ok) await syncSessionToBackend(session);
    return { ok: true, user: session.user };
  },
  logout: async () => {
    const health = await probeBackend();
    if (health.ok) {
      try {
        await backendFetch('/api/auth/logout', { method: 'POST', body: '{}' }, false);
      } catch {
        // ignore
      }
    }
    saveBackendToken('');
    await clearAmplifySession();
    saveClientSession(null);
    return { ok: true };
  },
  getOverview: async () => {
    const session = requireSession();
    return clientGetOverview(session);
  },
  getWebhookEvents: async () => {
    const health = await probeBackend();
    if (!health.ok) return [];
    try {
      const res = await backendFetch('/api/webhooks/events', { method: 'GET' });
      return res.events || [];
    } catch {
      return [];
    }
  },
  toggleCampaign: async (id, status) => {
    const session = requireSession();
    return clientToggleCampaign(session, id, status);
  },
  updateBudget: async (id, dailyBudget) => {
    const session = requireSession();
    return clientUpdateBudget(session, id, dailyBudget);
  },
  publishPost: async (pageId, message, imageUrl, targetPlatform, options) => {
    const session = requireSession();
    return clientPublishPost(session, pageId, message, imageUrl, targetPlatform, options);
  },
  publishMulti: async (targets, message, imageUrl, extra = {}) => {
    const session = requireSession();
    return clientPublishMulti({ session, targets, message, imageUrl, ...extra });
  },
  saveThreadsCredentials: async (creds) => {
    const session = requireSession();
    const saved = await saveThreadsCredentials(session, creds);
    const health = await probeBackend();
    if (health.ok && saved?.threadsCreds) {
      try {
        await backendFetch('/api/auth/threads/manual', {
          method: 'POST',
          body: JSON.stringify(saved.threadsCreds),
        });
      } catch {
        // Guardado local en el navegador
      }
    }
    return saved;
  },
  removeThreadsCredentials: async () => {
    const session = requireSession();
    const res = removeThreadsCredentials(session);
    const health = await probeBackend();
    if (health.ok) {
      try {
        await backendFetch('/api/auth/threads', { method: 'DELETE' });
      } catch {
        // ignore
      }
    }
    return res;
  },
  saveWhatsAppCredentials: async (creds) => {
    const session = requireSession();
    return saveWhatsAppCredentials(session, creds);
  },
  removeWhatsAppCredentials: async () => {
    const session = requireSession();
    return removeWhatsAppCredentials(session);
  },
  editPost: async (postId, newMessage) => {
    const session = requireSession();
    return clientEditPost(session, postId, newMessage);
  },
  deletePost: async (postId) => {
    const session = requireSession();
    return clientDeletePost(session, postId);
  },
  sendDm: async (conversationId, text) => {
    const session = requireSession();
    return clientSendDm(session, conversationId, text);
  },
  replyComment: async (commentId, replyText, options) => {
    const session = requireSession();
    return clientReplyComment(session, commentId, replyText, options);
  },
  askGemini: async (message, history) => {
    const session = requireSession();
    const health = await probeBackend();
    if (health.ok && (health.geminiConfigured || health.groqConfigured)) {
      try {
        const metaContext = await clientGetOverview(session);
        return await backendFetch('/api/gemini/chat', {
          method: 'POST',
          body: JSON.stringify({ message, history, metaContext }),
        });
      } catch {
        // Fallback transparente al motor local
      }
    }
    return clientAskGemini({ message, history, session });
  },
  generateContent: async (params) => {
    const session = requireSession();
    const health = await probeBackend();
    if (health.ok && (health.geminiConfigured || health.groqConfigured)) {
      try {
        const metaContext = await clientGetOverview(session);
        const page = (metaContext.pages || []).find((p) => p.id === params.pageId);
        return await backendFetch('/api/gemini/generate-content', {
          method: 'POST',
          body: JSON.stringify({ ...params, pageName: page?.name || 'tu marca', metaContext }),
        });
      } catch {
        // Fallback transparente al motor local
      }
    }
    return clientGenerateContentIdeas({ session, ...params });
  },
  schedulePost: async (params) => {
    const session = requireSession();
    const sharedId = params.id || `local_sch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const enriched = { ...params, id: sharedId };
    const localRes = await clientSchedulePost({ session, ...enriched });
    const health = await probeBackend();
    // Evitar doble publicación en Facebook: solo encolar en servidor las plataformas no programadas nativamente en FB
    const serverPlatforms = (params.platforms || []).filter((p) => p !== 'Facebook');
    if (health.ok && session.mode === 'meta' && serverPlatforms.length > 0) {
      try {
        await backendFetch('/api/schedule/queue', {
          method: 'POST',
          body: JSON.stringify({
            ...enriched,
            platforms: serverPlatforms,
            accessToken: session.accessToken || '',
          }),
        });
      } catch {
        // Mantener copia local
      }
    }
    return localRes;
  },
  deleteScheduledPost: async (id) => {
    const session = requireSession();
    const localRes = await clientDeleteScheduledPost(session, id);
    const health = await probeBackend();
    if (health.ok) {
      try {
        await backendFetch(`/api/schedule/queue/${encodeURIComponent(id)}`, { method: 'DELETE' });
      } catch {
        // ignore
      }
    }
    return localRes;
  },
  toggleAdSet: async (id, status) => {
    const session = requireSession();
    return clientToggleAdSet(session, id, status);
  },
  duplicateAd: async (id) => {
    const session = requireSession();
    return clientDuplicateAd(session, id);
  },
  createAudience: async (params) => {
    const session = requireSession();
    return clientCreateAudience({ session, ...params });
  },
  createRule: async (params) => {
    const session = requireSession();
    const sharedId = params.id || `rule_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const enriched = { ...params, id: sharedId };
    const localRes = await clientCreateRule({ session, ...enriched });
    const health = await probeBackend();
    if (health.ok) {
      try {
        await backendFetch('/api/rules', {
          method: 'POST',
          body: JSON.stringify(enriched),
        });
      } catch {
        // ignore
      }
    }
    return localRes;
  },
  toggleRule: async (id) => {
    const session = requireSession();
    const localRes = await clientToggleRule(session, id);
    const health = await probeBackend();
    if (health.ok) {
      try {
        await backendFetch(`/api/rules/${encodeURIComponent(id)}/toggle`, { method: 'PATCH', body: '{}' });
      } catch {
        // ignore
      }
    }
    return localRes;
  },
  createCampaignWizard: async (params) => {
    const session = requireSession();
    return clientCreateCampaignWizard({ session, ...params });
  },
  evaluateRules: async (liveCampaigns = []) => {
    const session = requireSession();
    const health = await probeBackend();
    if (health.ok && session.mode === 'meta') {
      try {
        const res = await backendFetch('/api/rules/evaluate', {
          method: 'POST',
          body: JSON.stringify({ campaigns: liveCampaigns }),
        });
        if (res && typeof res.executed === 'number') return res;
      } catch {
        // Fallback local
      }
    }
    return clientEvaluateRules(session, liveCampaigns);
  },
  updateLeadStatus: async (leadId, status) => {
    const session = requireSession();
    return clientUpdateLeadStatus(session, leadId, status);
  },
  updateLeadNote: async (leadId, note) => {
    const session = requireSession();
    return clientUpdateLeadNote(session, leadId, note);
  },
  createTrigger: async (params) => {
    const session = requireSession();
    const sharedId = params.id || `trg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const enriched = { ...params, id: sharedId };
    const localRes = await clientCreateTrigger({ session, ...enriched });
    const health = await probeBackend();
    if (health.ok) {
      try {
        await backendFetch('/api/triggers', {
          method: 'POST',
          body: JSON.stringify(enriched),
        });
      } catch {
        // ignore
      }
    }
    return localRes;
  },
  deleteTrigger: async (id) => {
    const session = requireSession();
    const localRes = await clientDeleteTrigger(session, id);
    const health = await probeBackend();
    if (health.ok) {
      try {
        await backendFetch(`/api/triggers/${encodeURIComponent(id)}`, { method: 'DELETE' });
      } catch {
        // ignore
      }
    }
    return localRes;
  },
  runCommentTriggers: async (posts, triggers) => {
    const session = requireSession();
    return clientRunCommentTriggers(session, posts, triggers);
  },
  assignBusinessAsset: async (params) => {
    const session = requireSession();
    return clientAssignBusinessAsset({ session, ...params });
  },
  uploadMedia: async (file) => {
    const session = getClientSession();
    const base = resolveBackendBase();
    const dataBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado'));
      reader.readAsDataURL(file);
    });

    if (base === null) {
      if (session?.mode === 'demo') return dataBase64;
      throw new Error('Configura VITE_BACKEND_URL para subir archivos con URL pública, o pega una URL directa.');
    }

    let res;
    try {
      const token = getBackendToken();
      res = await fetch(`${base}/api/media/upload`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64,
        }),
      });
    } catch {
      if (session?.mode === 'demo') return dataBase64;
      throw new Error('No hay servidor de subida activo. Pega una URL pública o inicia el backend.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Error subiendo archivo multimedia');
    }
    return data.url;
  },
};
