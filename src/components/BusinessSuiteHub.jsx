import React from 'react';
import BrandText from './BrandText';
import {
  Globe,
  Inbox,
  Layers,
  BarChart3,
  Zap,
  Wand2,
  CalendarClock,
  UserCheck,
  MessageCircle,
  ExternalLink,
  CreditCard,
  ShieldCheck,
  Building2,
  Scale,
  Film,
  Settings,
  ArrowRight,
} from 'lucide-react';

export default function BusinessSuiteHub({ data, onNavigateTab, onOpenAssistant }) {
  const unreadCount = (data?.conversations || []).filter((c) => c.unread).length;
  const whatsappCount = data?.whatsappAccounts?.length || 0;

  const nativeModules = [
    {
      title: 'Publicaciones y Multi-Red',
      desc: 'Publica en Facebook, Instagram, Threads y WhatsApp a la vez; edita y revisa métricas por post.',
      stat: `${data?.posts?.length || 0} posts`,
      tab: 'organic',
      accent: '#00D4FF',
      accentText: '#0B0B0F',
      icon: Globe,
    },
    {
      title: 'Planificador y Calendario',
      desc: 'Programa publicaciones futuras con fecha y hora directamente mediante la API de Meta.',
      stat: `${data?.scheduledPosts?.length || 0} programados`,
      tab: 'organic',
      accent: '#FFE600',
      accentText: '#0B0B0F',
      icon: CalendarClock,
    },
    {
      title: 'Inbox Unificado (Messenger & IG)',
      desc: 'Lee y responde mensajes directos y comentarios de tus publicaciones en un solo lugar.',
      stat: `${unreadCount} sin leer`,
      tab: 'inbox',
      accent: '#B8FF00',
      accentText: '#0B0B0F',
      icon: Inbox,
    },
    {
      title: 'Anuncios y Campañas (Ads)',
      desc: 'Controla campañas, conjuntos y anuncios, ajusta presupuestos y detecta fatiga creativa.',
      stat: `${data?.campaigns?.length || 0} campañas`,
      tab: 'campaigns',
      accent: '#FF2A85',
      accentText: '#FFFFFF',
      icon: Layers,
    },
    {
      title: 'Centro de Leads (CRM)',
      desc: 'Gestiona prospectos de formularios instantáneos de Lead Ads y contáctalos en 1 clic.',
      stat: `${data?.leads?.length || 0} leads`,
      tab: 'inbox',
      accent: '#FF5A00',
      accentText: '#FFFFFF',
      icon: UserCheck,
    },
    {
      title: 'Estadísticas e Insights',
      desc: 'Analítica cruzada de gasto, ingresos, ROAS, tortas por marca y exportación CSV/PDF.',
      stat: `${data?.adAccounts?.length || 0} cuentas`,
      tab: 'overview',
      accent: '#FFE600',
      accentText: '#0B0B0F',
      icon: BarChart3,
    },
    {
      title: 'Automatización y Disparadores',
      desc: 'Reglas automáticas de presupuesto/ROAS y respuestas por palabra clave en comentarios.',
      stat: `${(data?.rules || []).filter((r) => r.active).length} activas`,
      tab: 'automation',
      accent: '#00D4FF',
      accentText: '#0B0B0F',
      icon: Zap,
    },
    {
      title: 'Estudio Creativo & PulSay IA',
      desc: 'Genera ideas, copys, ganchos y recibe recomendaciones estratégicas con tus datos reales.',
      stat: `${whatsappCount} WABA`,
      tab: 'studio',
      accent: '#B8FF00',
      accentText: '#0B0B0F',
      icon: Wand2,
    },
  ];

  const externalMetaActions = [
    {
      title: 'Meta Business Suite Home',
      desc: 'Vista general oficial de tu portafolio comercial en Meta.',
      url: 'https://business.facebook.com/latest/business_home/',
      accent: '#FFE600',
      icon: Building2,
    },
    {
      title: 'Facturación y Métodos de Pago',
      desc: 'Agregar tarjetas, revisar facturas fiscales y límites de gasto.',
      url: 'https://business.facebook.com/billing_hub/accounts',
      accent: '#00D4FF',
      icon: CreditCard,
    },
    {
      title: 'Personas, Roles y Control Total',
      desc: 'Otorgar Control Total a administradores y gestionar socios.',
      url: 'https://business.facebook.com/settings/people',
      accent: '#FF2A85',
      icon: ShieldCheck,
    },
    {
      title: 'Páginas, Instagram y Activos',
      desc: 'Reclamar o vincular Páginas de Facebook, cuentas de Instagram y WhatsApp.',
      url: 'https://business.facebook.com/settings/pages',
      accent: '#B8FF00',
      icon: Settings,
    },
    {
      title: 'Calidad de Cuenta y Apelaciones',
      desc: 'Revisar restricciones publicitarias o enviar apelaciones a Meta.',
      url: 'https://business.facebook.com/accountquality',
      accent: '#FF5A00',
      icon: Scale,
    },
    {
      title: 'Compositor Reels con Música Licenciada',
      desc: 'Publicar Reels usando la biblioteca de audio con derechos de Meta.',
      url: 'https://business.facebook.com/latest/composer',
      accent: '#FFE600',
      icon: Film,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Cabecera explicativa */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pop-mark-yellow text-xs">Centro Business Suite</span>
            <span className="pop-mark-cyan text-xs">Todo en un solo mapa</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            Opera todo lo posible dentro de <span className="pop-underline">PulSay</span> y salta a <span className="pop-mark-meta">Meta</span> solo cuando haga falta.
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Las herramientas de operación diaria funcionan nativamente aquí. Las configuraciones de seguridad, pagos y roles que <span className="pop-mark-meta">Meta</span> restringe a su portal te redirigen con 1 clic a <code className="font-metric font-bold text-slate-900">business.facebook.com</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAssistant}
          className="px-4 py-2.5 rounded-xl pop-btn-pink text-xs flex items-center gap-2 btn-tactile cursor-pointer shrink-0"
        >
          <MessageCircle className="w-4 h-4" />
          Preguntar a PulSay IA
        </button>
      </div>

      {/* Sección 1: Operaciones Nativas dentro de PulSay */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <span className="pop-mark-lime text-xs">100% En PulSay</span>
            <span>Operación diaria integrada por API oficial</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {nativeModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={() => onNavigateTab(mod.tab)}
                className="glass-panel pop-card-interactive rounded-xl p-4 text-left flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{ backgroundColor: mod.accent, color: mod.accentText }}
                      className="w-9 h-9 rounded-lg border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-center justify-center shrink-0"
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="font-metric text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-100 border border-[#0B0B0F] text-slate-900">
                      {mod.stat}
                    </span>
                  </div>
                  <h4 className="font-display text-sm font-extrabold text-slate-900"><BrandText text={mod.title} /></h4>
                  <p className="text-xs text-slate-600 leading-relaxed"><BrandText text={mod.desc} /></p>
                </div>

                <div className="pt-2 border-t border-[#0B0B0F]/15 flex items-center justify-between text-xs font-extrabold text-slate-900">
                  <span>Abrir módulo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Sección 2: Redirecciones directas a business.facebook.com */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <span className="pop-mark-meta text-xs">Exclusivo de Meta</span>
            <span>Accesos directos a business.facebook.com</span>
          </h3>
          <span className="text-[11px] font-bold text-slate-500">
            Se abren en una nueva pestaña de tu portafolio comercial
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {externalMetaActions.map((ext) => {
            const Icon = ext.icon;
            return (
              <a
                key={ext.title}
                href={ext.url}
                target="_blank"
                rel="noreferrer"
                className="glass-panel pop-card-interactive rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{ backgroundColor: ext.accent, color: '#0B0B0F' }}
                      className="w-8 h-8 rounded-lg border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-center justify-center shrink-0"
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FFF8D6] border border-[#0B0B0F] text-[#0B0B0F] flex items-center gap-1">
                      <BrandText text="Meta Portal" /> <ExternalLink className="w-2.5 h-2.5" />
                    </span>
                  </div>
                  <h4 className="font-display text-sm font-extrabold text-slate-900"><BrandText text={ext.title} /></h4>
                  <p className="text-xs text-slate-600 leading-relaxed"><BrandText text={ext.desc} /></p>
                </div>

                <div className="pt-2 border-t border-[#0B0B0F]/15 flex items-center justify-between text-xs font-extrabold text-[#FF2A85]">
                  <span>Ir a business.facebook.com</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
