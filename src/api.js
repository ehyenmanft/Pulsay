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
  completeMetaBrowserOAuthFromHash,
  getClientConfig,
  getClientSession,
  loginPulSayUser,
  loginWithMetaToken,
  registerPulSayUser,
  removeWhatsAppCredentials,
  saveClientConfig,
  saveClientSession,
  saveThreadsCredentials,
  saveWhatsAppCredentials,
  startMetaBrowserOAuth,
  updatePulSayProfile,
} from './clientEngine';

function requireSession() {
  const session = getClientSession();
  if (!session) throw new Error('Sesión expirada. Inicia sesión nuevamente.');
  return session;
}

export const api = {
  getConfigStatus: async () => {
    const cfg = getClientConfig();
    return {
      metaConfigured: Boolean(cfg.metaAppId),
      geminiConfigured: Boolean(cfg.geminiApiKey),
      config: cfg,
    };
  },
  saveConfig: async (patch) => {
    const cfg = saveClientConfig(patch);
    return {
      metaConfigured: Boolean(cfg.metaAppId),
      geminiConfigured: Boolean(cfg.geminiApiKey),
      config: cfg,
    };
  },
  getMe: async () => {
    const oauthSession = await completeMetaBrowserOAuthFromHash();
    if (oauthSession) return { authenticated: true, user: oauthSession.user };
    const session = getClientSession();
    if (!session) return { authenticated: false, user: null };
    return { authenticated: true, user: session.user };
  },
  startMetaOAuth: (reauthorize = false, useStandardScopes = false) => {
    const { metaAppId, metaConfigId } = getClientConfig();
    if (!metaAppId) {
      throw new Error('Falta configurar el Meta App ID en appConfig.js.');
    }
    startMetaBrowserOAuth(metaAppId, metaConfigId, reauthorize, useStandardScopes);
  },
  loginWithToken: async (token) => {
    const session = await loginWithMetaToken(token);
    return { ok: true, user: session.user };
  },
  registerAccount: async (payload) => {
    const session = await registerPulSayUser(payload);
    return { ok: true, user: session.user };
  },
  loginAccount: async (payload) => {
    const session = await loginPulSayUser(payload);
    return { ok: true, user: session.user };
  },
  updateProfile: async (patch) => {
    const session = requireSession();
    const updated = updatePulSayProfile(session, patch);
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
    return { ok: true, user: session.user };
  },
  logout: async () => {
    saveClientSession(null);
    return { ok: true };
  },
  getOverview: async () => {
    const session = requireSession();
    return clientGetOverview(session);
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
    return saveThreadsCredentials(session, creds);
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
    return clientAskGemini({ message, history, session });
  },
  generateContent: async (params) => {
    const session = requireSession();
    return clientGenerateContentIdeas({ session, ...params });
  },
  schedulePost: async (params) => {
    const session = requireSession();
    return clientSchedulePost({ session, ...params });
  },
  deleteScheduledPost: async (id) => {
    const session = requireSession();
    return clientDeleteScheduledPost(session, id);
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
    return clientCreateRule({ session, ...params });
  },
  toggleRule: async (id) => {
    const session = requireSession();
    return clientToggleRule(session, id);
  },
  createCampaignWizard: async (params) => {
    const session = requireSession();
    return clientCreateCampaignWizard({ session, ...params });
  },
  evaluateRules: async (liveCampaigns = []) => {
    const session = requireSession();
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
    return clientCreateTrigger({ session, ...params });
  },
  deleteTrigger: async (id) => {
    const session = requireSession();
    return clientDeleteTrigger(session, id);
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
    const cfg = getClientConfig();
    const base = (cfg.backendUrl || '').replace(/\/$/, '');
    const dataBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado'));
      reader.readAsDataURL(file);
    });
    let res;
    try {
      res = await fetch(`${base}/api/media/upload`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64,
        }),
      });
    } catch {
      throw new Error('No hay servidor de subida activo. Pega una URL pública o inicia el backend.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Error subiendo archivo multimedia');
    }
    return data.url;
  },
};
