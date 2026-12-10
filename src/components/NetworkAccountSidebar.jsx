import React, { useEffect, useMemo, useState } from 'react';
import {
  Globe,
  Instagram,
  Megaphone,
  MessageCircle,
  AtSign,
  ExternalLink,
  ArrowRight,
  ShieldCheck,
  X,
  Layers,
} from 'lucide-react';
import { api } from '../api';
import ActivePermissionsField from './ActivePermissionsField';

const NETWORKS = [
  { id: 'facebook', label: 'Facebook', color: '#1877F2', text: '#FFFFFF', icon: Globe },
  { id: 'instagram', label: 'Instagram', color: '#FF2A85', text: '#FFFFFF', icon: Instagram },
  { id: 'ads', label: 'Meta Ads', color: '#0866FF', text: '#FFFFFF', icon: Megaphone },
  { id: 'threads', label: 'Threads', color: '#0B0B0F', text: '#FFFFFF', icon: AtSign },
  { id: 'whatsapp', label: 'WhatsApp', color: '#25D366', text: '#0B0B0F', icon: MessageCircle },
];

function NetworkDetailContent({
  activeNet,
  setActiveNet,
  user,
  data,
  onNavigateTab,
  onRefresh,
  showToast,
  onCloseMobile,
}) {
  const [showWaForm, setShowWaForm] = useState(false);
  const [waPhoneId, setWaPhoneId] = useState('');
  const [waWabaId, setWaWabaId] = useState('');
  const [waDisplayPhone, setWaDisplayPhone] = useState('');
  const [waName, setWaName] = useState('');
  const [showThreadsForm, setShowThreadsForm] = useState(false);
  const [threadsUserId, setThreadsUserId] = useState('');
  const [threadsToken, setThreadsToken] = useState('');
  const pages = data?.pages || [];
  const igProfiles = data?.instagramProfiles || [];
  const adAccounts = data?.adAccounts || [];
  const campaigns = data?.campaigns || [];
  const waAccounts = data?.whatsappAccounts || [];
  const posts = data?.posts || [];
  const grantedPerms = data?.metaDiagnostics?.granted || [];

  const fbProfile = data?.facebookProfile || user?.facebookProfile || (
    user.mode === 'meta'
      ? {
          id: data?.userProfile?.id || user.metaId || user.id,
          name: data?.userProfile?.name || user.name,
          email: data?.userProfile?.email || user.email,
          avatar: data?.userProfile?.avatar || user.avatar,
        }
      : null
  );

  const postsByNet = useMemo(() => ({
    facebook: posts.filter((p) => (p.platform || '').toLowerCase().includes('facebook')),
    instagram: posts.filter((p) => (p.platform || '').toLowerCase().includes('instagram')),
    threads: posts.filter((p) => (p.platform || '').toLowerCase().includes('threads')),
    whatsapp: posts.filter((p) => (p.platform || '').toLowerCase().includes('whatsapp')),
  }), [posts]);

  const counts = {
    facebook: pages.length || (fbProfile ? 1 : 0),
    instagram: igProfiles.length,
    ads: adAccounts.length,
    threads: data?.threadsConnected ? Math.max(1, postsByNet.threads.length) : postsByNet.threads.length,
    whatsapp: waAccounts.length,
  };

  const currentNet = NETWORKS.find((n) => n.id === activeNet) || NETWORKS[0];

  const goToModule = (tab) => {
    onNavigateTab?.(tab);
    onCloseMobile?.();
  };

  const handleSaveWa = async (e) => {
    e.preventDefault();
    if (!waPhoneId.trim() && !waWabaId.trim()) return;
    try {
      await api.saveWhatsAppCredentials({
        phoneNumberId: waPhoneId,
        wabaId: waWabaId,
        displayPhone: waDisplayPhone,
        verifiedName: waName,
      });
      setShowWaForm(false);
      setWaPhoneId('');
      setWaWabaId('');
      setWaDisplayPhone('');
      setWaName('');
      showToast?.('Cuenta de WhatsApp Business vinculada');
      await onRefresh?.();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleRemoveWa = async () => {
    try {
      await api.removeWhatsAppCredentials();
      showToast?.('Vinculación manual de WhatsApp eliminada');
      await onRefresh?.();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleSaveThreads = async (e) => {
    e.preventDefault();
    if (!threadsToken.trim()) return;
    try {
      await api.saveThreadsCredentials({
        threadsUserId,
        threadsAccessToken: threadsToken,
      });
      setShowThreadsForm(false);
      setThreadsUserId('');
      setThreadsToken('');
      showToast?.('Cuenta de Threads vinculada correctamente');
      await onRefresh?.();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleRemoveThreads = async () => {
    try {
      await api.removeThreadsCredentials();
      showToast?.('Cuenta de Threads desvinculada');
      await onRefresh?.();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleStartThreadsOAuth = async () => {
    try {
      await api.startThreadsOAuth();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const safeStartMetaOAuth = (reauthorize = false, useStandardScopes = false) => {
    try {
      api.startMetaOAuth(reauthorize, useStandardScopes);
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b-[2.5px] border-[#0B0B0F] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#FFE600] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5 text-[#0B0B0F]" />
          </span>
          <div className="min-w-0">
            <div className="font-display text-xs font-extrabold text-slate-900 truncate">
              Cuentas por Red
            </div>
            <div className="text-[10px] font-bold text-slate-500 truncate">
              Información detallada por canal
            </div>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar panel de redes"
            className="p-1.5 rounded-lg bg-white border-2 border-[#0B0B0F] text-slate-900 xl:hidden cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Menú de selección por red */}
      <div className="p-3 border-b-2 border-[#0B0B0F]/15 space-y-1.5 shrink-0">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 px-1">
          Selecciona una red
        </div>
        <div className="grid grid-cols-2 xl:grid-cols-1 gap-1.5">
          {NETWORKS.map((net) => {
            const Icon = net.icon;
            const isActive = activeNet === net.id;
            return (
              <button
                key={net.id}
                type="button"
                onClick={() => setActiveNet(net.id)}
                style={
                  isActive
                    ? { backgroundColor: net.color, color: net.text }
                    : undefined
                }
                className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between btn-tactile cursor-pointer ${
                  isActive
                    ? 'border-2 border-[#0B0B0F] shadow-[3px_3px_0px_#0B0B0F]'
                    : 'border-2 border-transparent text-slate-700 hover:text-[#0B0B0F] hover:bg-[#FFF8D6] hover:border-[#0B0B0F]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{net.label}</span>
                </span>
                <span
                  className={`text-[10px] font-metric font-extrabold px-1.5 py-0.5 rounded border border-[#0B0B0F] ${
                    isActive ? 'bg-white text-[#0B0B0F]' : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {counts[net.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Información completa de la red seleccionada */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span
            style={{ backgroundColor: currentNet.color, color: currentNet.text }}
            className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-md border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F]"
          >
            {currentNet.label}
          </span>
          <span className="text-[10px] font-bold text-slate-500">
            {user.mode === 'meta' ? 'Datos en vivo' : 'Vista previa'}
          </span>
        </div>

        {/* 1. FACEBOOK */}
        {activeNet === 'facebook' && (
          <div className="space-y-3">
            {fbProfile && (
              <div className="rounded-xl p-3 bg-[#FFFDF5] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1877F2]">
                    Perfil Personal
                  </span>
                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#FFF8D6] border border-[#0B0B0F] text-[#0B0B0F]">
                    Solo lectura
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  {fbProfile.avatar ? (
                    <img
                      src={fbProfile.avatar}
                      alt={fbProfile.name}
                      className="w-9 h-9 rounded-full border-2 border-[#1877F2] object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#1877F2] text-white border-2 border-[#0B0B0F] flex items-center justify-center text-xs font-extrabold shrink-0">
                      FB
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 truncate">{fbProfile.name || '—'}</div>
                    <div className="text-[10px] font-metric text-slate-600 truncate">ID: {fbProfile.id || '—'}</div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-700 space-y-1 pt-1 border-t border-[#0B0B0F]/10">
                  <div className="truncate">
                    <span className="font-bold">Correo:</span> {fbProfile.email || 'Privado / no compartido'}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-600 min-w-0">
                    <ShieldCheck className="w-3 h-3 text-[#1877F2] shrink-0" />
                    <span className="shrink-0 font-bold">Permisos:</span>
                    <ActivePermissionsField
                      permissions={grantedPerms}
                      emptyText="Perfil público"
                      className="text-[10px] font-semibold text-slate-600 flex-1"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Páginas ({pages.length})
              </div>
              {pages.length === 0 ? (
                <div className="rounded-xl p-3 bg-[#FFF8D6] border-2 border-[#0B0B0F] text-[11px] text-slate-700">
                  No hay Páginas de Facebook vinculadas todavía.
                </div>
              ) : (
                pages.map((pg) => (
                  <div
                    key={pg.id}
                    className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] space-y-1.5"
                  >
                    <div className="flex items-center gap-2">
                      {pg.avatar ? (
                        <img src={pg.avatar} alt={pg.name} className="w-8 h-8 rounded-lg border-2 border-[#0B0B0F] object-cover shrink-0" />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-[#1877F2] text-white border-2 border-[#0B0B0F] flex items-center justify-center text-[10px] font-extrabold shrink-0">
                          FB
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-slate-900 truncate">{pg.name}</div>
                        <div className="text-[10px] text-slate-500 truncate">{pg.category || 'Página de Facebook'}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[10px] font-metric font-bold text-slate-800 pt-1">
                      <div className="px-2 py-1 rounded bg-[#FFFDF5] border border-[#0B0B0F]/20">
                        Seg: {(pg.followers || 0).toLocaleString('en-US')}
                      </div>
                      <div className="px-2 py-1 rounded bg-[#FFFDF5] border border-[#0B0B0F]/20">
                        Alc: {(pg.reach30d || 0).toLocaleString('en-US')}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                      <span className="font-metric truncate">ID: {pg.id}</span>
                      {pg.link && (
                        <a
                          href={pg.link}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-[#1877F2] hover:underline inline-flex items-center gap-0.5 shrink-0"
                        >
                          Abrir <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] text-[11px] space-y-1">
              <div className="font-extrabold text-slate-900">Publicaciones en Facebook</div>
              <div className="font-metric text-slate-700">
                {postsByNet.facebook.length} posts ·{' '}
                {postsByNet.facebook.reduce((s, p) => s + (p.likes || 0), 0)} likes ·{' '}
                {postsByNet.facebook.reduce((s, p) => s + (p.commentsCount || 0), 0)} com
              </div>
            </div>
          </div>
        )}

        {/* 2. INSTAGRAM */}
        {activeNet === 'instagram' && (
          <div className="space-y-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Cuentas Instagram ({igProfiles.length})
            </div>
            {igProfiles.length === 0 ? (
              <div className="rounded-xl p-3 bg-[#FFF8D6] border-2 border-[#0B0B0F] text-[11px] text-slate-700">
                No hay cuentas de Instagram Business conectadas todavía.
              </div>
            ) : (
              igProfiles.map((ig) => (
                <div
                  key={ig.id}
                  className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] space-y-2"
                >
                  <div className="flex items-center gap-2.5">
                    {ig.avatar ? (
                      <img src={ig.avatar} alt={ig.username} className="w-9 h-9 rounded-full border-2 border-[#FF2A85] object-cover shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#FF2A85] text-white border-2 border-[#0B0B0F] flex items-center justify-center text-xs font-extrabold shrink-0">
                        IG
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {ig.username ? `@${ig.username}` : ig.name}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">{ig.name}</div>
                    </div>
                  </div>
                  {ig.biography && (
                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">{ig.biography}</p>
                  )}
                  <div className="grid grid-cols-3 gap-1 text-[10px] font-metric font-bold text-slate-800">
                    <div className="px-1.5 py-1 rounded bg-[#FFFDF5] border border-[#0B0B0F]/20 text-center">
                      <div>{(ig.followers || 0).toLocaleString('en-US')}</div>
                      <div className="text-[9px] text-slate-500 font-sans">Seg.</div>
                    </div>
                    <div className="px-1.5 py-1 rounded bg-[#FFFDF5] border border-[#0B0B0F]/20 text-center">
                      <div>{(ig.follows || 0).toLocaleString('en-US')}</div>
                      <div className="text-[9px] text-slate-500 font-sans">Sig.</div>
                    </div>
                    <div className="px-1.5 py-1 rounded bg-[#FFFDF5] border border-[#0B0B0F]/20 text-center">
                      <div>{(ig.mediaCount || 0).toLocaleString('en-US')}</div>
                      <div className="text-[9px] text-slate-500 font-sans">Posts</div>
                    </div>
                  </div>
                  <div className="text-[10px] font-metric text-slate-500 truncate">ID: {ig.id}</div>
                </div>
              ))
            )}
            <div className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] text-[11px] space-y-1">
              <div className="font-extrabold text-slate-900">Publicaciones en Instagram</div>
              <div className="font-metric text-slate-700">
                {postsByNet.instagram.length} posts ·{' '}
                {postsByNet.instagram.reduce((s, p) => s + (p.likes || 0), 0)} likes ·{' '}
                {postsByNet.instagram.reduce((s, p) => s + (p.commentsCount || 0), 0)} com
              </div>
            </div>
          </div>
        )}

        {/* 3. META ADS */}
        {activeNet === 'ads' && (
          <div className="space-y-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Cuentas Publicitarias ({adAccounts.length})
            </div>
            {adAccounts.length === 0 ? (
              <div className="rounded-xl p-3 bg-[#FFF8D6] border-2 border-[#0B0B0F] text-[11px] text-slate-700">
                No hay cuentas de Meta Ads vinculadas todavía.
              </div>
            ) : (
              adAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">{acc.name}</div>
                      <div className="text-[10px] font-metric text-slate-500 truncate">{acc.id}</div>
                    </div>
                    <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#0866FF] text-white border border-[#0B0B0F] shrink-0">
                      {acc.currency || 'USD'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-metric font-bold text-slate-800">
                    <div className="px-2 py-1 rounded bg-[#FFFDF5] border border-[#0B0B0F]/20">
                      Gasto: ${(acc.spend || 0).toLocaleString('en-US')}
                    </div>
                    <div className="px-2 py-1 rounded bg-[#FFFDF5] border border-[#0B0B0F]/20">
                      ROAS: {acc.roas || 0}x
                    </div>
                    <div className="px-2 py-1 rounded bg-[#FFFDF5] border border-[#0B0B0F]/20">
                      Clics: {(acc.clicks || 0).toLocaleString('en-US')}
                    </div>
                    <div className="px-2 py-1 rounded bg-[#FFFDF5] border border-[#0B0B0F]/20">
                      Conv: {acc.conversions || 0}
                    </div>
                  </div>
                </div>
              ))
            )}
            <div className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] text-[11px] space-y-1">
              <div className="font-extrabold text-slate-900">Campañas</div>
              <div className="font-metric text-slate-700">
                {campaigns.length} totales · {campaigns.filter((c) => c.status === 'ACTIVE').length} activas
              </div>
            </div>
          </div>
        )}

        {/* 4. THREADS */}
        {activeNet === 'threads' && (
          <div className="space-y-3">
            <div className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-slate-900">Actividad en Threads</div>
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border border-[#0B0B0F] ${data?.threadsConnected ? 'bg-[#B8FF00] text-[#0B0B0F]' : 'bg-[#FFE600] text-[#0B0B0F]'}`}>
                  {data?.threadsConnected ? 'Conectado' : 'Sin vincular'}
                </span>
              </div>

              {data?.threadsConnected && data?.threadsProfile && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#0B0B0F]/10">
                  <div className="flex items-center gap-2 min-w-0">
                    {data.threadsProfile.avatar ? (
                      <img src={data.threadsProfile.avatar} alt={data.threadsProfile.username || 'Threads'} className="w-8 h-8 rounded-full border-2 border-[#0B0B0F] object-cover shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#0B0B0F] text-white flex items-center justify-center text-[10px] font-extrabold shrink-0">
                        @
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {data.threadsProfile.username ? `@${data.threadsProfile.username}` : data.threadsProfile.name}
                      </div>
                      <div className="text-[10px] font-metric text-slate-500 truncate">
                        ID: {data.threadsProfile.id || '—'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveThreads}
                    className="text-[10px] font-bold text-[#FF2A85] hover:underline shrink-0 cursor-pointer"
                  >
                    Desvincular
                  </button>
                </div>
              )}

              <div className="font-metric text-[11px] text-slate-700">
                {postsByNet.threads.length} publicaciones ·{' '}
                {postsByNet.threads.reduce((s, p) => s + (p.likes || 0), 0)} likes ·{' '}
                {postsByNet.threads.reduce((s, p) => s + (p.reach || 0), 0).toLocaleString('en-US')} alc.
              </div>
            </div>

            <div className="rounded-xl p-3 bg-[#FFFDF5] border-2 border-[#0B0B0F] space-y-2">
              <button
                type="button"
                onClick={handleStartThreadsOAuth}
                className="w-full py-2 px-2.5 rounded-xl bg-[#0B0B0F] text-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-[11px] font-extrabold btn-tactile cursor-pointer"
              >
                {data?.threadsConnected ? 'Reconectar Threads en 1 clic' : 'Conectar Threads con Meta (1 clic)'}
              </button>
              <p className="text-[10px] text-slate-600 leading-snug">
                Autoriza Threads OAuth 2.0 en 1 clic (requiere backend activo) o conecta pegando tu Access Token.
              </p>
              <button
                type="button"
                onClick={() => setShowThreadsForm((v) => !v)}
                className="w-full py-1.5 px-2.5 rounded-xl bg-white border-2 border-[#0B0B0F] text-[11px] font-bold text-slate-900 hover:bg-[#FFF8D6] cursor-pointer"
              >
                {showThreadsForm ? 'Cerrar configuración manual' : '¿Ya tienes tu Token? Conectar manualmente'}
              </button>
              {showThreadsForm && (
                <form onSubmit={handleSaveThreads} className="space-y-2 pt-1">
                  <p className="text-[10px] text-slate-600 leading-snug">
                    Pega tu Threads Access Token; el Threads User ID se autodetectará si lo dejas vacío.
                  </p>
                  <input
                    type="password"
                    required
                    value={threadsToken}
                    onChange={(e) => setThreadsToken(e.target.value)}
                    placeholder="Threads Access Token *"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] text-slate-900"
                  />
                  <input
                    type="text"
                    value={threadsUserId}
                    onChange={(e) => setThreadsUserId(e.target.value)}
                    placeholder="Threads User ID (opcional, se autodetecta)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] text-slate-900"
                  />
                  <button
                    type="submit"
                    className="w-full py-1.5 px-2.5 rounded-lg pop-btn-primary text-[11px] cursor-pointer"
                  >
                    Guardar Threads
                  </button>
                </form>
              )}
            </div>

            {postsByNet.threads.length === 0 ? (
              <div className="rounded-xl p-3 bg-[#FFF8D6] border-2 border-[#0B0B0F] text-[11px] text-slate-700">
                Aún no hay publicaciones registradas en Threads.
              </div>
            ) : (
              postsByNet.threads.slice(0, 4).map((p) => (
                <div key={p.id} className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] text-[11px] space-y-1">
                  <div className="font-bold text-slate-900 truncate">{p.pageName}</div>
                  <p className="text-slate-600 line-clamp-2">{p.message || 'Publicación multimedia'}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* 5. WHATSAPP */}
        {activeNet === 'whatsapp' && (
          <div className="space-y-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Cuentas WhatsApp Business ({waAccounts.length})
            </div>
            {waAccounts.length === 0 ? (
              <div className="rounded-xl p-3 bg-[#FFF8D6] border-2 border-[#0B0B0F] text-[11px] text-slate-800 space-y-1">
                <div className="font-extrabold">Aún no has conectado tu WhatsApp</div>
                <p className="text-slate-600 leading-snug">
                  Conecta tu número de WhatsApp Business para enviar mensajes y difusiones directo desde PulSay, sin complicarte en Business Manager.
                </p>
              </div>
            ) : (
              waAccounts.map((wa) => (
                <div
                  key={wa.id}
                  className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">{wa.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{wa.businessName || 'WhatsApp Business'}</div>
                    </div>
                    <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#25D366]/20 text-[#0B0B0F] border border-[#0B0B0F] shrink-0">
                      {wa.manual ? 'Manual' : 'Conectado'}
                    </span>
                  </div>
                  {(wa.phones || []).length > 0 && (
                    <div className="space-y-1 pt-1 border-t border-[#0B0B0F]/10">
                      {wa.phones.map((ph, i) => (
                        <div key={i} className="text-[11px] flex items-center justify-between gap-2">
                          <span className="font-metric font-bold text-slate-800">{ph.display_phone_number}</span>
                          {ph.quality_rating && (
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#B8FF00] text-[#0B0B0F] border border-[#0B0B0F]">
                              {ph.quality_rating === 'GREEN' ? 'Calidad Alta' : ph.quality_rating === 'CONNECTED' ? 'Activo' : ph.quality_rating}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => goToModule('organic')}
                      className="text-[10px] font-extrabold text-[#0866FF] hover:underline cursor-pointer"
                    >
                      Enviar difusión →
                    </button>
                    {wa.manual && (
                      <button
                        type="button"
                        onClick={handleRemoveWa}
                        className="text-[10px] font-bold text-[#FF2A85] hover:underline cursor-pointer"
                      >
                        Desvincular
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}

            {/* Conectar WhatsApp Business desde PulSay */}
            <div className="rounded-xl p-3 bg-[#FFFDF5] border-2 border-[#0B0B0F] space-y-2">
              <button
                type="button"
                onClick={() => safeStartMetaOAuth(true, true)}
                className="w-full py-2 px-2.5 rounded-xl bg-[#25D366] text-[#0B0B0F] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-[11px] font-extrabold btn-tactile cursor-pointer"
              >
                Conectar WhatsApp con Meta
              </button>
              <p className="text-[10px] text-slate-600 leading-snug">
                Se abrirá Meta para que elijas tu empresa y tu número de WhatsApp en 1 clic.
              </p>
              <button
                type="button"
                onClick={() => setShowWaForm((v) => !v)}
                className="w-full py-1.5 px-2.5 rounded-xl bg-white border-2 border-[#0B0B0F] text-[11px] font-bold text-slate-900 hover:bg-[#FFF8D6] cursor-pointer"
              >
                {showWaForm ? 'Cerrar conexión manual' : '¿Ya tienes tus IDs? Conectar manualmente'}
              </button>
              {showWaForm && (
                <form onSubmit={handleSaveWa} className="space-y-2 pt-1">
                  <p className="text-[10px] text-slate-500 leading-snug">
                    Copia estos datos desde Meta Business Suite → Cuentas de WhatsApp → Configuración de la API.
                  </p>
                  <input
                    type="text"
                    required
                    value={waPhoneId}
                    onChange={(e) => setWaPhoneId(e.target.value)}
                    placeholder="ID del número (Phone Number ID) *"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] text-slate-900"
                  />
                  <input
                    type="text"
                    value={waWabaId}
                    onChange={(e) => setWaWabaId(e.target.value)}
                    placeholder="ID de cuenta WhatsApp (WABA ID, opcional)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] text-slate-900"
                  />
                  <input
                    type="text"
                    value={waDisplayPhone}
                    onChange={(e) => setWaDisplayPhone(e.target.value)}
                    placeholder="Tu número con código de país (ej. +52 55...)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] text-slate-900"
                  />
                  <input
                    type="text"
                    value={waName}
                    onChange={(e) => setWaName(e.target.value)}
                    placeholder="Nombre de tu negocio (opcional)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] text-slate-900"
                  />
                  <button
                    type="submit"
                    className="w-full py-1.5 px-2.5 rounded-lg pop-btn-primary text-[11px] cursor-pointer"
                  >
                    Guardar mi WhatsApp
                  </button>
                </form>
              )}
            </div>

            <div className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] text-[11px] space-y-1">
              <div className="font-extrabold text-slate-900">Difusiones WhatsApp</div>
              <div className="font-metric text-slate-700">{postsByNet.whatsapp.length} envíos registrados</div>
            </div>
          </div>
        )}
      </div>

      {/* Footer de acción rápida */}
      <div className="p-3 safe-bottom border-t-[2.5px] border-[#0B0B0F] space-y-2 bg-[#FFFDF5] shrink-0">
        <button
          type="button"
          onClick={() => goToModule(activeNet === 'ads' ? 'campaigns' : 'organic')}
          className="w-full py-2 px-3 rounded-xl pop-btn-primary text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
        >
          <span>Abrir {currentNet.label}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        {user.mode !== 'meta' && (
          <button
            type="button"
            onClick={() => api.startMetaOAuth(true, false)}
            className="w-full py-2 px-3 rounded-xl pop-btn-meta text-xs flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
          >
            Conectar con Meta
          </button>
        )}
      </div>
    </div>
  );
}

export default function NetworkAccountSidebar({
  user,
  data,
  selectedNetwork,
  onNavigateTab,
  onRefresh,
  showToast,
  mobileOpen,
  onCloseMobile,
}) {
  const [activeNet, setActiveNet] = useState(selectedNetwork || 'facebook');

  useEffect(() => {
    if (selectedNetwork) {
      setActiveNet(selectedNetwork);
    }
  }, [selectedNetwork]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Barra lateral derecha fija (Desktop xl+) */}
      <aside
        aria-label="Menú de cuenta por red"
        className="hidden xl:flex flex-col w-64 2xl:w-72 sticky top-0 h-[100dvh] bg-white border-l-[2.5px] border-[#0B0B0F] shrink-0"
      >
        <NetworkDetailContent
          activeNet={activeNet}
          setActiveNet={setActiveNet}
          user={user}
          data={data}
          onNavigateTab={onNavigateTab}
          onRefresh={onRefresh}
          showToast={showToast}
        />
      </aside>

      {/* Drawer derecho para pantallas < xl */}
      {mobileOpen && (
        <div
          className="xl:hidden fixed inset-0 z-[60] flex justify-end bg-black/45"
          onClick={onCloseMobile}
        >
          <div
            className="w-80 max-w-[90vw] h-full bg-white border-l-[2.5px] border-[#0B0B0F] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <NetworkDetailContent
              activeNet={activeNet}
              setActiveNet={setActiveNet}
              user={user}
              data={data}
              onNavigateTab={onNavigateTab}
              onRefresh={onRefresh}
              showToast={showToast}
              onCloseMobile={onCloseMobile}
            />
          </div>
        </div>
      )}
    </>
  );
}
