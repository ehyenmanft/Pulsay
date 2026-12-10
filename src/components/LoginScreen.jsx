import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertCircle,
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
  ArrowUpRight,
  Sparkles,
  UserPlus,
  LogIn,
  Mail,
  Phone,
  Lock,
  User,
  Building2,
} from 'lucide-react';
import { api } from '../api';
import BrandLogo from './BrandLogo';
import ThemeNotch from './ThemeNotch';
import ArtStyleDropdown from './ArtStyleDropdown';

const CHANNELS = [
  {
    id: 'ads',
    name: 'Meta Ads',
    color: '#0866FF',
    text: '#FFFFFF',
    badge: 'ROAS & Presupuestos',
    detail: 'Controla campañas, conjuntos y anuncios en tiempo real. Pausa, escala presupuestos y detecta fatiga creativa al instante.',
  },
  {
    id: 'fb',
    name: 'Facebook Pages',
    color: '#1877F2',
    text: '#FFFFFF',
    badge: 'Posts & Alcance',
    detail: 'Visualiza métricas orgánicas, edita publicaciones existentes, programa contenido y responde comentarios desde un solo panel.',
  },
  {
    id: 'ig',
    name: 'Instagram Business',
    color: '#FF2A85',
    text: '#FFFFFF',
    badge: 'Feed, Reels & DMs',
    detail: 'Consulta tus posts, seguidores y alcance de Instagram. Publica imágenes o carruseles y gestiona mensajes directos.',
  },
  {
    id: 'messenger',
    name: 'Messenger',
    color: '#B8FF00',
    text: '#0B0B0F',
    badge: 'Inbox Unificado',
    detail: 'Lee y responde conversaciones de Messenger con chips de respuesta rápida y sugerencias del asistente PulSay.',
  },
  {
    id: 'igdm',
    name: 'Instagram DM',
    color: '#FF5A00',
    text: '#FFFFFF',
    badge: 'Atención Directa',
    detail: 'Centraliza tus mensajes privados de Instagram junto a Messenger y activa disparadores automáticos por palabra clave.',
  },
  {
    id: 'threads',
    name: 'Threads',
    color: '#FFE600',
    text: '#0B0B0F',
    badge: 'Multi-Publicación',
    detail: 'Redacta una sola idea y publícala simultáneamente en Threads, Facebook, Instagram y difusión de WhatsApp.',
  },
  {
    id: 'wa',
    name: 'WhatsApp',
    color: '#00D4FF',
    text: '#0B0B0F',
    badge: 'Difusión & Leads',
    detail: 'Conecta tus flujos de difusión y contacta en 1 clic a los prospectos capturados en Lead Ads.',
  },
  {
    id: 'leads',
    name: 'Lead Ads',
    color: '#FF2A85',
    text: '#FFFFFF',
    badge: 'CRM Integrado',
    detail: 'Gestiona prospectos de formularios instantáneos por estado (Nuevo, Contactado, Cerrado) sin CRM externos.',
  },
];

const CAPABILITIES = [
  {
    icon: BarChart3,
    category: 'ads',
    accent: '#FFE600',
    accentText: '#0B0B0F',
    tag: 'Métricas',
    title: 'Analítica cruzada y tortas',
    desc: 'Consolida gasto, ingresos, ROAS, CPA y CTR entre todas tus cuentas publicitarias con gráficas de torta por cuenta, campaña y comunidad.',
  },
  {
    icon: Layers,
    category: 'ads',
    accent: '#FF2A85',
    accentText: '#FFFFFF',
    tag: 'Control Total',
    title: 'Control granular de Meta Ads',
    desc: 'Pausa o activa campañas y conjuntos, ajusta presupuestos diarios, detecta fatiga creativa, revisa rechazos y crea audiencias.',
  },
  {
    icon: Globe,
    category: 'content',
    accent: '#00D4FF',
    accentText: '#0B0B0F',
    tag: 'Multi-Red',
    title: 'Publicación simultánea',
    desc: 'Redacta una sola vez y publica al mismo tiempo en Páginas de Facebook, Instagram Business, Threads y difusión de WhatsApp.',
  },
  {
    icon: CalendarClock,
    category: 'content',
    accent: '#B8FF00',
    accentText: '#0B0B0F',
    tag: 'Nativo',
    title: 'Calendario y programación',
    desc: 'Programa publicaciones futuras con fecha y hora directamente mediante la API de Meta sin depender de herramientas externas.',
  },
  {
    icon: Inbox,
    category: 'messages',
    accent: '#FF2A85',
    accentText: '#FFFFFF',
    tag: 'Tiempo Real',
    title: 'Inbox unificado (Messenger & IG)',
    desc: 'Lee conversaciones, responde mensajes privados con chips de respuesta rápida y gestiona comentarios desde una sola bandeja.',
  },
  {
    icon: UserCheck,
    category: 'messages',
    accent: '#FFE600',
    accentText: '#0B0B0F',
    tag: 'CRM',
    title: 'Centro de Leads (Lead Ads)',
    desc: 'Visualiza prospectos de formularios instantáneos, actualiza su estado (Nuevo, Contactado, Cerrado) y contáctalos por WhatsApp.',
  },
  {
    icon: Zap,
    category: 'ads',
    accent: '#00D4FF',
    accentText: '#0B0B0F',
    tag: 'Auto-Piloto',
    title: 'Reglas y disparadores',
    desc: 'Reglas Si → Entonces para proteger tu ROAS o escalar presupuestos, y disparadores por palabra clave en comentarios hacia DMs.',
  },
  {
    icon: Wand2,
    category: 'messages',
    accent: '#B8FF00',
    accentText: '#0B0B0F',
    tag: 'Asistente IA',
    title: 'Estudio Creativo & PulSay IA',
    desc: 'Asistente flotante arrastrable con briefing automático al iniciar sesión, planificación semanal, copys y exportación CSV/PDF.',
  },
];

const CAP_FILTERS = [
  { id: 'all', label: 'Todo (8)', color: '#FFE600' },
  { id: 'ads', label: 'Analítica & Ads', color: '#FF2A85' },
  { id: 'content', label: 'Contenido & Redes', color: '#00D4FF' },
  { id: 'messages', label: 'Mensajes & IA', color: '#B8FF00' },
];

const ROADMAP = [
  {
    accent: '#FFE600',
    title: 'Acceso público multi-organización',
    desc: 'Tras completar la revisión de permisos de Meta, cualquier agencia o marca podrá conectar sus portafolios en 1 clic.',
  },
  {
    accent: '#00D4FF',
    title: 'Threads OAuth y WhatsApp Cloud API',
    desc: 'Conexión directa de flujos de publicación en Threads y envío de plantillas aprobadas de WhatsApp Business.',
  },
  {
    accent: '#FF2A85',
    title: 'Automatización continua 24/7',
    desc: 'Ejecución programada de reglas de puja, alertas de presupuesto y reportes ejecutivos periódicos.',
  },
];

export default function LoginScreen({
  configStatus,
  authError,
  themeMode,
  onThemeChange,
  artStyle,
  onArtStyleChange,
  onLoginSuccess,
}) {
  const [error, setError] = useState(authError || '');
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
  const [submitting, setSubmitting] = useState(false);

  // Campos de login y registro
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [activeChannelId, setActiveChannelId] = useState('ads');
  const [capFilter, setCapFilter] = useState('all');

  const activeChannel = CHANNELS.find((c) => c.id === activeChannelId) || CHANNELS[0];
  const visibleCaps = capFilter === 'all' ? CAPABILITIES : CAPABILITIES.filter((c) => c.category === capFilter);

  const handleMetaLogin = () => {
    setError('');
    if (!configStatus.metaConfigured) {
      setError('El acceso con Meta no está configurado.');
      return;
    }
    try {
      api.startMetaOAuth();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAccountLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.loginAccount({ email: loginEmail, password: loginPassword });
      onLoginSuccess?.(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccountRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.registerAccount({
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        company: regCompany,
        password: regPassword,
      });
      onLoginSuccess?.(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-daylight-mesh text-[#0B0B0F] flex flex-col">
      {/* Header Pop Art */}
      <header className="sticky top-0 z-20 min-h-16 py-2 bg-white border-b-[2.5px] border-[#0B0B0F] px-3.5 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <BrandLogo size={34} />
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">PulSay</span>
            <span className="hidden xl:inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#0866FF] text-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] -rotate-1 shrink-0">
              Meta Command Center
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-4 xl:gap-5 text-xs font-bold uppercase tracking-wide text-slate-700 shrink-0">
            <a href="#capacidades" className="hover:text-[#FF2A85] transition-colors whitespace-nowrap">Capacidades</a>
            <a href="#proyeccion" className="hover:text-[#0866FF] transition-colors whitespace-nowrap">Próximamente</a>
            <a href="./privacy.html" className="hover:text-[#0B0B0F] transition-colors whitespace-nowrap">Privacidad</a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ArtStyleDropdown value={artStyle} onChange={onArtStyleChange} />
            <ThemeNotch value={themeMode} onChange={onThemeChange} />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split: Propuesta Pop Art + Login */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-7 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">
          {/* Izquierda: Información del producto + Explorador interactivo */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0">
            <div className="pop-stamp bg-[#B8FF00] text-[#0B0B0F] text-[11px] -rotate-1 max-w-full">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Centro de mandos unificado para Meta</span>
            </div>

            <h1 className="font-display text-2xl min-[400px]:text-3xl sm:text-5xl font-extrabold text-slate-900 leading-[1.12] sm:leading-[1.08]">
              Gestiona, <span className="pop-mark-yellow">analiza</span> y{' '}
              <span className="pop-mark-pink">ejecuta</span> todo en{' '}
              <span className="pop-mark-meta">Meta</span> desde un solo lugar.
            </h1>

            <p className="text-sm sm:text-base text-slate-700 max-w-[58ch] leading-relaxed font-medium">
              PulSay conecta tus cuentas publicitarias, páginas de Facebook, perfiles de Instagram, Threads, WhatsApp, formularios de Lead Ads y mensajería para operar{' '}
              <span className="pop-underline">sin depender de servicios externos</span>.
            </p>

            {/* Selector interactivo de canales soportados */}
            <div className="space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Haz clic en un canal para explorar su poder:
              </div>
              <div className="flex flex-wrap gap-2">
                {CHANNELS.map((ch) => {
                  const active = ch.id === activeChannelId;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setActiveChannelId(ch.id)}
                      style={
                        active
                          ? { backgroundColor: ch.color, color: ch.text }
                          : undefined
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#0B0B0F] btn-tactile cursor-pointer ${
                        active
                          ? 'shadow-[3px_3px_0px_#0B0B0F] -translate-y-0.5'
                          : 'bg-white text-slate-800 hover:bg-[#FFF8D6] shadow-[2px_2px_0px_#0B0B0F]'
                      }`}
                    >
                      {ch.name}
                    </button>
                  );
                })}
              </div>

              {/* Caja de vista previa interactiva del canal seleccionado */}
              <div className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      style={{ backgroundColor: activeChannel.color, color: activeChannel.text }}
                      className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border-2 border-[#0B0B0F]"
                    >
                      {activeChannel.badge}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900">{activeChannel.name}</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{activeChannel.detail}</p>
                </div>
                <ArrowUpRight className="w-5 h-5 shrink-0 text-slate-900 hidden sm:block" />
              </div>
            </div>

            {/* Métricas resumen estilo serigrafía Warhol */}
            <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5 sm:gap-3 pt-1 max-w-lg">
              <div className="rounded-xl p-3 sm:p-3.5 bg-[#FFE600] text-[#0B0B0F] border-2 border-[#0B0B0F] shadow-[4px_4px_0px_#0B0B0F] min-w-0">
                <div className="font-metric text-lg sm:text-xl font-extrabold">100%</div>
                <div className="text-[11px] font-bold">Multi-cuenta aislado</div>
              </div>
              <div className="rounded-xl p-3 sm:p-3.5 bg-[#00D4FF] text-[#0B0B0F] border-2 border-[#0B0B0F] shadow-[4px_4px_0px_#0B0B0F] min-w-0">
                <div className="font-metric text-lg sm:text-xl font-extrabold">8</div>
                <div className="text-[11px] font-bold">Módulos integrados</div>
              </div>
              <div className="rounded-xl p-3 sm:p-3.5 bg-[#FF2A85] text-white border-2 border-[#0B0B0F] shadow-[4px_4px_0px_#0B0B0F] min-w-0">
                <div className="font-metric text-lg sm:text-xl font-extrabold">CSV/PDF</div>
                <div className="text-[11px] font-bold">Reportes en 1 clic</div>
              </div>
            </div>
          </div>

          {/* Derecha: Tarjeta de Inicio de Sesión Pop Art */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto lg:mx-0 lg:ml-auto">
            <div className="glass-panel rounded-2xl overflow-hidden">
              {/* Franja tricolor estilo serigrafía */}
              <div className="h-3 grid grid-cols-4 border-b-2 border-[#0B0B0F]">
                <div className="bg-[#FFE600]" />
                <div className="bg-[#FF2A85]" />
                <div className="bg-[#00D4FF]" />
                <div className="bg-[#B8FF00]" />
              </div>

              <div className="p-4 sm:p-7 space-y-4">
                {/* Selector de pestaña Iniciar sesión / Crear cuenta */}
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1 rounded-xl bg-[#FFFDF5] border-2 border-[#0B0B0F]">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('login');
                      setError('');
                    }}
                    className={`py-2 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-extrabold whitespace-nowrap flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      authTab === 'login'
                        ? 'bg-[#FFE600] text-[#0B0B0F] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5 shrink-0" /> Iniciar sesión
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('register');
                      setError('');
                    }}
                    className={`py-2 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-extrabold whitespace-nowrap flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      authTab === 'register'
                        ? 'bg-[#00D4FF] text-[#0B0B0F] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5 shrink-0" /> Crear cuenta
                  </button>
                </div>

                <div className="space-y-1">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                    {authTab === 'login' ? (
                      <>
                        Accede a tu <span className="pop-mark-yellow">cuenta</span>
                      </>
                    ) : (
                      <>
                        Registra tu <span className="pop-mark-cyan">perfil</span>
                      </>
                    )}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    {authTab === 'login'
                      ? 'Ingresa con tu cuenta de PulSay y luego conecta tus cuentas de Meta desde tu perfil.'
                      : 'Crea tu cuenta con tus datos de contacto; dentro del panel podrás vincular Meta en 1 clic.'}
                  </p>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-[#FFE600]/40 border-2 border-[#0B0B0F] flex items-start gap-2 text-xs font-bold text-[#0B0B0F]">
                    <AlertCircle className="w-4 h-4 text-[#FF2A85] shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {authTab === 'login' ? (
                  <form onSubmit={handleAccountLogin} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                        <Mail className="w-3 h-3" /> Correo electrónico
                      </label>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="tu@correo.com"
                        className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Contraseña
                      </label>
                      <input
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 px-4 rounded-xl pop-btn-primary text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer disabled:opacity-50"
                    >
                      <LogIn className="w-4 h-4" /> Entrar a PulSay
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleAccountRegister} className="space-y-2.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                        <User className="w-3 h-3" /> Nombre(s) y Apellidos
                      </label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Ej. James Mariano Aranda"
                        className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                          <Mail className="w-3 h-3" /> Correo
                        </label>
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="tu@correo.com"
                          className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                          <Phone className="w-3 h-3" /> Teléfono de contacto
                        </label>
                        <input
                          type="tel"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="+58 412 000 0000"
                          className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                          <Building2 className="w-3 h-3" /> Marca / Empresa
                        </label>
                        <input
                          type="text"
                          value={regCompany}
                          onChange={(e) => setRegCompany(e.target.value)}
                          placeholder="Opcional"
                          className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Contraseña (mín. 6)
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 px-4 rounded-xl pop-btn-primary text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer disabled:opacity-50"
                    >
                      <UserPlus className="w-4 h-4" /> Crear cuenta y entrar
                    </button>
                  </form>
                )}

                <div className="relative py-1">
                  <div className="border-t-2 border-[#0B0B0F]/15" />
                  <span className="absolute left-1/2 -translate-x-1/2 -top-2 bg-white px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    o acceso directo
                  </span>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleMetaLogin}
                    className="w-full py-3 px-4 rounded-xl pop-btn-meta text-sm flex items-center justify-center gap-2.5 btn-tactile cursor-pointer"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                    Continuar con Meta
                  </button>
                  <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-600">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#0866FF]" />
                    <span>OAuth 2.0 oficial · Sesión aislada por usuario</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Sección de capacidades actuales con filtro interactivo */}
        <section id="capacidades" className="border-t-[2.5px] border-[#0B0B0F] bg-white py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Todo lo que <span className="pop-mark-cyan">operas</span> dentro de{' '}
                  <span className="pop-mark-pink">PulSay</span>
                </h2>
                <p className="text-sm text-slate-600 font-medium">
                  Diseñado como un centro de mandos autónomo para no depender de plataformas de terceros.
                </p>
              </div>

              {/* Filtro interactivo de capacidades */}
              <div className="flex flex-wrap gap-2">
                {CAP_FILTERS.map((f) => {
                  const active = capFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCapFilter(f.id)}
                      style={active ? { backgroundColor: f.color, color: '#0B0B0F' } : undefined}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#0B0B0F] btn-tactile cursor-pointer ${
                        active
                          ? 'shadow-[3px_3px_0px_#0B0B0F]'
                          : 'bg-[#FFFDF5] text-slate-700 hover:bg-[#FFF4B8]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {visibleCaps.map((cap) => {
                const Icon = cap.icon;
                return (
                  <article
                    key={cap.title}
                    className="glass-panel pop-card-interactive rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        style={{ backgroundColor: cap.accent, color: cap.accentText }}
                        className="w-9 h-9 rounded-lg border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-center justify-center"
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 border border-[#0B0B0F] text-slate-800">
                        {cap.tag}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">{cap.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{cap.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sección de proyección / lo que permitirá */}
        <section id="proyeccion" className="border-t-[2.5px] border-[#0B0B0F] py-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Evolución de la <span className="pop-mark-lime">plataforma</span>
                </h2>
                <p className="text-xs text-slate-600 font-medium mt-1">
                  Capacidades que se activan progresivamente conforme la app de Meta pasa a modo público y verificado.
                </p>
              </div>
              <span className="pop-stamp bg-[#FFE600] text-[#0B0B0F] text-[11px]">
                <Download className="w-3.5 h-3.5" /> 100% Web · Acceso Directo
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {ROADMAP.map((item) => (
                <div key={item.title} className="glass-panel rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                    <span
                      style={{ backgroundColor: item.accent }}
                      className="w-5 h-5 rounded border-2 border-[#0B0B0F] flex items-center justify-center shrink-0"
                    >
                      <CheckCircle2 className="w-3 h-3 text-[#0B0B0F]" />
                    </span>
                    <span>{item.title}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-[2.5px] border-[#0B0B0F] bg-white py-5 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-600">
          <span>PulSay · Operado por EMPRENDIMIENTO JAMES ARANDA (RIF: J-508784014)</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <a href="./privacy.html" className="hover:text-[#FF2A85] transition-colors">Política de Privacidad</a>
            <a href="./data-deletion.html" className="hover:text-[#FF2A85] transition-colors">Eliminación de datos</a>
            <a href="./terms.html" className="hover:text-[#FF2A85] transition-colors">Términos</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
