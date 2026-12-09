import React, { useState } from 'react';
import { ShieldCheck, Users, AlertCircle, ArrowRight, BarChart3, Inbox, Layers, Zap } from 'lucide-react';
import { api } from '../api';
import BrandLogo from './BrandLogo';

export default function LoginScreen({ configStatus, authError, onLoginSuccess }) {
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
    <div className="min-h-[100dvh] bg-[#0B0A10] bg-dot-grid flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Halos Obsidian + Meta/IG Sunset */}
      <div className="absolute -top-40 -left-32 w-[520px] h-[520px] bg-[#1877F2]/20 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/4 -right-32 w-[480px] h-[480px] bg-[#DD2A7B]/16 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-36 left-1/3 w-[420px] h-[420px] bg-[#F58529]/12 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
        {/* Columna izquierda: Identidad PulSay */}
        <section className="lg:col-span-6 space-y-6 text-left hidden lg:block">
          <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-2xl glass-dock">
            <BrandLogo size={34} />
            <span className="font-display text-lg font-extrabold text-white tracking-tight">PulSay</span>
            <span className="text-[11px] px-2 py-0.5 rounded-md ig-sunset-gradient text-white font-semibold">
              Command Center
            </span>
          </div>

          <h1 className="font-display text-4xl xl:text-5xl font-bold text-white leading-[1.06]">
            Todo tu ecosistema Meta en un solo pulso.
          </h1>
          <p className="text-sm text-slate-300 max-w-[54ch] leading-relaxed">
            Supervisa campañas de Ads, automatiza reglas, responde DMs y Lead Ads, y programa publicaciones simultáneas en Facebook, Instagram, Threads y WhatsApp sin herramientas externas.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="glass-panel rounded-2xl p-4 space-y-1.5">
              <BarChart3 className="w-4 h-4 text-[#1877F2]" />
              <div className="text-xs font-semibold text-white">Analítica y tortas</div>
              <div className="text-[11px] text-slate-400">ROAS, gasto y comunidad cruzada.</div>
            </div>
            <div className="glass-panel rounded-2xl p-4 space-y-1.5">
              <Layers className="w-4 h-4 text-[#DD2A7B]" />
              <div className="text-xs font-semibold text-white">Publicación masiva</div>
              <div className="text-[11px] text-slate-400">FB, IG, Threads y WhatsApp a la vez.</div>
            </div>
            <div className="glass-panel rounded-2xl p-4 space-y-1.5">
              <Inbox className="w-4 h-4 text-[#8134AF]" />
              <div className="text-xs font-semibold text-white">Inbox + Leads CRM</div>
              <div className="text-[11px] text-slate-400">DMs, comentarios y prospectos.</div>
            </div>
            <div className="glass-panel rounded-2xl p-4 space-y-1.5">
              <Zap className="w-4 h-4 text-[#F58529]" />
              <div className="text-xs font-semibold text-white">Agente PulSay IA</div>
              <div className="text-[11px] text-slate-400">Briefing y acciones al iniciar sesión.</div>
            </div>
          </div>
        </section>

        {/* Columna derecha: Acceso */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto glass-panel rounded-[28px] p-7 sm:p-8">
          <div className="flex items-center gap-3.5 mb-6 lg:hidden">
            <BrandLogo size={42} />
            <div>
              <div className="font-display text-xl font-extrabold text-white tracking-tight">PulSay</div>
              <p className="text-xs text-slate-400">Centro de mandos para Meta</p>
            </div>
          </div>

          <h2 className="font-display text-xl font-bold text-white mb-1.5">Acceder a PulSay</h2>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Inicia sesión con tu cuenta de Meta para operar todas tus marcas y campañas.
          </p>

          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/25 flex items-start gap-2.5 text-xs text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleMetaLogin}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#1877F2] hover:bg-[#1464D0] text-white font-semibold text-sm flex items-center justify-center gap-2.5 btn-tactile shadow-[0_10px_30px_rgba(24,119,242,0.38)] cursor-pointer"
          >
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            Continuar con Meta (Facebook / Instagram)
          </button>

          <div className="mt-3 flex items-center justify-center text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1877F2]" />
              Acceso seguro multi-usuario · Sin configuraciones técnicas
            </span>
          </div>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[11px] text-slate-400 uppercase tracking-wider font-medium flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#DD2A7B]" /> Demo interactivo
            </span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <div className="space-y-2.5">
            <button
              onClick={() => handleDemoLogin('demo-admin')}
              disabled={loadingId !== null}
              className="w-full p-3.5 rounded-2xl glass-subtle hover:bg-white/[0.08] flex items-center justify-between text-left btn-tactile cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#1877F2]/20 border border-[#1877F2]/35 flex items-center justify-center text-xs font-bold text-[#60A5FA]">
                  JA
                </div>
                <div>
                  <div className="text-sm font-medium text-white">James — Admin multi-cuenta</div>
                  <div className="text-xs text-slate-400">3 cuentas publicitarias · FB, IG, Threads, WA</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#1877F2] shrink-0" />
            </button>

            <button
              onClick={() => handleDemoLogin('demo-client')}
              disabled={loadingId !== null}
              className="w-full p-3.5 rounded-2xl glass-subtle hover:bg-white/[0.08] flex items-center justify-between text-left btn-tactile cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#DD2A7B]/20 border border-[#DD2A7B]/35 flex items-center justify-center text-xs font-bold text-[#F472B6]">
                  SM
                </div>
                <div>
                  <div className="text-sm font-medium text-white">Sofía Martínez — Cliente</div>
                  <div className="text-xs text-slate-400">1 cuenta publicitaria (Boutique Luna) · IG/FB</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#DD2A7B] shrink-0" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
