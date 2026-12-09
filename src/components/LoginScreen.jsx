import React, { useState } from 'react';
import { ShieldCheck, Users, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../api';
import BrandLogo from './BrandLogo';

export default function LoginScreen({ configStatus, authError, onLoginSuccess }) {
  const [loadingId, setLoadingId] = useState(null);
  const [error, setError] = useState(authError || '');

  const handleMetaLogin = () => {
    setError('');
    if (!configStatus.metaConfigured) {
      setError(
        'El acceso directo con Meta aún está siendo activado por el administrador de la plataforma. Por ahora puedes entrar con un clic usando el Demo Interactivo abajo.'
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
    <div className="min-h-screen bg-[#070912] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambientación Glass Meta + Instagram */}
      <div className="absolute -top-36 -left-36 w-[480px] h-[480px] bg-[#0866FF]/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 -right-32 w-[420px] h-[420px] bg-[#E1306C]/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-36 left-1/3 w-[380px] h-[380px] bg-[#833AB4]/15 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md glass-panel rounded-3xl p-8 relative z-10">
        <div className="flex items-center gap-3.5 mb-7">
          <BrandLogo size={44} />
          <div>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">Pulsay</h1>
            <p className="text-xs text-slate-400">Suite unificada para Meta, Facebook e Instagram</p>
          </div>
        </div>

        <h2 className="font-display text-lg font-semibold text-white mb-1.5">Bienvenido</h2>
        <p className="text-sm text-slate-400 mb-6 leading-relaxed">
          Conecta tus cuentas de Meta para analizar métricas cruzadas, responder mensajes y gestionar campañas desde un solo panel.
        </p>

        {error && (
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/25 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Botón oficial Meta */}
        <button
          onClick={handleMetaLogin}
          className="w-full py-3.5 px-4 rounded-2xl bg-[#0866FF] hover:bg-[#0758DE] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition shadow-[0_8px_28px_rgba(8,102,255,0.35)] cursor-pointer"
        >
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          Continuar con Meta (Facebook / Instagram)
        </button>

        <div className="mt-3 flex items-center justify-center text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0866FF]" />
            Inicio de sesión seguro · Acceso multi-usuario
          </span>
        </div>

        {/* Separador */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] text-slate-400 uppercase tracking-wider font-medium flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#E1306C]" /> Probar Demo Interactivo
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <div className="space-y-2.5">
          <button
            onClick={() => handleDemoLogin('demo-admin')}
            disabled={loadingId !== null}
            className="w-full p-3.5 rounded-2xl glass-subtle hover:bg-white/[0.07] flex items-center justify-between text-left transition cursor-pointer disabled:opacity-50"
          >
            <div>
              <div className="text-sm font-medium text-white">James — Admin Multi-Cuenta</div>
              <div className="text-xs text-slate-400">3 cuentas publicitarias + FB, IG, Threads y WhatsApp</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#0866FF]" />
          </button>

          <button
            onClick={() => handleDemoLogin('demo-client')}
            disabled={loadingId !== null}
            className="w-full p-3.5 rounded-2xl glass-subtle hover:bg-white/[0.07] flex items-center justify-between text-left transition cursor-pointer disabled:opacity-50"
          >
            <div>
              <div className="text-sm font-medium text-white">Sofía Martínez — Cliente</div>
              <div className="text-xs text-slate-400">1 cuenta publicitaria (Boutique Luna) + IG/FB</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#E1306C]" />
          </button>
        </div>
      </div>
    </div>
  );
}
