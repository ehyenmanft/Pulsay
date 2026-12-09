import React, { useState } from 'react';
import { ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../api';
import BrandLogo from './BrandLogo';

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
    <div className="min-h-[100dvh] bg-daylight-mesh flex flex-col justify-between p-4 sm:p-8">
      {/* Barra superior minimalista */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandLogo size={32} />
          <span className="font-display text-base font-bold text-slate-900">PulSay</span>
        </div>
        <select
          aria-label="Seleccionar tema"
          value={themeMode}
          onChange={(e) => onThemeChange(e.target.value)}
          className="glass-panel rounded-lg px-2.5 py-1.5 text-xs text-slate-700 cursor-pointer"
        >
          <option value="light">Claro</option>
          <option value="dark">Oscuro</option>
          <option value="system">Auto</option>
        </select>
      </div>

      {/* Tarjeta central limpia */}
      <main className="w-full max-w-[400px] mx-auto my-8">
        <div className="glass-panel rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-slate-900">Acceder a PulSay</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Gestiona tus cuentas publicitarias, páginas, mensajes y programación de Meta desde un solo lugar.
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
              <span>Acceso seguro multi-usuario · Facebook e Instagram</span>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-2.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Entrar con cuenta demo
            </div>

            <button
              onClick={() => handleDemoLogin('demo-admin')}
              disabled={loadingId !== null}
              className="w-full p-3 rounded-lg glass-subtle hover:bg-white flex items-center justify-between text-left btn-tactile cursor-pointer disabled:opacity-50"
            >
              <div>
                <div className="text-xs font-semibold text-slate-900">James — Admin multi-cuenta</div>
                <div className="text-[11px] text-slate-500">3 cuentas Ads · FB, IG, Threads y WhatsApp</div>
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
      </main>

      <footer className="w-full max-w-5xl mx-auto text-center text-[11px] text-slate-500">
        PulSay · Meta Ads, Publicaciones, Mensajes y Automatización
      </footer>
    </div>
  );
}
