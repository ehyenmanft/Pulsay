import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCheck,
  ExternalLink,
  MessageSquare,
  Send,
  Settings,
  X,
} from 'lucide-react';

function FacebookLogo({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M14.5 13.5h2.7l.4-3.1h-3.1V8.4c0-.9.3-1.5 1.6-1.5h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H8.4v3.1h2.7V22h3.4v-8.5z" />
    </svg>
  );
}

function InstagramLogo({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ThreadsLogo({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12a7 7 0 1 0-2.5 5.4" />
      <path d="M15.5 12.2c0 2.1-1.3 3.3-3.3 3.3-1.8 0-3-1.1-3-2.7 0-1.7 1.3-2.8 3.2-2.8 1.2 0 2.2.3 3 .8" />
      <path d="M15.5 12.2V10c0-2.2-1.4-3.5-3.6-3.5-1.4 0-2.7.5-3.5 1.3" />
      <path d="M15.5 12.2c0 2.3 1.1 3.3 2.4 3.3 1.2 0 2.1-1.2 2.1-3.5" />
    </svg>
  );
}

function WhatsAppLogo({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2.2a9.6 9.6 0 0 0-8.3 14.4L2.4 21.8l5.3-1.3A9.6 9.6 0 1 0 12 2.2zm0 17.5a7.8 7.8 0 0 1-4-.1l-.3-.2-3.1.8.8-3-.2-.3a7.9 7.9 0 1 1 6.8 3.8zm4.3-5.9c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.8.9-.1.2-.3.2-.5.1a6.4 6.4 0 0 1-1.9-1.2 7.1 7.1 0 0 1-1.3-1.6c-.1-.2 0-.4.1-.5l.4-.5.2-.4c.1-.1 0-.3 0-.4s-.6-1.4-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.1-.3-.2-.5-.3z" />
    </svg>
  );
}

function MetaAdsLogo({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 16.5C4.2 16.5 3 14.8 3 12.6 3 9.7 5 7 7.6 7c2 0 3.3 1.7 4.4 4.1 1.1-2.4 2.4-4.1 4.4-4.1C19 7 21 9.7 21 12.6c0 2.2-1.2 3.9-3.5 3.9-1.9 0-3.3-1.4-5.5-5-2.2 3.6-3.6 5-5.5 5z" />
    </svg>
  );
}

const NETWORK_SPECS = [
  { id: 'facebook', label: 'Facebook', color: '#1877F2', text: '#FFFFFF', badgeBg: '#FFE600', badgeText: '#0B0B0F', Logo: FacebookLogo },
  { id: 'instagram', label: 'Instagram', color: '#FF2A85', text: '#FFFFFF', badgeBg: '#FFE600', badgeText: '#0B0B0F', Logo: InstagramLogo },
  { id: 'threads', label: 'Threads', color: '#0B0B0F', text: '#FFFFFF', badgeBg: '#00D4FF', badgeText: '#0B0B0F', Logo: ThreadsLogo },
  { id: 'whatsapp', label: 'WhatsApp', color: '#25D366', text: '#0B0B0F', badgeBg: '#FF2A85', badgeText: '#FFFFFF', Logo: WhatsAppLogo },
  { id: 'ads', label: 'Meta Ads', color: '#0866FF', text: '#FFFFFF', badgeBg: '#B8FF00', badgeText: '#0B0B0F', Logo: MetaAdsLogo },
];

function formatShortTime(iso) {
  if (!iso) return 'Reciente';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return String(iso);
  const diffMin = Math.round((Date.now() - ts) / 60000);
  if (diffMin >= 0 && diffMin < 60) return `Hace ${Math.max(1, diffMin)}m`;
  if (diffMin >= 60 && diffMin < 1440) return `Hace ${Math.round(diffMin / 60)}h`;
  return new Date(ts).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
}

export default function NetworkNotifiersBar({
  userId,
  data,
  webhookEvents = [],
  onOpenConversation,
  onOpenPosts,
  onOpenLeads,
  onOpenCampaigns,
  onOpenNetworkConfig,
  onQuickReplyDm,
  onQuickReplyComment,
}) {
  const [openNetId, setOpenNetId] = useState(null);
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'messages' | 'activity'
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState({});
  const barRef = useRef(null);
  const btnRefs = useRef({});

  const seenKey = `pulsay_seen_notifs_v1_${userId || 'anon'}`;
  const [seenIds, setSeenIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(`pulsay_seen_notifs_v1_${userId || 'anon'}`) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      setSeenIds(JSON.parse(localStorage.getItem(seenKey) || '[]'));
    } catch {
      setSeenIds([]);
    }
  }, [seenKey]);

  const markSeen = (uids = []) => {
    if (!uids.length) return;
    setSeenIds((prev) => {
      const merged = Array.from(new Set([...prev, ...uids])).slice(-300);
      try {
        localStorage.setItem(seenKey, JSON.stringify(merged));
      } catch {
        // ignore
      }
      return merged;
    });
  };

  const itemsByNetwork = useMemo(() => {
    const map = { facebook: [], instagram: [], threads: [], whatsapp: [], ads: [] };
    const conversations = data?.conversations || [];
    const posts = data?.posts || [];
    const scheduledPosts = data?.scheduledPosts || [];
    const leads = data?.leads || [];
    const ads = data?.ads || [];
    const accountHealth = data?.accountHealth || [];
    const rules = data?.rules || [];

    // 1. Conversaciones DM por red
    for (const conv of conversations) {
      const plat = (conv.platform || '').toLowerCase();
      const net = plat.includes('instagram')
        ? 'instagram'
        : plat.includes('whatsapp')
          ? 'whatsapp'
          : plat.includes('threads')
            ? 'threads'
            : 'facebook';
      const lastMsg = conv.messages?.[conv.messages.length - 1];
      map[net].push({
        uid: `conv_${conv.id}_${lastMsg?.id || conv.updatedAt || ''}`,
        network: net,
        category: 'messages',
        kind: 'dm',
        isUnread: Boolean(conv.unread),
        title: conv.participantName || 'Contacto',
        subtitle: `${conv.pageName || 'Cuenta'} · ${conv.platform}`,
        preview: lastMsg?.text || 'Conversación activa',
        time: formatShortTime(conv.updatedAt || lastMsg?.createdAt),
        conv,
      });
    }

    // 2. Comentarios y publicaciones por red
    for (const post of posts) {
      const plat = (post.platform || '').toLowerCase();
      const net = plat.includes('whatsapp')
        ? 'whatsapp'
        : plat.includes('threads')
          ? 'threads'
          : plat.includes('instagram')
            ? 'instagram'
            : 'facebook';

      for (const c of post.comments || []) {
        map[net].push({
          uid: `cmt_${c.id}_${c.replied ? '1' : '0'}`,
          network: net,
          category: 'messages',
          kind: 'comment',
          isUnread: !c.replied,
          title: `Comentario de ${c.author || 'Usuario'}`,
          subtitle: `${post.pageName} · ${post.platform}`,
          preview: c.text || '',
          time: c.replied ? 'Respondido' : 'Pendiente',
          comment: c,
          post,
        });
      }

      map[net].push({
        uid: `post_${post.id}`,
        network: net,
        category: 'activity',
        kind: 'post',
        isUnread: false,
        title: `Publicación en ${post.pageName}`,
        subtitle: `${post.likes || 0} likes · ${post.commentsCount || 0} com · ${(post.reach || 0).toLocaleString('en-US')} alc.`,
        preview: post.message || 'Publicación multimedia',
        time: formatShortTime(post.createdAt),
        post,
      });
    }

    // 3. Programaciones futuras por red
    for (const sch of scheduledPosts) {
      for (const platName of sch.platforms || []) {
        const lower = String(platName).toLowerCase();
        const net = lower.includes('instagram')
          ? 'instagram'
          : lower.includes('threads')
            ? 'threads'
            : lower.includes('whatsapp')
              ? 'whatsapp'
              : 'facebook';
        map[net].push({
          uid: `sch_${sch.id}_${net}`,
          network: net,
          category: 'activity',
          kind: 'scheduled',
          isUnread: false,
          title: `Programado en ${sch.pageName}`,
          subtitle: `${platName} · ${String(sch.scheduledFor || '').replace('T', ' ')}`,
          preview: sch.message || '',
          time: sch.status || 'PROGRAMADO',
          scheduled: sch,
        });
      }
    }

    // 4. Leads para WhatsApp (contacto directo) y Meta Ads (rendimiento)
    for (const lead of leads) {
      const isNew = lead.status === 'Nuevo';
      if (lead.phone) {
        map.whatsapp.push({
          uid: `wa_lead_${lead.id}`,
          network: 'whatsapp',
          category: 'messages',
          kind: 'lead',
          isUnread: isNew,
          title: `Prospecto listo para WhatsApp: ${lead.name}`,
          subtitle: `${lead.phone} · ${lead.campaignName}`,
          preview: lead.note || `Estado actual: ${lead.status}. Toca para abrir chat en WhatsApp.`,
          time: formatShortTime(lead.createdAt),
          lead,
        });
      }
      map.ads.push({
        uid: `ads_lead_${lead.id}_${lead.status}`,
        network: 'ads',
        category: 'messages',
        kind: 'lead',
        isUnread: isNew,
        title: `Nuevo Lead: ${lead.name}`,
        subtitle: `${lead.campaignName} · ${lead.status}`,
        preview: `${lead.email || 'Sin correo'} · ${lead.phone || 'Sin teléfono'}`,
        time: formatShortTime(lead.createdAt),
        lead,
      });
    }

    // 5. Alertas de Meta Ads (rechazos, fatiga creativa, salud, reglas)
    for (const ad of ads) {
      const rejected = ad.status === 'DISAPPROVED';
      const fatigued = ad.frequency >= 3.2 && ad.ctr < 2.2;
      if (rejected || fatigued) {
        map.ads.push({
          uid: `ad_alert_${ad.id}_${ad.status}`,
          network: 'ads',
          category: 'activity',
          kind: 'ad_alert',
          isUnread: rejected,
          title: rejected ? `Anuncio rechazado: ${ad.name}` : `Fatiga creativa: ${ad.name}`,
          subtitle: rejected ? 'Requiere revisión de políticas' : `Frecuencia ${ad.frequency}x · CTR ${ad.ctr}%`,
          preview: rejected ? (ad.rejectedReason || 'Anuncio desaprobado por Meta.') : 'Conviene duplicar o renovar creatividad.',
          time: rejected ? 'Alerta' : 'Optimizar',
          ad,
        });
      }
    }

    for (const h of accountHealth) {
      if (h.rejectedAds > 0 || h.pixelStatus === 'ALERTA') {
        map.ads.push({
          uid: `health_${h.accountId}`,
          network: 'ads',
          category: 'activity',
          kind: 'health',
          isUnread: h.rejectedAds > 0,
          title: `Salud de cuenta: ${h.accountName}`,
          subtitle: `Píxel ${h.pixelStatus} · ${h.events24h} eventos 24h`,
          preview: `Gasto $${h.currentSpend.toLocaleString('en-US')} / Límite $${h.spendCap.toLocaleString('en-US')} · Saldo $${h.balanceDue}`,
          time: 'En vivo',
          health: h,
        });
      }
    }

    for (const r of rules.filter((item) => item.active)) {
      map.ads.push({
        uid: `rule_${r.id}`,
        network: 'ads',
        category: 'activity',
        kind: 'rule',
        isUnread: false,
        title: `Regla activa: ${r.name}`,
        subtitle: `Si ${String(r.metric || '').toUpperCase()} ${r.operator} ${r.threshold}`,
        preview: `Última ejecución: ${r.lastTriggered || 'Pendiente'}`,
        time: 'Auto',
        rule: r,
      });
    }

    // 6. Eventos en vivo recibidos por Webhook de Meta (formateados en español legible)
    for (const wh of webhookEvents) {
      const firstEntry = Array.isArray(wh.entry) ? wh.entry[0] : wh.entry;
      const firstChange = Array.isArray(firstEntry?.changes) ? firstEntry.changes[0] : null;
      const firstMsg = Array.isArray(firstEntry?.messaging) ? firstEntry.messaging[0] : null;
      const val = firstChange?.value || {};
      const fromName = val?.from?.name || val?.from?.username || firstMsg?.sender?.id || '';

      // Omitir eventos sintéticos de prueba de Meta Developers ("Test Page" / id "0")
      if (String(firstEntry?.id || '') === '0' && /test page/i.test(String(fromName))) {
        continue;
      }

      const obj = String(wh.object || '').toLowerCase();
      const net = obj.includes('whatsapp')
        ? 'whatsapp'
        : obj.includes('instagram')
          ? 'instagram'
          : obj.includes('threads')
            ? 'threads'
            : 'facebook';

      const field = String(firstChange?.field || (firstMsg ? 'messages' : obj || 'actividad')).toLowerCase();
      let title = `Actividad en ${NETWORK_SPECS.find((s) => s.id === net)?.label || net}`;
      let preview = 'Nuevo evento recibido en tiempo real.';

      if (firstMsg?.message?.text) {
        title = `Nuevo mensaje directo`;
        preview = String(firstMsg.message.text).slice(0, 160);
      } else if (field === 'feed' && val?.item === 'comment') {
        title = `Nuevo comentario${fromName ? ` de ${fromName}` : ''}`;
        preview = String(val?.message || 'Comentario recibido en tu página.').slice(0, 160);
      } else if (field === 'feed') {
        title = `Actividad en ${fromName || 'tu Página de Facebook'}`;
        preview = String(val?.message || `Evento de publicación (${val?.verb || 'actualizado'}).`).slice(0, 160);
      } else if (field === 'comments') {
        title = `Nuevo comentario en Instagram${fromName ? ` (@${fromName})` : ''}`;
        preview = String(val?.text || val?.message || 'Comentario recibido en Instagram.').slice(0, 160);
      } else if (field === 'messages') {
        title = `Nuevo mensaje en ${NETWORK_SPECS.find((s) => s.id === net)?.label || net}`;
        preview = String(val?.text || val?.message?.text || 'Nuevo mensaje entrante.').slice(0, 160);
      } else if (val?.message || val?.text) {
        preview = String(val.message || val.text).slice(0, 160);
      }

      map[net].unshift({
        uid: `wh_${wh.id}`,
        network: net,
        category: field === 'messages' || Boolean(firstMsg) ? 'messages' : 'activity',
        kind: 'webhook',
        isUnread: true,
        title,
        subtitle: `En vivo · ${formatShortTime(wh.receivedAt)}`,
        preview,
        time: formatShortTime(wh.receivedAt),
        webhook: wh,
      });
    }

    // Ordenar colocando no leídos arriba dentro de cada red
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => Number(b.isUnread) - Number(a.isUnread));
    }
    return map;
  }, [data, webhookEvents]);

  const unreadCounts = useMemo(() => {
    const out = {};
    for (const spec of NETWORK_SPECS) {
      out[spec.id] = (itemsByNetwork[spec.id] || []).filter(
        (item) => item.isUnread && !seenIds.includes(item.uid)
      ).length;
    }
    return out;
  }, [itemsByNetwork, seenIds]);

  const updatePopoverPosition = (netId) => {
    if (typeof window === 'undefined' || !netId) return;
    const anchor = btnRefs.current[netId];
    const rect = anchor?.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const top = rect ? Math.min(rect.bottom + 8, vh - 220) : 64;

    if (vw < 640) {
      setPopoverStyle({
        position: 'fixed',
        top,
        left: 12,
        right: 12,
        maxHeight: Math.max(260, vh - top - 16),
      });
    } else {
      const width = Math.min(390, vw - 24);
      const desiredLeft = rect ? rect.left + rect.width / 2 - width / 2 : 16;
      const left = Math.max(12, Math.min(desiredLeft, vw - width - 12));
      setPopoverStyle({
        position: 'fixed',
        top,
        left,
        width,
        maxHeight: Math.max(280, vh - top - 16),
      });
    }
  };

  useEffect(() => {
    if (!openNetId) return;
    updatePopoverPosition(openNetId);
    const onResize = () => updatePopoverPosition(openNetId);
    const onOutside = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) {
        setOpenNetId(null);
        setSelectedItemId(null);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpenNetId(null);
        setSelectedItemId(null);
      }
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [openNetId]);

  const openNetwork = (netId) => {
    if (openNetId === netId) {
      setOpenNetId(null);
      setSelectedItemId(null);
      return;
    }
    setOpenNetId(netId);
    setFilterTab('all');
    setSelectedItemId(null);
    setReplyText('');
  };

  const activeSpec = NETWORK_SPECS.find((n) => n.id === openNetId) || null;
  const activeItems = openNetId ? itemsByNetwork[openNetId] || [] : [];
  const filteredItems = activeItems.filter((it) => filterTab === 'all' || it.category === filterTab);
  const selectedItem = activeItems.find((it) => it.uid === selectedItemId) || null;

  const isNetworkConnected = (netId) => {
    if (!data) return false;
    if (data.mode === 'demo') return true;
    if (netId === 'facebook') return (data.pages?.length || 0) > 0 || Boolean(data.facebookProfile);
    if (netId === 'instagram') return (data.instagramProfiles?.length || 0) > 0;
    if (netId === 'threads') return Boolean(data.threadsConnected);
    if (netId === 'whatsapp') return (data.whatsappAccounts?.length || 0) > 0;
    if (netId === 'ads') return (data.adAccounts?.length || 0) > 0;
    return false;
  };

  const handleSelectItem = (item) => {
    setSelectedItemId(item.uid);
    setReplyText('');
    if (item.isUnread) {
      markSeen([item.uid]);
    }
  };

  const handleSendInlineReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedItem || sendingReply) return;
    setSendingReply(true);
    try {
      if (selectedItem.kind === 'dm' && selectedItem.conv?.id) {
        await onQuickReplyDm?.(selectedItem.conv.id, replyText.trim());
      } else if (selectedItem.kind === 'comment' && selectedItem.comment?.id) {
        await onQuickReplyComment?.(selectedItem.comment.id, replyText.trim(), {
          platform: selectedItem.post?.platform,
          pageId: selectedItem.post?.pageId,
        });
      }
      setReplyText('');
    } finally {
      setSendingReply(false);
    }
  };

  const handleJumpToModule = (item) => {
    setOpenNetId(null);
    setSelectedItemId(null);
    if (item.kind === 'dm' && item.conv?.id) {
      onOpenConversation?.(item.conv.id);
    } else if (item.kind === 'lead') {
      onOpenLeads?.();
    } else if (item.kind === 'ad_alert' || item.kind === 'health' || item.kind === 'rule') {
      onOpenCampaigns?.();
    } else {
      const filterName =
        item.network === 'facebook'
          ? 'Facebook'
          : item.network === 'instagram'
            ? 'Instagram'
            : item.network === 'threads'
              ? 'Threads'
              : item.network === 'whatsapp'
                ? 'WhatsApp'
                : 'all';
      onOpenPosts?.(filterName);
    }
  };

  return (
    <div ref={barRef} className="relative flex items-center gap-1.5 sm:gap-2">
      {NETWORK_SPECS.map((spec) => {
        const Icon = spec.Logo;
        const count = unreadCounts[spec.id] || 0;
        const total = (itemsByNetwork[spec.id] || []).length;
        const isOpen = openNetId === spec.id;
        return (
          <button
            key={spec.id}
            ref={(el) => {
              btnRefs.current[spec.id] = el;
            }}
            type="button"
            onClick={() => openNetwork(spec.id)}
            aria-expanded={isOpen}
            aria-label={`Notificaciones de ${spec.label} (${count} sin leer)`}
            title={`${spec.label}: ${count > 0 ? `${count} pendientes` : `${total} actividades`}`}
            style={{
              backgroundColor: spec.color,
              color: spec.text,
            }}
            className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl border-2 border-[#0B0B0F] flex items-center justify-center btn-tactile cursor-pointer shrink-0 transition-transform ${
              isOpen ? 'shadow-[3px_3px_0px_#FFE600] -translate-y-0.5 ring-2 ring-[#FFE600]' : 'shadow-[2px_2px_0px_#0B0B0F]'
            }`}
          >
            <Icon className="w-4 h-4" />
            {count > 0 && (
              <span
                style={{ backgroundColor: spec.badgeBg, color: spec.badgeText }}
                className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full border-[1.5px] border-[#0B0B0F] font-metric text-[9px] font-extrabold flex items-center justify-center leading-none shadow-[1px_1px_0px_#0B0B0F]"
              >
                {count > 9 ? '9+' : count}
              </span>
            )}
          </button>
        );
      })}

      {/* Popover unificado de la red seleccionada */}
      {openNetId && activeSpec && (
        <section
          aria-label={`Notificador de ${activeSpec.label}`}
          style={popoverStyle}
          className="glass-dock rounded-2xl overflow-hidden flex flex-col z-50"
        >
          {/* Cabecera del popover */}
          <div
            style={{ backgroundColor: activeSpec.color, color: activeSpec.text }}
            className="px-3.5 py-2.5 border-b-2 border-[#0B0B0F] flex items-center justify-between gap-2 shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <activeSpec.Logo className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-extrabold truncate">
                  {activeSpec.label} · Mensajes y Actividad
                </div>
                <div className="text-[10px] font-bold opacity-85 truncate">
                  {unreadCounts[activeSpec.id] > 0
                    ? `${unreadCounts[activeSpec.id]} sin leer · ${activeItems.length} totales`
                    : `${activeItems.length} registros recientes`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {unreadCounts[activeSpec.id] > 0 && !selectedItem && (
                <button
                  type="button"
                  onClick={() => markSeen(activeItems.map((i) => i.uid))}
                  title="Marcar todo como leído"
                  className="px-2 py-1 rounded-lg bg-white text-[#0B0B0F] border border-[#0B0B0F] text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3 h-3" />
                  <span className="hidden sm:inline">Leído</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpenNetId(null);
                  setSelectedItemId(null);
                }}
                aria-label="Cerrar notificador"
                className="p-1 rounded-lg bg-white text-[#0B0B0F] border border-[#0B0B0F] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Vista de Detalle Completo al hacer clic en un mensaje/notificación */}
          {selectedItem ? (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FFFDF5]">
              <button
                type="button"
                onClick={() => setSelectedItemId(null)}
                className="text-[11px] font-extrabold text-[#0866FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Volver a {activeSpec.label}
              </button>

              <div className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 break-words">{selectedItem.title}</div>
                    <div className="text-[10px] font-bold text-slate-500 break-words">{selectedItem.subtitle}</div>
                  </div>
                  <span className="text-[10px] font-metric font-bold px-2 py-0.5 rounded bg-[#FFF8D6] border border-[#0B0B0F] text-[#0B0B0F] shrink-0">
                    {selectedItem.time}
                  </span>
                </div>

                {/* Historial completo si es conversación DM */}
                {selectedItem.kind === 'dm' && selectedItem.conv?.messages?.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 max-h-52 overflow-y-auto">
                    {selectedItem.conv.messages.map((m) => (
                      <div key={m.id} className={`flex flex-col ${m.sender === 'page' ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[85%] px-3 py-1.5 rounded-xl text-xs break-words ${
                            m.sender === 'page'
                              ? 'bg-[#0866FF] text-white rounded-br-sm'
                              : 'bg-slate-100 text-slate-900 border border-slate-200 rounded-bl-sm'
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Comentario + publicación original */}
                {selectedItem.kind === 'comment' && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#FFF8D6] border border-[#0B0B0F]/20 text-slate-900 break-words">
                      <span className="font-extrabold">{selectedItem.comment?.author}: </span>
                      {selectedItem.comment?.text}
                    </div>
                    {selectedItem.post?.message && (
                      <div className="text-[11px] text-slate-600 break-words">
                        <strong>Publicación:</strong> {selectedItem.post.message}
                      </div>
                    )}
                    {selectedItem.comment?.replied && (
                      <div className="text-[11px] font-bold text-emerald-700">
                        ↳ Tu respuesta: "{selectedItem.comment.replyText}"
                      </div>
                    )}
                  </div>
                )}

                {/* Lead CRM / WhatsApp */}
                {selectedItem.kind === 'lead' && selectedItem.lead && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200 text-xs">
                    <div><strong>Correo:</strong> {selectedItem.lead.email || '—'}</div>
                    <div><strong>Teléfono:</strong> <span className="font-metric">{selectedItem.lead.phone || '—'}</span></div>
                    <div><strong>Campaña:</strong> {selectedItem.lead.campaignName}</div>
                    {selectedItem.lead.phone && (
                      <a
                        href={`https://wa.me/${selectedItem.lead.phone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#25D366] text-[#0B0B0F] border border-[#0B0B0F] text-[11px] font-extrabold"
                      >
                        Abrir chat en WhatsApp <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {/* Otros tipos (post, programado, alerta Ads, salud, regla, webhook) */}
                {!['dm', 'comment', 'lead'].includes(selectedItem.kind) && (
                  <div className="pt-2 border-t border-slate-200 text-xs text-slate-800 whitespace-pre-wrap break-words">
                    {selectedItem.post?.imageUrl && (
                      <img
                        src={selectedItem.post.imageUrl}
                        alt="Multimedia"
                        className="mb-2 max-h-36 rounded-lg border border-slate-200 object-cover"
                      />
                    )}
                    {selectedItem.preview}
                  </div>
                )}
              </div>

              {/* Respuesta rápida inline para DM o Comentario sin responder */}
              {(selectedItem.kind === 'dm' || (selectedItem.kind === 'comment' && !selectedItem.comment?.replied)) && (
                <form onSubmit={handleSendInlineReply} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={selectedItem.kind === 'dm' ? 'Responder mensaje directo...' : 'Responder comentario...'}
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs text-slate-900 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim() || sendingReply}
                    className="px-3 py-2 rounded-xl pop-btn-primary text-xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sendingReply ? '...' : 'Enviar'}</span>
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => handleJumpToModule(selectedItem)}
                className="w-full py-2 px-3 rounded-xl bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFE600] text-xs font-extrabold text-[#0B0B0F] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Ver en módulo completo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <>
              {/* Filtros internos del notificador */}
              <div className="px-3 py-2 border-b border-[#0B0B0F]/15 bg-[#FFFDF5] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1">
                  {[
                    { id: 'all', label: `Todo (${activeItems.length})` },
                    { id: 'messages', label: 'Mensajes' },
                    { id: 'activity', label: 'Actividad' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setFilterTab(t.id)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                        filterTab === t.id
                          ? 'bg-[#FFE600] text-[#0B0B0F] border-[#0B0B0F]'
                          : 'bg-white text-slate-600 border-transparent hover:border-[#0B0B0F]/30'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const targetId = activeSpec.id;
                    setOpenNetId(null);
                    onOpenNetworkConfig?.(targetId);
                  }}
                  className="text-[10px] font-extrabold text-[#0866FF] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Settings className="w-3 h-3" /> Cuenta
                </button>
              </div>

              {/* Listado de mensajes y notificaciones */}
              <div className="flex-1 overflow-y-auto divide-y divide-[#0B0B0F]/10 bg-white">
                {filteredItems.length === 0 ? (
                  <div className="p-5 text-center space-y-2.5">
                    <MessageSquare className="w-6 h-6 text-slate-400 mx-auto" />
                    <div className="text-xs font-extrabold text-slate-800">
                      {isNetworkConnected(activeSpec.id)
                        ? `Sin novedades pendientes en ${activeSpec.label}`
                        : `Aún no conectas ${activeSpec.label}`}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {isNetworkConnected(activeSpec.id)
                        ? 'Cuando lleguen nuevos mensajes, comentarios o actividad aparecerán aquí.'
                        : `Vincula tu cuenta de ${activeSpec.label} para recibir mensajes y notificaciones en vivo.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = activeSpec.id;
                        setOpenNetId(null);
                        onOpenNetworkConfig?.(targetId);
                      }}
                      className="px-3 py-1.5 rounded-xl pop-btn-primary text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      Configurar {activeSpec.label}
                    </button>
                  </div>
                ) : (
                  filteredItems.map((item) => {
                    const isUnseen = item.isUnread && !seenIds.includes(item.uid);
                    return (
                      <button
                        key={item.uid}
                        type="button"
                        onClick={() => handleSelectItem(item)}
                        className={`w-full p-3 text-left flex items-start justify-between gap-2.5 hover:bg-[#FFF8D6] transition cursor-pointer ${
                          isUnseen ? 'bg-[#FFFDF5]' : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            {isUnseen && (
                              <span
                                style={{ backgroundColor: activeSpec.color }}
                                className="w-2 h-2 rounded-full shrink-0 border border-[#0B0B0F]"
                              />
                            )}
                            <span className="text-xs font-extrabold text-slate-900 truncate">{item.title}</span>
                          </div>
                          <div className="text-[10px] font-bold text-[#0866FF] truncate">{item.subtitle}</div>
                          <p className="text-[11px] text-slate-600 line-clamp-2 break-words">{item.preview}</p>
                        </div>
                        <span className="text-[10px] font-metric font-bold text-slate-500 shrink-0 mt-0.5">
                          {item.time}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
