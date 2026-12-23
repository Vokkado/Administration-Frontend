import { lazy, type ComponentType } from 'react';

const RELOADED_KEY = 'panel.reloadedAt';
/** Si ya se recargó hace menos que esto, recargar otra vez no lo va a arreglar: se muestra el error. */
const RELOAD_WAIT_MS = 30_000;

function reloadOnce(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOADED_KEY) ?? 0);
    if (Date.now() - last < RELOAD_WAIT_MS) return false;
    sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
  } catch {
    // Sin almacenamiento no se puede saber si ya se recargó: mejor no arriesgar una recarga sin fin.
    return false;
  }
  window.location.reload();
  return true;
}

/**
 * Una pantalla que se baja recién al entrar. Cada publicación cambia el nombre de los archivos, así que una pestaña
 * abierta desde antes pide uno que ya no existe: ahí se recarga la página sola, una vez, y trae la versión nueva.
 */
export function lazyPage<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(async () => {
    try {
      return { default: (await load())[name] };
    } catch (error) {
      // Mientras el navegador recarga, queda la pantalla de carga.
      if (reloadOnce()) return new Promise<never>(() => undefined);
      throw error;
    }
  });
}
