import React, { useState } from 'react';
import { Sparkles, ShieldCheck, Users, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../api';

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
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl relative z-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">MetaPulse AI</h1>
            <p className="text-xs text-slate-400">Tus cuentas de Meta e IA en un solo lugar</p>
          </div>
        </div>

        <h2 className="text-lg font-semibold text-slate-100 mb-1">Bienvenido</h2>
        <p className="text-sm text-slate-400 mb-6">
          Inicia sesión con tu cuenta de Facebook o Instagram para ver tus métricas, mensajes, publicaciones y recibir ayuda de la IA.
        </p>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Botón principal: 1 clic con Meta */}
        <button
          onClick={handleMetaLogin}
          className="w-full py-3.5 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition shadow-lg shadow-blue-600/25 cursor-pointer"
        >
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          Continuar con Meta (Facebook / Instagram)
        </button>

        <div className="mt-2.5 flex items-center justify-center text-[11px] text-slate-500">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Inicio de sesión seguro · Sin configuraciones técnicas
          </span>
        </div>

        {/* Separador */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-xs text-slate-500 uppercase tracking-wider font-medium flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Probar Demo Interactivo
          </span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        <div className="space-y-2.5">
          <button
            onClick={() => handleDemoLogin('demo-admin')}
            disabled={loadingId !== null}
            className="w-full p-3.5 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between text-left transition cursor-pointer disabled:opacity-50"
          >
            <div>
              <div className="text-sm font-medium text-white">James — Admin Multi-Cuenta</div>
              <div className="text-xs text-slate-400">3 cuentas publicitarias + 2 páginas FB/IG</div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            onClick={() => handleDemoLogin('demo-client')}
            disabled={loadingId !== null}
            className="w-full p-3.5 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between text-left transition cursor-pointer disabled:opacity-50"
          >
            <div>
              <div className="text-sm font-medium text-white">Sofía Martínez — Cliente</div>
              <div className="text-xs text-slate-400">1 cuenta publicitaria (Boutique Luna) + 1 IG/FB</div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  );
}
