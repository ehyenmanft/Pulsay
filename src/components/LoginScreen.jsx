import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Layers,
  Globe,
  CalendarClock,
  Inbox,
  UserCheck,
  Zap,
  Wand2,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../api';
import BrandLogo from './BrandLogo';

const CAPABILITIES = [
  {
    icon: BarChart3,
    title: 'Analítica cruzada y tortas',
    desc: 'Consolida gasto, ingresos, ROAS, CPA y CTR entre todas tus cuentas publicitarias con gráficas de torta por cuenta, campaña y comunidad.',
  },
  {
    icon: Layers,
    title: 'Control granular de Meta Ads',
    desc: 'Pausa o activa campañas y conjuntos, ajusta presupuestos diarios, detecta fatiga creativa, revisa rechazos y crea audiencias personalizadas.',
  },
  {
    icon: Globe,
    title: 'Publicación simultánea multi-canal',
    desc: 'Redacta una sola vez y publica al mismo tiempo en Páginas de Facebook, Instagram Business, Threads y difusión de WhatsApp.',
  },
  {
    icon: CalendarClock,
    title: 'Calendario y programación nativa',
    desc: 'Programa publicaciones futuras con fecha y hora directamente mediante la API de Meta sin depender de herramientas externas.',
  },
  {
    icon: Inbox,
    title: 'Inbox unificado (Messenger e IG DM)',
    desc: 'Lee conversaciones, responde mensajes privados con chips de respuesta rápida y gestiona comentarios desde una sola bandeja.',
  },
  {
    icon: UserCheck,
    title: 'Centro de Leads (Lead Ads CRM)',
    desc: 'Visualiza prospectos de formularios instantáneos, actualiza su estado (Nuevo, Contactado, Cerrado) y contáctalos por WhatsApp o Email.',
  },
  {
    icon: Zap,
    title: 'Reglas y disparadores automáticos',
    desc: 'Reglas Si → Entonces para proteger tu ROAS o escalar presupuestos, y disparadores por palabra clave en comentarios hacia DMs.',
  },
  {
    icon: Wand2,
    title: 'Estudio Creativo y Asistente PulSay',
    desc: 'Asistente flotante arrastrable con briefing automático al iniciar sesión, planificación semanal, propuestas de copy y exportación CSV/PDF.',
  },
];

const ROADMAP = [
  {
    title: 'Acceso público multi-organización',
    desc: 'Tras completar la revisión de permisos de Meta, cualquier agencia o marca podrá conectar sus portafolios en 1 clic.',
  },
  {
    title: 'Threads OAuth y WhatsApp Cloud API',
    desc: 'Conexión directa de flujos de publicación en Threads y envío de plantillas aprobadas de WhatsApp Business.',
  },
  {
    title: 'Automatización continua en segundo plano',
    desc: 'Ejecución programada de reglas de puja, alertas de presupuesto y reportes ejecutivos periódicos.',
  },
];

export default function LoginScreen({ configStatus, authError, themeMode, onThemeChange, onLoginSuccess }) {
  const [loadingId, setLoadingId] = useState(null);
  const [error, setError] = useState(authError || '');

  const handleMetaLogin = () => {
    setError('');
    if (!configStatus.metaConfigured) {
      setError(
        'El acceso directo con Meta aún está siendo activado por el administrador de la plataforma. Por ahora puedes entrar con un clic usando el Demo Interactivo.'
      );
      return;
    }
    try {
      api.startMetaOAuth();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDemoLogin = async (demoUserId) => {
    setError('');
    setLoadingId(demoUserId);
    try {
      const res = await api.loginDemo(demoUserId);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-daylight-mesh text-slate-900 flex flex-col">
      {/* Header limpio */}
      <header className="sticky top-0 z-20 h-14 bg-white border-b border-slate-200 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={30} />
            <span className="font-display text-base font-bold text-slate-900">PulSay</span>
            <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
              Meta Command Center
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600">
            <a href="#capacidades" className="hover:text-slate-900">Capacidades</a>
            <a href="#proyeccion" className="hover:text-slate-900">Próximamente</a>
            <a href="./privacy.html" className="hover:text-slate-900">Privacidad</a>
          </nav>

          <select
            aria-label="Seleccionar tema"
            value={themeMode}
            onChange={(e) => onThemeChange(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 cursor-pointer"
          >
            <option value="light">Claro</option>
            <option value="dark">Oscuro</option>
            <option value="system">Auto</option>
          </select>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split: Propuesta + Login */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Izquierda: Información del producto */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0866FF]/10 text-[#0866FF] text-xs font-medium">
              <span>Centro de mandos unificado para Meta</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 leading-[1.1]">
              Gestiona, analiza y ejecuta todo en Meta desde una sola plataforma.
            </h1>

            <p className="text-sm sm:text-base text-slate-600 max-w-[58ch] leading-relaxed">
              PulSay conecta tus cuentas publicitarias, páginas de Facebook, perfiles de Instagram, Threads, WhatsApp, formularios de Lead Ads y mensajería para operar sin depender de servicios externos.
            </p>

            {/* Canales soportados */}
            <div className="flex flex-wrap gap-2">
              {['Meta Ads', 'Facebook Pages', 'Instagram Business', 'Messenger', 'Instagram DM', 'Threads', 'WhatsApp', 'Lead Ads'].map(
                (ch) => (
                  <span
                    key={ch}
                    className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-700"
                  >
                    {ch}
                  </span>
                )
              )}
            </div>

            {/* Métricas resumen de arquitectura */}
            <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg">
              <div className="glass-panel rounded-xl p-3.5">
                <div className="font-metric text-lg font-bold text-slate-900">100%</div>
                <div className="text-[11px] text-slate-500">Multi-cuenta aislado</div>
              </div>
              <div className="glass-panel rounded-xl p-3.5">
                <div className="font-metric text-lg font-bold text-slate-900">8</div>
                <div className="text-[11px] text-slate-500">Módulos integrados</div>
              </div>
              <div className="glass-panel rounded-xl p-3.5">
                <div className="font-metric text-lg font-bold text-slate-900">CSV/PDF</div>
                <div className="text-[11px] text-slate-500">Reportes en 1 clic</div>
              </div>
            </div>
          </div>

          {/* Derecha: Tarjeta de Inicio de Sesión */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto lg:mx-0 lg:ml-auto">
            <div className="glass-panel rounded-xl p-6 sm:p-7 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-slate-900">Iniciar sesión</h2>
                <p className="text-xs text-slate-600">
                  Conecta tu cuenta oficial de Meta o explora la plataforma con un perfil de demostración.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  onClick={handleMetaLogin}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0866FF] hover:bg-[#0758DE] text-white font-semibold text-sm flex items-center justify-center gap-2.5 btn-tactile cursor-pointer"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  Continuar con Meta
                </button>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0866FF]" />
                  <span>OAuth 2.0 oficial · Sesión aislada por usuario</span>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2.5">
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  Acceso rápido con cuenta demo
                </div>

                <button
                  onClick={() => handleDemoLogin('demo-admin')}
                  disabled={loadingId !== null}
                  className="w-full p-3 rounded-lg glass-subtle hover:bg-white flex items-center justify-between text-left btn-tactile cursor-pointer disabled:opacity-50"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">James — Admin multi-cuenta</div>
                    <div className="text-[11px] text-slate-500">3 cuentas Ads · FB, IG, Threads, WA, Leads y Reglas</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
                </button>

                <button
                  onClick={() => handleDemoLogin('demo-client')}
                  disabled={loadingId !== null}
                  className="w-full p-3 rounded-lg glass-subtle hover:bg-white flex items-center justify-between text-left btn-tactile cursor-pointer disabled:opacity-50"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Sofía Martínez — Cliente</div>
                    <div className="text-[11px] text-slate-500">1 cuenta Ads (Boutique Luna) · IG/FB</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Sección de capacidades actuales */}
        <section id="capacidades" className="border-t border-slate-200 bg-white py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Todo lo que puedes operar dentro de PulSay
              </h2>
              <p className="text-sm text-slate-600">
                Diseñado como un centro de mandos autónomo para no depender de plataformas de terceros.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <article key={cap.title} className="glass-panel rounded-xl p-4 space-y-2">
                    <div className="w-8 h-8 rounded-lg bg-[#0866FF]/10 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-[#0866FF]" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{cap.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{cap.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sección de proyección / lo que permitirá */}
        <section id="proyeccion" className="border-t border-slate-200 py-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Evolución de la plataforma
                </h2>
                <p className="text-xs text-slate-600">
                  Capacidades que se activan progresivamente conforme la app de Meta pasa a modo público y verificado.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-500/10 px-2.5 py-1 rounded-md">
                <Download className="w-3.5 h-3.5" /> 100% Web en GitHub Pages
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {ROADMAP.map((item) => (
                <div key={item.title} className="glass-panel rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0866FF] shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>PulSay · Centro de Mandos Meta</span>
          <div className="flex items-center gap-4">
            <a href="./privacy.html" className="hover:text-slate-900">Política de Privacidad</a>
            <a href="https://github.com/ehyenmanft/Pulsay" target="_blank" rel="noreferrer" className="hover:text-slate-900">
              Repositorio
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
