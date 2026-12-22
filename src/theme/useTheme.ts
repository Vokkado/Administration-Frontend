import { useSyncExternalStore } from 'react';

/** Modo claro u oscuro. Vive en <html data-theme>; public/theme.js lo pone antes del primer dibujo. */
export type Theme = 'light' | 'dark';

const KEY = 'panel.theme';
const listeners = new Set<() => void>();

const read = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

function apply(theme: Theme) {
  if (theme === 'dark') document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  listeners.forEach((notify) => notify());
}

function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Sin almacenamiento (modo privado): vale hasta recargar.
  }
  apply(theme);
}

// Si se cambia en otra pestaña del panel, esta acompaña.
window.addEventListener('storage', (event) => {
  if (event.key === KEY) apply(event.newValue === 'dark' ? 'dark' : 'light');
});

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, read);
  return { theme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') };
}
