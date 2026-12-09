import { applyArtStyle, getSavedArtStyle } from './artStyles';

const LS_THEME = 'pulsay_theme_v1';

export function getSavedTheme() {
  try {
    return localStorage.getItem(LS_THEME) || 'light';
  } catch {
    return 'light';
  }
}

export function resolveTheme(mode) {
  if (mode === 'system') {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return mode === 'dark' ? 'dark' : 'light';
}

export function applyTheme(mode, artStyleId) {
  try {
    localStorage.setItem(LS_THEME, mode);
  } catch {
    // ignore
  }
  const effective = resolveTheme(mode);
  document.documentElement.setAttribute('data-theme', effective);
  applyArtStyle(artStyleId || getSavedArtStyle(), effective);
  return effective;
}
