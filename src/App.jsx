import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from './api';
import LoginScreen from './components/LoginScreen';
import { applyTheme, getSavedTheme, resolveTheme } from './theme';
import { applyArtStyle, getSavedArtStyle } from './artStyles';

const Dashboard = lazy(() => import('./components/Dashboard'));

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [configStatus, setConfigStatus] = useState({ metaConfigured: false, geminiConfigured: false, config: {} });
  const [authError, setAuthError] = useState('');
  const [themeMode, setThemeMode] = useState(getSavedTheme);
  const [artStyle, setArtStyle] = useState(getSavedArtStyle);

  const handleThemeChange = (nextMode) => {
    setThemeMode(nextMode);
    applyTheme(nextMode, artStyle);
  };

  const handleArtStyleChange = (nextStyle) => {
    setArtStyle(nextStyle);
    applyArtStyle(nextStyle, resolveTheme(themeMode));
  };

  useEffect(() => {
    applyTheme(themeMode, artStyle);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get('auth_error') || params.get('error_description');
    if (err) {
      setAuthError(err);
      window.history.replaceState({}, '', window.location.pathname);
    }

    Promise.all([api.getMe(), api.getConfigStatus()])
      .then(([meRes, cfgRes]) => {
        if (meRes.authenticated) setUser(meRes.user);
        setConfigStatus(cfgRes);
      })
      .catch((e) => setAuthError(e.message))
      .finally(() => setChecking(false));
  }, []);

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
  };

  if (checking) {
    return (
      <div className="min-h-[100dvh] bg-daylight-mesh flex items-center justify-center text-slate-600 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0866FF]" />
        Cargando PulSay...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        configStatus={configStatus}
        authError={authError}
        themeMode={themeMode}
        onThemeChange={handleThemeChange}
        artStyle={artStyle}
        onArtStyleChange={handleArtStyleChange}
        onLoginSuccess={(loggedUser) => setUser(loggedUser)}
        onConfigUpdated={(updated) => setConfigStatus(updated)}
      />
    );
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-daylight-mesh flex items-center justify-center text-slate-600 gap-2 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#0866FF]" />
          Cargando panel de PulSay...
        </div>
      }
    >
      <Dashboard
        user={user}
        configStatus={configStatus}
        themeMode={themeMode}
        onThemeChange={handleThemeChange}
        artStyle={artStyle}
        onArtStyleChange={handleArtStyleChange}
        onUserUpdated={(updatedUser) => setUser(updatedUser)}
        onLogout={handleLogout}
      />
    </Suspense>
  );
}
