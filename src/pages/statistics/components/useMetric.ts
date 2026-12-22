import { useEffect, useRef, useState } from 'react';

export interface Metric<T> { data: T | null; loading: boolean; error: string | null }

/**
 * Pide un informe y lo vuelve a pedir cuando cambia `key` (los filtros). Mientras llega el nuevo se sigue viendo el
 * anterior. Con `key` en null no pide nada.
 */
export function useMetric<T>(key: string | null, load: () => Promise<T>, failMessage: string): Metric<T> {
  const [state, setState] = useState<{ key: string | null; data: T | null; error: string | null }>({ key: null, data: null, error: null });
  const latest = useRef(load);
  useEffect(() => { latest.current = load; });

  useEffect(() => {
    if (key === null) return;
    let alive = true;
    latest.current()
      .then((data) => { if (alive) setState({ key, data, error: null }); })
      .catch((e) => { if (alive) setState({ key, data: null, error: e?.response?.status === 429 ? e.response.data?.message : failMessage }); });
    return () => { alive = false; };
  }, [key, failMessage]);

  return { data: state.data, error: state.error, loading: key !== null && state.key !== key };
}
