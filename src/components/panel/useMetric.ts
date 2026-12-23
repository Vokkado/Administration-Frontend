import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

export interface Metric<T> { data: T | null; loading: boolean; error: string | null }

/** Lo comparten todos los informes de la pantalla: el botón de actualizar los vuelve a pedir juntos. */
const shared = { round: 0, waiting: 0, listeners: new Set<() => void>() };
const tell = () => shared.listeners.forEach((listener) => listener());
const listen = (listener: () => void) => { shared.listeners.add(listener); return () => { shared.listeners.delete(listener); }; };
const refreshAll = () => { shared.round += 1; tell(); };

/** Volver a pedir todo lo que se ve, sin perder filtros, página ni lo que esté abierto. busy: hay algo llegando. */
export function useRefresh() {
  const busy = useSyncExternalStore(listen, () => shared.waiting > 0);
  return { busy, refresh: refreshAll };
}

/**
 * Pide un informe y lo vuelve a pedir cuando cambia `asked` (los filtros) o se toca actualizar. Mientras llega el nuevo se sigue viendo el
 * anterior. Con `asked` en null no pide nada. Con `every` (ms) se actualiza solo, sin que se note, mientras la pestaña se ve.
 * `reload` hace lo mismo a pedido, por ejemplo después de guardar.
 */
export function useMetric<T>(asked: string | null, load: () => Promise<T>, failMessage: string, every = 0): Metric<T> & { reload: () => Promise<void> } {
  const round = useSyncExternalStore(listen, () => shared.round);
  const key = asked === null ? null : `${round}|${asked}`;
  const [state, setState] = useState<{ key: string | null; data: T | null; error: string | null }>({ key: null, data: null, error: null });
  const latest = useRef(load);
  useEffect(() => { latest.current = load; });

  useEffect(() => {
    if (key === null) return;
    let alive = true;
    let waiting = true;
    const done = () => { if (waiting) { waiting = false; shared.waiting -= 1; tell(); } };
    shared.waiting += 1;
    tell();
    latest.current()
      .then((data) => { if (alive) setState({ key, data, error: null }); })
      .catch((e) => { if (alive) setState({ key, data: null, error: e?.response?.status === 429 ? e.response.data?.message : failMessage }); })
      .finally(done);
    return () => { alive = false; done(); };
  }, [key, failMessage]);

  const reload = useCallback(async () => {
    if (key === null) return;
    const data = await latest.current();
    setState((s) => (s.key === null || s.key === key ? { key, data, error: null } : s));
  }, [key]);
  useEffect(() => {
    if (!every) return;
    let busy = false;
    const tick = () => {
      if (busy || document.visibilityState !== 'visible') return;
      busy = true;
      reload().catch(() => undefined).finally(() => { busy = false; }); // si falla, sigue lo último
    };
    const timer = setInterval(tick, every);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [every, reload]);

  return { data: state.data, error: state.error, loading: key !== null && state.key !== key, reload };
}
