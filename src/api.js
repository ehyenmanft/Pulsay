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
    const session = getClientSession();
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
  publishPost: async (pageId, message, imageUrl, targetPlatform, options) => {
    const session = getClientSession();
    return clientPublishPost(session, pageId, message, imageUrl, targetPlatform, options);
  },
  publishMulti: async (targets, message, imageUrl, extra = {}) => {
    const session = getClientSession();
    return clientPublishMulti({ session, targets, message, imageUrl, ...extra });
  },
  saveThreadsCredentials: async (creds) => {
    const session = getClientSession();
    return saveThreadsCredentials(session, creds);
  },
  saveWhatsAppCredentials: async (creds) => {
    const session = getClientSession();
    return saveWhatsAppCredentials(session, creds);
  },
  removeWhatsAppCredentials: async () => {
    const session = getClientSession();
    return removeWhatsAppCredentials(session);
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
  schedulePost: async (params) => {
    const session = getClientSession();
    return clientSchedulePost({ session, ...params });
  },
  deleteScheduledPost: async (id) => {
    const session = getClientSession();
    return clientDeleteScheduledPost(session, id);
  },
  toggleAdSet: async (id, status) => {
    const session = getClientSession();
    return clientToggleAdSet(session, id, status);
  },
  duplicateAd: async (id) => {
    const session = getClientSession();
    return clientDuplicateAd(session, id);
  },
  createAudience: async (params) => {
    const session = getClientSession();
    return clientCreateAudience({ session, ...params });
  },
  createRule: async (params) => {
    const session = getClientSession();
    return clientCreateRule({ session, ...params });
  },
  toggleRule: async (id) => {
    const session = getClientSession();
    return clientToggleRule(session, id);
  },
  createCampaignWizard: async (params) => {
    const session = getClientSession();
    return clientCreateCampaignWizard({ session, ...params });
  },
  evaluateRules: async (liveCampaigns = []) => {
    const session = getClientSession();
    return clientEvaluateRules(session, liveCampaigns);
  },
  updateLeadStatus: async (leadId, status) => {
    const session = getClientSession();
    return clientUpdateLeadStatus(session, leadId, status);
  },
  updateLeadNote: async (leadId, note) => {
    const session = getClientSession();
    return clientUpdateLeadNote(session, leadId, note);
  },
  createTrigger: async (params) => {
    const session = getClientSession();
    return clientCreateTrigger({ session, ...params });
  },
  deleteTrigger: async (id) => {
    const session = getClientSession();
    return clientDeleteTrigger(session, id);
  },
  runCommentTriggers: async (posts, triggers) => {
    const session = getClientSession();
    return clientRunCommentTriggers(session, posts, triggers);
  },
  assignBusinessAsset: async (params) => {
    const session = getClientSession();
    return clientAssignBusinessAsset({ session, ...params });
  },
};
