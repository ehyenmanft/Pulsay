import React, { useState } from 'react';
import { Sparkles, ShieldCheck, Users, AlertCircle, ArrowRight, Settings, KeyRound, X } from 'lucide-react';
import { api } from '../api';

export default function LoginScreen({ configStatus, authError, onLoginSuccess, onConfigUpdated }) {
  const [loadingId, setLoadingId] = useState(null);
  const [error, setError] = useState(authError || '');
  const [showSettings, setShowSettings] = useState(false);
  const [showTokenInput, setShowTokenInput] = useState(false);
  const [manualToken, setManualToken] = useState('');

  const [metaAppId, setMetaAppId] = useState(configStatus.config?.metaAppId || '');
  const [geminiApiKey, setGeminiApiKey] = useState(configStatus.config?.geminiApiKey || '');

  const handleMetaLogin = () => {
    setError('');
    try {
      api.startMetaOAuth();
    } catch (err) {
      setError(err.message);
      setShowSettings(true);
    }
  };

  const handleTokenLogin = async (e) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    setError('');
    setLoadingId('token');
    try {
      const res = await api.loginWithToken(manualToken);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingId(null);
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

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const updated = await api.saveConfig({
      metaAppId: metaAppId.trim(),
      geminiApiKey: geminiApiKey.trim(),
    });
    onConfigUpdated(updated);
    setShowSettings(false);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl relative z-10">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">MetaPulse AI</h1>
              <p className="text-xs text-slate-400">Dashboard Multi-Cuenta + Gemini</p>
            </div>
          </div>

          <button
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
            title="Configurar Meta App ID y Gemini API Key"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        <h2 className="text-lg font-semibold text-slate-100 mb-1">Inicia sesión para continuar</h2>
        <p className="text-sm text-slate-400 mb-6">
          Cada usuario accede únicamente a sus propias cuentas publicitarias, páginas de Facebook e Instagram conectadas.
        </p>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Botón oficial Meta OAuth */}
        <button
          onClick={handleMetaLogin}
          className="w-full py-3 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition shadow-lg shadow-blue-600/25 cursor-pointer"
        >
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          Continuar con Meta (Facebook / Instagram)
        </button>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 px-1">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            OAuth 2.0 Web
          </span>
          <button
            onClick={() => setShowTokenInput((v) => !v)}
            className="text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <KeyRound className="w-3 h-3" /> Usar Token directo
          </button>
        </div>

        {showTokenInput && (
          <form onSubmit={handleTokenLogin} className="mt-3 p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <input
              type="password"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="Pega tu Meta User / System User Token..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={loadingId === 'token' || !manualToken.trim()}
              className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer disabled:opacity-40"
            >
              Conectar con Token
            </button>
          </form>
        )}

        {/* Separador */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-xs text-slate-500 uppercase tracking-wider font-medium flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Modo Demo Multi-Usuario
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

      {/* Modal de Configuración de APIs */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSettings}
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Configuración Web (GitHub Pages)</h3>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Tus credenciales se guardan únicamente en el navegador (`localStorage`) de cada usuario.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Meta App ID (para botón "Continuar con Meta")</label>
              <input
                type="text"
                value={metaAppId}
                onChange={(e) => setMetaAppId(e.target.value)}
                placeholder="Ej. 123456789012345"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
              <p className="text-[11px] text-slate-500">
                En Meta for Developers agrega como Redirect URI:{' '}
                <code className="text-blue-400">{window.location.origin + window.location.pathname}</code>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Gemini API Key (Google AI Studio)</label>
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIza..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white cursor-pointer"
              >
                Guardar configuración
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
