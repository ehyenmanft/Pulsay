import { getDemoState } from './store.js';

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v22.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

async function metaFetch(endpoint, accessToken, options = {}) {
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${GRAPH_BASE}${endpoint}${endpoint.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(accessToken)}`;

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json();
  if (!res.ok || data.error) {
    const msg = data?.error?.message || `Error HTTP ${res.status} en Meta Graph API`;
    throw new Error(msg);
  }
  return data;
}

export async function fetchMetaOverview(session) {
  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    return {
      mode: 'demo',
      adAccounts: state.adAccounts,
      campaigns: state.campaigns,
      pages: state.pages,
      posts: state.posts,
      timeseries: state.timeseries,
    };
  }

  const token = session.accessToken;

  // 1. Obtener todas las cuentas publicitarias del usuario autenticado
  const adAccountsRes = await metaFetch(
    '/me/adaccounts?fields=id,name,currency,account_status,insights.date_preset(last_7d){spend,impressions,clicks,ctr,actions,action_values}',
    token
  );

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
    const roas = spend > 0 ? +(revenue / spend).toFixed(2) : 0;
    const cpa = conversions > 0 ? +(spend / conversions).toFixed(2) : 0;

    return {
      id: acc.id,
      name: acc.name || acc.id,
      currency: acc.currency || 'USD',
      status: acc.account_status === 1 ? 'ACTIVE' : 'PAUSED',
      spend,
      revenue,
      roas,
      impressions,
      clicks,
      conversions,
      cpa,
      ctr,
    };
  });

  // 2. Obtener campañas de las primeras cuentas publicitarias (máximo 5 para velocidad)
  const campaigns = [];
  for (const acc of adAccounts.slice(0, 5)) {
    try {
      const cmpRes = await metaFetch(
        `/${acc.id}/campaigns?fields=id,name,objective,status,daily_budget,insights.date_preset(last_7d){spend,impressions,clicks,ctr,actions,action_values}&limit=25`,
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
      // Continuar si una cuenta no tiene permisos de campañas
    }
  }

  // 3. Obtener Páginas de Facebook y cuentas de Instagram Business conectadas
  const pagesRes = await metaFetch(
    '/me/accounts?fields=id,name,fan_count,access_token,instagram_business_account{id,username,followers_count}',
    token
  );

  const pages = [];
  const posts = [];

  for (const pg of (pagesRes.data || []).slice(0, 5)) {
    const ig = pg.instagram_business_account;
    pages.push({
      id: pg.id,
      name: pg.name,
      platform: ig ? 'Facebook + Instagram' : 'Facebook',
      igHandle: ig ? `@${ig.username}` : '-',
      followers: (pg.fan_count || 0) + (ig?.followers_count || 0),
      reach30d: 0,
      engagementRate: 0,
    });

    try {
      const feedRes = await metaFetch(
        `/${pg.id}/posts?fields=id,message,created_time,comments.limit(5){id,from,message}&limit=5`,
        pg.access_token || token
      );
      for (const p of feedRes.data || []) {
        posts.push({
          id: p.id,
          pageId: pg.id,
          pageName: pg.name,
          platform: 'Facebook',
          message: p.message || '(Publicación multimedia)',
          createdAt: p.created_time,
          likes: 0,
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
    } catch {
      // Ignorar si falta permiso de feed en alguna página
    }
  }

  // Serie temporal agregada (últimos 7 días desde insights si hay cuentas)
  const timeseries = [];
  if (adAccounts.length > 0) {
    try {
      const dailyRes = await metaFetch(
        `/${adAccounts[0].id}/insights?date_preset=last_7d&time_increment=1&fields=date_start,spend,action_values`,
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
      // Fallback vacío si no hay datos diarios
    }
  }

  return {
    mode: 'meta',
    adAccounts,
    campaigns,
    pages,
    posts,
    timeseries,
  };
}

export async function toggleCampaignStatus(session, campaignId, nextStatus) {
  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    const cmp = state.campaigns.find((c) => c.id === campaignId);
    if (!cmp) throw new Error('Campaña no encontrada');
    cmp.status = nextStatus;
    return { ok: true, campaign: cmp };
  }

  await metaFetch(`/${campaignId}`, session.accessToken, {
    method: 'POST',
    body: { status: nextStatus },
  });
  return { ok: true, campaignId, status: nextStatus };
}

export async function updateCampaignBudget(session, campaignId, dailyBudget) {
  const numericBudget = Number(dailyBudget);
  if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
    throw new Error('El presupuesto diario debe ser mayor a 0');
  }

  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    const cmp = state.campaigns.find((c) => c.id === campaignId);
    if (!cmp) throw new Error('Campaña no encontrada');
    cmp.dailyBudget = numericBudget;
    return { ok: true, campaign: cmp };
  }

  // Meta API espera el presupuesto en centavos
  await metaFetch(`/${campaignId}`, session.accessToken, {
    method: 'POST',
    body: { daily_budget: Math.round(numericBudget * 100) },
  });
  return { ok: true, campaignId, dailyBudget: numericBudget };
}

export async function publishPagePost(session, pageId, message) {
  if (!message || !message.trim()) {
    throw new Error('El texto de la publicación no puede estar vacío');
  }

  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    const page = state.pages.find((p) => p.id === pageId) || state.pages[0];
    if (!page) throw new Error('Página no encontrada');
    const newPost = {
      id: `post_${Date.now()}`,
      pageId: page.id,
      pageName: page.name,
      platform: 'Facebook + Instagram',
      message: message.trim(),
      createdAt: new Date().toISOString(),
      likes: 0,
      commentsCount: 0,
      reach: 120,
      comments: [],
    };
    state.posts.unshift(newPost);
    return { ok: true, post: newPost };
  }

  // En Meta real, se necesita el page_access_token de esa página
  const pagesRes = await metaFetch('/me/accounts?fields=id,access_token', session.accessToken);
  const targetPage = (pagesRes.data || []).find((p) => p.id === pageId);
  const pageToken = targetPage?.access_token || session.accessToken;

  const created = await metaFetch(`/${pageId}/feed`, pageToken, {
    method: 'POST',
    body: { message: message.trim() },
  });
  return { ok: true, postId: created.id };
}

export async function replyToComment(session, commentId, replyText) {
  if (!replyText || !replyText.trim()) {
    throw new Error('La respuesta no puede estar vacía');
  }

  if (session.mode === 'demo') {
    const state = getDemoState(session.user.id);
    for (const post of state.posts) {
      const comment = post.comments.find((c) => c.id === commentId);
      if (comment) {
        comment.replied = true;
        comment.replyText = replyText.trim();
        return { ok: true, comment };
      }
    }
    throw new Error('Comentario no encontrado');
  }

  try {
    const res = await metaFetch(`/${commentId}/comments`, session.accessToken, {
      method: 'POST',
      body: { message: replyText.trim() },
    });
    return { ok: true, replyId: res.id };
  } catch {
    const res = await metaFetch(`/${commentId}/replies`, session.accessToken, {
      method: 'POST',
      body: { message: replyText.trim() },
    });
    return { ok: true, replyId: res.id };
  }
}
