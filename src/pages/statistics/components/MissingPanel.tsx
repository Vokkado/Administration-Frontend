import { useEffect, useState } from 'react';
import { LoadingSpinner, NotificationBanner } from '../../../components/ui';
import { AppMetricsService, type MissingReport } from '../../../services/appMetrics.service';
import { Segmented, Tile } from './MetricControls';

const PERIODS = [{ value: '30', label: '30 días' }, { value: '60', label: '60 días' }, { value: '90', label: '90 días' }];
const day = (iso: string) => new Date(iso).toLocaleDateString('es-UY', { day: '2-digit', month: '2-digit', timeZone: 'America/Montevideo' });

/** Qué vio la persona la última vez que se buscó. */
function outcome(s: { exact: number; total: number }) {
  if (s.total === 0) return 'Nada';
  if (s.exact === 0) return 'Solo parecidos';
  return `${s.exact} ${s.exact === 1 ? 'producto' : 'productos'}`;
}

export function MissingPanel() {
  const [days, setDays] = useState('30');
  const [includeTeam, setIncludeTeam] = useState(false);
  const [data, setData] = useState<MissingReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    AppMetricsService.getMissing(days, includeTeam)
      .then((d) => { if (alive) { setData(d); setError(false); } })
      .catch(() => { if (alive) { setData(null); setError(true); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [days, includeTeam]);

  return (
    <>
      <div className="activity-toolbar">
        <Segmented label="Cuentas" value={includeTeam ? 'con' : 'sin'}
          options={[{ value: 'sin', label: 'Sin socios' }, { value: 'con', label: 'Con socios' }]}
          onChange={(v) => setIncludeTeam(v === 'con')} />
        <Segmented label="Período" value={days} options={PERIODS} onChange={setDays} />
      </div>
      {error && <NotificationBanner type="error" message="No se pudo cargar lo que buscan. Probá de nuevo en unos segundos." />}
      {loading && !data && <LoadingSpinner />}

      {data && (
        <div className={loading ? 'activity-updating' : undefined} aria-busy={loading}>
          <div className="activity-tiles">
            <Tile label="Códigos que no teníamos" value={data.totals.codes} detail={`Distintos, escaneados en ${data.days} días`} />
            <Tile label="Ya los cargamos" value={data.totals.loaded} detail="De esos códigos, los que hoy están en el catálogo" />
            <Tile label="Búsquedas" value={data.totals.searches} detail={`En el buscador de productos, en ${data.days} días`} />
            <Tile label="Sin coincidencia" value={data.totals.noMatch} detail="Búsquedas en las que no estaba lo que escribieron" />
          </div>

          <section className="activity-card">
            <h3>Códigos escaneados que faltan</h3>
            <p className="activity-muted">Primero los que siguen faltando, por cantidad de veces. Hasta 100.</p>
            {data.barcodes.length === 0 ? <p className="activity-muted">Ninguno en este período.</p> : (
              <table className="activity-table activity-table-text">
                <thead><tr><th>Código</th><th>Veces</th><th>Última vez</th></tr></thead>
                <tbody>
                  {data.barcodes.map((b) => (
                    <tr key={b.barcode}>
                      <td>{b.barcode}{b.productId && <small>Ya cargado: {b.productName || 'sin nombre'}</small>}</td>
                      <td data-label="Veces">{b.times}</td>
                      <td data-label="Última vez">{day(b.last)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="activity-card">
            <h3>Lo que escriben en el buscador</h3>
            <p className="activity-muted">Primero lo que no encontró nada. “Solo parecidos”: aparecieron otros productos, no el que escribieron. Hasta 100.</p>
            {data.searches.length === 0 ? <p className="activity-muted">Ninguna búsqueda en este período.</p> : (
              <table className="activity-table activity-table-text">
                <thead><tr><th>Búsqueda</th><th>Encontró</th><th>Veces</th><th>Última vez</th></tr></thead>
                <tbody>
                  {data.searches.map((s) => (
                    <tr key={s.term}>
                      <td>{s.term}</td>
                      <td data-label="Encontró">{outcome(s)}</td>
                      <td data-label="Veces">{s.times}</td>
                      <td data-label="Última vez">{day(s.last)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </>
  );
}
