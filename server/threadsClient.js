export function getThreadsConfig() {
  return {
    appId: process.env.THREADS_APP_ID || process.env.META_APP_ID || '',
    appSecret: process.env.THREADS_APP_SECRET || process.env.META_APP_SECRET || '',
    scopes: process.env.THREADS_SCOPES || 'threads_basic,threads_content_publish',
  };
}

export function buildThreadsAuthorizeUrl({ redirectUri, state, clientId, scopes }) {
  const cfg = getThreadsConfig();
  const appId = clientId || cfg.appId;
  if (!appId) {
    throw new Error('Falta configurar THREADS_APP_ID o META_APP_ID.');
  }
  const url = new URL('https://threads.net/oauth/authorize');
  url.searchParams.set('client_id', appId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('scope', scopes || cfg.scopes);
  url.searchParams.set('response_type', 'code');
  if (state) url.searchParams.set('state', state);
  return url.toString();
}

export async function exchangeThreadsCodeForToken({ code, redirectUri }) {
  const { appId, appSecret } = getThreadsConfig();
  if (!appId || !appSecret) {
    throw new Error('Faltan THREADS_APP_ID/THREADS_APP_SECRET (o META_APP_ID/META_APP_SECRET) en el servidor.');
  }
  const cleanCode = String(code || '').replace(/#_$/, '').trim();
  if (!cleanCode) {
    throw new Error('Código OAuth de Threads vacío.');
  }

  const form = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    code: cleanCode,
  });

  const shortRes = await fetch('https://graph.threads.net/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const shortData = await shortRes.json().catch(() => ({}));
  if (!shortRes.ok || shortData.error || !shortData.access_token) {
    throw new Error(shortData?.error_message || shortData?.error?.message || 'Error intercambiando código de Threads');
  }

  let threadsAccessToken = shortData.access_token;
  let expiresIn = 3600;
  let threadsUserId = String(shortData.user_id || '');

  // Extender a Long-Lived Token (60 días)
  try {
    const longUrl = new URL('https://graph.threads.net/access_token');
    longUrl.searchParams.set('grant_type', 'th_exchange_token');
    longUrl.searchParams.set('client_secret', appSecret);
    longUrl.searchParams.set('access_token', threadsAccessToken);
    const longRes = await fetch(longUrl.toString());
    const longData = await longRes.json().catch(() => ({}));
    if (longRes.ok && longData.access_token) {
      threadsAccessToken = longData.access_token;
      expiresIn = Number(longData.expires_in || 5184000);
    }
  } catch {
    // Usar token corto si falla la extensión
  }

  let profile = { id: threadsUserId, username: '', name: 'Cuenta Threads', avatar: '', biography: '' };
  try {
    const meUrl = new URL('https://graph.threads.net/v1.0/me');
    meUrl.searchParams.set('fields', 'id,username,name,threads_profile_picture_url,threads_biography');
    meUrl.searchParams.set('access_token', threadsAccessToken);
    const meRes = await fetch(meUrl.toString());
    const meData = await meRes.json().catch(() => ({}));
    if (meRes.ok && meData.id) {
      threadsUserId = String(meData.id);
      profile = {
        id: threadsUserId,
        username: meData.username || '',
        name: meData.name || (meData.username ? `@${meData.username}` : 'Cuenta Threads'),
        avatar: meData.threads_profile_picture_url || '',
        biography: meData.threads_biography || '',
      };
    }
  } catch {
    // Mantener perfil básico
  }

  return {
    threadsUserId,
    threadsAccessToken,
    expiresIn,
    profile,
  };
}

export async function publishThreadsPost({ threadsUserId, threadsAccessToken, text, imageUrl = '' }) {
  if (!threadsUserId || !threadsAccessToken) {
    throw new Error('Faltan credenciales de Threads para publicar.');
  }
  const createUrl = new URL(`https://graph.threads.net/v1.0/${threadsUserId}/threads`);
  createUrl.searchParams.set('media_type', imageUrl?.trim() ? 'IMAGE' : 'TEXT');
  if (imageUrl?.trim()) createUrl.searchParams.set('image_url', imageUrl.trim());
  createUrl.searchParams.set('text', String(text || '').trim());
  createUrl.searchParams.set('access_token', threadsAccessToken);

  const cRes = await fetch(createUrl.toString(), { method: 'POST' });
  const cData = await cRes.json().catch(() => ({}));
  if (!cRes.ok || cData.error || !cData.id) {
    throw new Error(cData?.error?.message || 'Error creando contenedor en Threads');
  }

  const pubUrl = new URL(`https://graph.threads.net/v1.0/${threadsUserId}/threads_publish`);
  pubUrl.searchParams.set('creation_id', cData.id);
  pubUrl.searchParams.set('access_token', threadsAccessToken);
  const pRes = await fetch(pubUrl.toString(), { method: 'POST' });
  const pData = await pRes.json().catch(() => ({}));
  if (!pRes.ok || pData.error) {
    throw new Error(pData?.error?.message || 'Error publicando en Threads');
  }

  return { ok: true, id: pData.id };
}
