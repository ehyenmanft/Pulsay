import React, { useMemo, useState } from 'react';
import {
  Presentation,
  ChevronLeft,
  ChevronRight,
  Layers,
  TrendingUp,
  Globe,
  Inbox,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { ART_STYLES } from '../artStyles';

function ArtStyleIllustration({ artStyle = 'warhol', slideId, realImage, metricValue, metricLabel, Icon }) {
  const styleObj = ART_STYLES.find((s) => s.id === artStyle) || ART_STYLES.find((s) => s.id === 'warhol');

  // Motivo SVG adaptado a la corriente artística activa
  const renderMotif = () => {
    if (['soto', 'manaure', 'gramcko', 'lempicka'].includes(artStyle)) {
      // Arte cinético / Geometría moderna / Art déco: líneas ópticas y planos
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="var(--art-subtle)" />
          {[0, 14, 28, 42, 56, 70, 84, 98, 112].map((y) => (
            <line key={y} x1="0" y1={y} x2="240" y2={y} stroke="var(--art-border)" strokeWidth="1.5" strokeOpacity="0.22" />
          ))}
          <circle cx="176" cy="60" r="40" fill="var(--art-a1)" stroke="var(--art-border)" strokeWidth="2.5" />
          <rect x="24" y="24" width="64" height="64" fill="var(--art-a2)" stroke="var(--art-border)" strokeWidth="2.5" />
          <polygon points="118,18 156,98 80,98" fill="var(--art-a3)" stroke="var(--art-border)" strokeWidth="2.5" />
        </svg>
      );
    }

    if (['picasso', 'kandinsky'].includes(artStyle)) {
      // Cubismo / Abstracción geométrica
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="var(--art-subtle)" />
          <polygon points="0,0 135,0 90,120 0,120" fill="var(--art-a3)" opacity="0.85" />
          <polygon points="115,0 240,0 240,120 155,120" fill="var(--art-a1)" opacity="0.85" />
          <circle cx="120" cy="60" r="34" fill="var(--art-a2)" stroke="var(--art-border)" strokeWidth="2.5" />
          <line x1="20" y1="100" x2="220" y2="20" stroke="var(--art-border)" strokeWidth="3" />
          <circle cx="48" cy="34" r="10" fill="var(--art-a4)" stroke="var(--art-border)" strokeWidth="2" />
        </svg>
      );
    }

    if (['matisse', 'derain', 'kahlo', 'dali', 'miro', 'vigas'].includes(artStyle)) {
      // Fauvismo / Surrealismo / Formas orgánicas
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="var(--art-subtle)" />
          <path d="M0,90 Q65,25 130,75 T240,55 L240,120 L0,120 Z" fill="var(--art-a3)" stroke="var(--art-border)" strokeWidth="2" />
          <path d="M22,22 C55,5 85,48 52,74 C22,94 8,44 22,22 Z" fill="var(--art-a2)" stroke="var(--art-border)" strokeWidth="2.5" />
          <circle cx="184" cy="38" r="24" fill="var(--art-a1)" stroke="var(--art-border)" strokeWidth="2.5" />
          <circle cx="132" cy="40" r="8" fill="var(--art-a4)" stroke="var(--art-border)" strokeWidth="2" />
        </svg>
      );
    }

    if (['pollock', 'basquiat', 'rothko', 'hopper', 'reveron'].includes(artStyle)) {
      // Expresionismo / Action Painting / Color Field / Atmósfera
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="120" fill="var(--art-subtle)" />
          <rect x="16" y="14" width="208" height="42" rx="6" fill="var(--art-a2)" stroke="var(--art-border)" strokeWidth="2" />
          <rect x="28" y="64" width="184" height="42" rx="6" fill="var(--art-a1)" stroke="var(--art-border)" strokeWidth="2" />
          <path d="M18,95 C60,15 110,105 160,22 C185,68 208,35 226,88" fill="none" stroke="var(--art-a3)" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="62" cy="35" r="7" fill="var(--art-a4)" stroke="var(--art-border)" strokeWidth="1.8" />
          <circle cx="195" cy="84" r="9" fill="var(--art-a3)" stroke="var(--art-border)" strokeWidth="1.8" />
        </svg>
      );
    }

    // Pop Art por defecto (Warhol / Haring): retícula serigráfica y puntos Ben-Day
    return (
      <svg viewBox="0 0 240 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="0" width="120" height="60" fill="var(--art-a1)" />
        <rect x="120" y="0" width="120" height="60" fill="var(--art-a2)" />
        <rect x="0" y="60" width="120" height="60" fill="var(--art-a3)" />
        <rect x="120" y="60" width="120" height="60" fill="var(--art-a4)" />
        <line x1="120" y1="0" x2="120" y2="120" stroke="var(--art-border)" strokeWidth="2.5" />
        <line x1="0" y1="60" x2="240" y2="60" stroke="var(--art-border)" strokeWidth="2.5" />
        <circle cx="60" cy="30" r="16" fill="var(--art-card)" stroke="var(--art-border)" strokeWidth="2" />
        <circle cx="180" cy="90" r="16" fill="var(--art-card)" stroke="var(--art-border)" strokeWidth="2" />
      </svg>
    );
  };

  return (
    <div className="relative h-28 rounded-xl overflow-hidden border-2 border-[#0B0B0F] shadow-[2.5px_2.5px_0px_#0B0B0F]">
      {renderMotif()}

      {/* Superposición con imagen real de la cuenta si existe + métrica */}
      <div className="absolute inset-0 p-2.5 sm:p-3 flex items-center justify-between gap-2 bg-gradient-to-r from-black/35 via-transparent to-black/30">
        <div className="flex items-center gap-2 min-w-0">
          {realImage ? (
            <img
              src={realImage}
              alt="Vista de cuenta"
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] object-cover bg-white shrink-0"
            />
          ) : (
            <span
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--art-card)', color: 'var(--art-ink)' }}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
          )}
          <span className="px-2 py-0.5 rounded-md bg-white/95 border-2 border-[#0B0B0F] text-[10px] font-extrabold text-[#0B0B0F] truncate">
            Estilo {styleObj.surname}
          </span>
        </div>

        <div className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-white/95 border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-right shrink-0">
          <div className="font-metric text-sm sm:text-base font-extrabold text-[#0B0B0F] leading-none">
            {metricValue}
          </div>
          <div className="text-[10px] font-bold text-slate-600 mt-0.5">{metricLabel}</div>
        </div>
      </div>
    </div>
  );
}

export default function ExecutivePresentation({
  data,
  kpis,
  campaigns = [],
  artStyle = 'warhol',
  onNavigateTab,
  onOpenAssistant,
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const slides = useMemo(() => {
    const pages = data?.pages || [];
    const igProfiles = data?.instagramProfiles || [];
    const posts = data?.posts || [];
    const conversations = data?.conversations || [];
    const leads = data?.leads || [];
    const adAccounts = data?.adAccounts || [];
    const unreadDms = conversations.filter((c) => c.unread).length;

    const sortedByRoas = [...campaigns].sort((a, b) => (b.roas || 0) - (a.roas || 0));
    const bestCmp = sortedByRoas[0];
    const worstCmp = sortedByRoas.length > 1 ? sortedByRoas[sortedByRoas.length - 1] : null;
    const activeCampaigns = campaigns.filter((c) => c.status === 'ACTIVE').length;

    const sortedPosts = [...posts].sort(
      (a, b) => (b.likes || 0) + (b.commentsCount || 0) - ((a.likes || 0) + (a.commentsCount || 0))
    );
    const topPost = sortedPosts[0];

    const avatarImg = data?.userProfile?.avatar || igProfiles[0]?.avatar || pages[0]?.avatar || '';
    const organicImg = topPost?.imageUrl || igProfiles[0]?.avatar || pages[0]?.avatar || '';

    // 1. Diagnóstico General
    let generalSummary = '';
    let generalWhy = '';
    if (kpis.spend === 0 && pages.length === 0 && igProfiles.length === 0) {
      generalSummary =
        'Tu cuenta de Meta está conectada, pero todavía no registra activos con datos ni inversión publicitaria en los últimos 30 días.';
      generalWhy =
        '¿Por qué ocurre esto? Meta aún no devolvió Páginas de Facebook con Control Total ni cuentas publicitarias con gasto activo en este periodo. En cuanto vincules una Página/Instagram con Control Total o actives campañas, este informe calculará tus tendencias automáticamente.';
    } else if (kpis.roas >= 3) {
      generalSummary = `Tu operación genera un retorno sólido de ${kpis.roas.toFixed(2)}x ROAS ($${kpis.revenue.toLocaleString('en-US', { maximumFractionDigits: 0 })} ingresados frente a $${kpis.spend.toLocaleString('en-US', { maximumFractionDigits: 2 })} invertidos) con ${kpis.followers.toLocaleString('en-US')} seguidores totales.`;
      generalWhy = `¿Por qué funciona? Mantienes un CTR promedio de ${kpis.ctr.toFixed(2)}% y un CPA de $${kpis.cpa.toFixed(2)}, lo que indica buena sintonía entre tus anuncios y la audiencia alcanzada en tus ${adAccounts.length} cuentas publicitarias.`;
    } else if (kpis.spend > 0) {
      generalSummary = `Tienes $${kpis.spend.toLocaleString('en-US', { maximumFractionDigits: 2 })} invertidos en los últimos 30 días con un ROAS consolidado de ${kpis.roas.toFixed(2)}x y ${kpis.followers.toLocaleString('en-US')} seguidores.`;
      generalWhy = `¿Por qué el ROAS está en ${kpis.roas.toFixed(2)}x? Con un CTR de ${kpis.ctr.toFixed(2)}% y un CPA de $${kpis.cpa.toFixed(2)}, conviene revisar las campañas con menor retorno para redistribuir presupuesto hacia las ganadoras.`;
    } else {
      generalSummary = `Cuentas con ${pages.length} página(s) y ${igProfiles.length} perfil(es) de Instagram conectados (${kpis.followers.toLocaleString('en-US')} seguidores), sin gasto en Ads en los últimos 30 días.`;
      generalWhy =
        '¿Por qué el ROAS y el gasto están en $0? Porque toda tu tracción actual proviene de contenido orgánico y mensajería directa, sin campañas pagadas activas en el rango analizado.';
    }

    // 2. Publicidad & Retorno
    let adsSummary = '';
    let adsWhy = '';
    if (campaigns.length === 0) {
      adsSummary = `No se detectaron campañas activas o históricas en las ${adAccounts.length} cuenta(s) publicitaria(s) conectadas.`;
      adsWhy =
        '¿Por qué aparece en 0? O bien la cuenta publicitaria aún no tiene campañas creadas en Meta Ads Manager, o el token necesita acceso a la cuenta publicitaria correspondiente dentro de Business Settings.';
    } else {
      adsSummary = `Hay ${campaigns.length} campaña(s) registradas (${activeCampaigns} activas). ${
        bestCmp ? `La líder es "${bestCmp.name}" con ${bestCmp.roas.toFixed(2)}x ROAS y $${bestCmp.spend.toLocaleString('en-US', { maximumFractionDigits: 0 })} de gasto.` : ''
      }`;
      adsWhy = worstCmp && worstCmp.id !== bestCmp?.id
        ? `¿Por qué hay diferencia entre campañas? "${bestCmp.name}" logra un CTR de ${bestCmp.ctr.toFixed(2)}%, mientras "${worstCmp.name}" se queda en ${worstCmp.roas.toFixed(2)}x ROAS (CPA $${worstCmp.cpa.toFixed(2)}). Pausar o reducir la de menor ROAS libera presupuesto inmediato.`
        : `¿Por qué se mantiene este rendimiento? Tu campaña principal concentra el gasto con un CTR de ${bestCmp?.ctr?.toFixed(2) || 0}% y CPA de $${bestCmp?.cpa?.toFixed(2) || 0}.`;
    }

    // 3. Contenido & Comunidad
    let organicSummary = '';
    let organicWhy = '';
    if (posts.length === 0) {
      organicSummary = `Se muestran ${pages.length} página(s) y ${igProfiles.length} perfil(es) IG, pero todavía no hay publicaciones indexadas en el feed.`;
      organicWhy =
        '¿Por qué no hay posts listados? Si tu perfil de Instagram no está vinculado a una Página de Facebook con Control Total o la cuenta aún no tiene publicaciones recientes, Meta devuelve 0 entradas en el feed.';
    } else {
      const totalLikes = posts.reduce((s, p) => s + (p.likes || 0), 0);
      const totalComments = posts.reduce((s, p) => s + (p.commentsCount || 0), 0);
      organicSummary = `Se analizaron ${posts.length} publicaciones recientes que acumulan ${totalLikes.toLocaleString('en-US')} "Me gusta" y ${totalComments} comentarios, con un alcance orgánico de ${kpis.organicReach.toLocaleString('en-US')}.`;
      organicWhy = topPost
        ? `¿Por qué destaca tu contenido? La publicación líder en ${topPost.platform} ("${(topPost.message || '').slice(0, 55)}...") concentra ${topPost.likes} likes y ${topPost.commentsCount} comentarios. Replicar ese formato y horario maximiza el alcance sin pagar pauta.`
        : '¿Por qué varía el alcance? La constancia de publicación y el formato visual determinan el impulso orgánico en Facebook, Instagram y Threads.';
    }

    // 4. Mensajería, Leads & Plan de Acción
    let inboxSummary = '';
    let inboxWhy = '';
    if (conversations.length === 0 && leads.length === 0) {
      inboxSummary = 'Bandeja sin conversaciones ni formularios de Lead Ads pendientes en este momento.';
      inboxWhy =
        '¿Por qué está vacía? Aún no han ingresado DMs de Messenger/Instagram ni registros de formularios instantáneos desde las páginas autorizadas, o falta vincular la Página con permiso pages_messaging.';
    } else {
      inboxSummary = `Tienes ${conversations.length} conversación(es) (${unreadDms} sin leer) y ${leads.length} lead(s) capturados en formularios instantáneos.`;
      inboxWhy =
        unreadDms > 0
          ? `¿Por qué es prioritario atender esto ahora? Responder los ${unreadDms} mensajes sin leer en menos de 15 minutos multiplica la tasa de cierre antes de que el prospecto pierda interés.`
          : '¿Por qué vas al día? Todas las conversaciones están atendidas; el siguiente paso es hacer seguimiento en el CRM de Leads.';
    }

    return [
      {
        id: 'general',
        shortLabel: 'Diagnóstico',
        badge: '01 · Visión Global',
        accent: 'var(--art-a1)',
        accentText: 'var(--art-a1-fg)',
        icon: TrendingUp,
        realImage: avatarImg,
        metricValue: `${kpis.roas.toFixed(2)}x`,
        metricLabel: 'ROAS Global',
        title: 'Diagnóstico General del Negocio',
        summary: generalSummary,
        why: generalWhy,
        ctaLabel: 'Preguntar a PulSay IA',
        ctaAction: onOpenAssistant,
      },
      {
        id: 'ads',
        shortLabel: 'Ads & ROAS',
        badge: '02 · Publicidad Pagada',
        accent: 'var(--art-a2)',
        accentText: 'var(--art-a2-fg)',
        icon: Layers,
        realImage: '',
        metricValue: `${campaigns.length}`,
        metricLabel: 'Campañas',
        title: 'Por qué tu ROAS y CPA están así',
        summary: adsSummary,
        why: adsWhy,
        ctaLabel: 'Ir a Campañas y Ads',
        ctaAction: () => onNavigateTab('campaigns'),
      },
      {
        id: 'organic',
        shortLabel: 'Orgánico',
        badge: '03 · Contenido Orgánico',
        accent: 'var(--art-a3)',
        accentText: 'var(--art-a3-fg)',
        icon: Globe,
        realImage: organicImg,
        metricValue: `${posts.length}`,
        metricLabel: 'Publicaciones',
        title: 'Qué impulsa tu Comunidad y Alcance',
        summary: organicSummary,
        why: organicWhy,
        ctaLabel: 'Ir a Publicaciones',
        ctaAction: () => onNavigateTab('organic'),
      },
      {
        id: 'inbox',
        shortLabel: 'Inbox & Leads',
        badge: '04 · Conversión y DMs',
        accent: 'var(--art-a4)',
        accentText: 'var(--art-a4-fg)',
        icon: Inbox,
        realImage: avatarImg,
        metricValue: `${unreadDms}/${leads.length}`,
        metricLabel: 'Sin leer / Leads',
        title: 'Estado de Mensajes y Oportunidades',
        summary: inboxSummary,
        why: inboxWhy,
        ctaLabel: 'Abrir Mensajes y Leads',
        ctaAction: () => onNavigateTab('inbox'),
      },
    ];
  }, [data, kpis, campaigns, onNavigateTab, onOpenAssistant]);

  const current = slides[slideIdx] || slides[0];

  return (
    <section
      aria-label="Presentación explicativa automática"
      className="glass-panel rounded-2xl overflow-hidden"
    >
      {/* Cabecera de la presentación */}
      <div className="px-3.5 sm:px-5 py-3.5 border-b-2 border-[#0B0B0F] bg-[#FFF8D6] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-[#FFE600] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-center justify-center shrink-0">
            <Presentation className="w-4 h-4 text-[#0B0B0F]" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 flex flex-wrap items-center gap-2">
              <span>Presentación Explicativa Automática</span>
              <span className="pop-mark-pink text-[10px]">En Vivo</span>
            </h3>
            <p className="text-[11px] font-medium text-slate-600">
              Generada al instante con tus cuentas, imágenes y el porqué de cada resultado.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFE600] text-[11px] font-extrabold text-[#0B0B0F] btn-tactile cursor-pointer"
          >
            {showAll ? 'Vista Individual' : 'Ver las 4 juntas'}
          </button>

          {!showAll && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Lámina anterior"
                onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
                className="p-1.5 rounded-lg bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#00D4FF] text-[#0B0B0F] btn-tactile cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-metric text-xs font-extrabold px-2 text-slate-900">
                {slideIdx + 1}/{slides.length}
              </span>
              <button
                type="button"
                aria-label="Siguiente lámina"
                onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
                className="p-1.5 rounded-lg bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#00D4FF] text-[#0B0B0F] btn-tactile cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Selector rápido de láminas */}
      {!showAll && (
        <div className="px-3.5 sm:px-5 pt-3 flex flex-wrap gap-2">
          {slides.map((s, idx) => {
            const active = idx === slideIdx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIdx(idx)}
                style={active ? { backgroundColor: s.accent, color: s.accentText } : undefined}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border-2 border-[#0B0B0F] btn-tactile cursor-pointer ${
                  active ? 'shadow-[2px_2px_0px_#0B0B0F]' : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {idx + 1}. {s.shortLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* Contenido de lámina(s) */}
      <div className="p-3.5 sm:p-5">
        {showAll ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {slides.map((s) => (
              <SlideCard key={s.id} slide={s} artStyle={artStyle} />
            ))}
          </div>
        ) : (
          <SlideCard slide={current} artStyle={artStyle} expanded />
        )}
      </div>
    </section>
  );
}

function SlideCard({ slide, artStyle, expanded = false }) {
  const Icon = slide.icon;
  return (
    <div className="rounded-xl p-4 sm:p-5 bg-white border-2 border-[#0B0B0F] shadow-[3px_3px_0px_#0B0B0F] flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span
            style={{ backgroundColor: slide.accent, color: slide.accentText }}
            className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md border-2 border-[#0B0B0F]"
          >
            {slide.badge}
          </span>
          <span
            style={{ backgroundColor: slide.accent, color: slide.accentText }}
            className="w-8 h-8 rounded-lg border-2 border-[#0B0B0F] flex items-center justify-center shrink-0"
          >
            <Icon className="w-4 h-4" />
          </span>
        </div>

        {/* Ilustración artística dinámica según el estilo + imagen real de la cuenta */}
        <ArtStyleIllustration
          artStyle={artStyle}
          slideId={slide.id}
          realImage={slide.realImage}
          metricValue={slide.metricValue}
          metricLabel={slide.metricLabel}
          Icon={Icon}
        />

        <h4 className={`font-display font-extrabold text-slate-900 ${expanded ? 'text-lg sm:text-xl' : 'text-base'}`}>
          {slide.title}
        </h4>

        <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed">
          {slide.summary}
        </p>

        <div className="rounded-xl p-3.5 bg-[#FFFDF5] border-2 border-[#0B0B0F] space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#FF2A85]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Explicación detallada</span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">{slide.why}</p>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={slide.ctaAction}
          className="px-3.5 py-2 rounded-xl pop-btn-primary text-xs flex items-center gap-1.5 btn-tactile cursor-pointer"
        >
          <span>{slide.ctaLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
