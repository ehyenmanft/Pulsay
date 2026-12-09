import {
  clientAskGemini,
  clientDeletePost,
  clientEditPost,
  clientGenerateContentIdeas,
  clientGetOverview,
  clientPublishMulti,
  clientPublishPost,
  clientReplyComment,
  clientSendDm,
  clientToggleCampaign,
  clientUpdateBudget,
  completeMetaBrowserOAuthFromHash,
  getClientConfig,
  getClientSession,
  loginWithMetaToken,
  saveClientConfig,
  saveClientSession,
  startMetaBrowserOAuth,
} from './clientEngine';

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
  startMetaOAuth: () => {
    const { metaAppId } = getClientConfig();
    if (!metaAppId) {
      throw new Error('Configura primero tu Meta App ID en el botón de Configuración (⚙️).');
    }
    startMetaBrowserOAuth(metaAppId);
  },
  loginWithToken: async (token) => {
    const session = await loginWithMetaToken(token);
    return { ok: true, user: session.user };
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
    const session = getClientSession();
    if (!session) throw new Error('Sesión expirada');
    return clientGetOverview(session);
  },
  toggleCampaign: async (id, status) => {
    const session = getClientSession();
    return clientToggleCampaign(session, id, status);
  },
  updateBudget: async (id, dailyBudget) => {
    const session = getClientSession();
    return clientUpdateBudget(session, id, dailyBudget);
  },
  publishPost: async (pageId, message, imageUrl, targetPlatform) => {
    const session = getClientSession();
    return clientPublishPost(session, pageId, message, imageUrl, targetPlatform);
  },
  publishMulti: async (targets, message, imageUrl) => {
    const session = getClientSession();
    return clientPublishMulti({ session, targets, message, imageUrl });
  },
  editPost: async (postId, newMessage) => {
    const session = getClientSession();
    return clientEditPost(session, postId, newMessage);
  },
  deletePost: async (postId) => {
    const session = getClientSession();
    return clientDeletePost(session, postId);
  },
  sendDm: async (conversationId, text) => {
    const session = getClientSession();
    return clientSendDm(session, conversationId, text);
  },
  replyComment: async (commentId, replyText) => {
    const session = getClientSession();
    return clientReplyComment(session, commentId, replyText);
  },
  askGemini: async (message, history) => {
    const session = getClientSession();
    return clientAskGemini({ message, history, session });
  },
  generateContent: async (params) => {
    const session = getClientSession();
    return clientGenerateContentIdeas({ session, ...params });
  },
};
