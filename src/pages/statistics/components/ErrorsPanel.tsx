import { useEffect, useState } from 'react';
import { LoadingSpinner, NotificationBanner } from '../../../components/ui';
import { AppMetricsService, type ErrorsReport } from '../../../services/appMetrics.service';
import { MetricLine } from './MetricLine';
import { Segmented, Tile } from './MetricControls';
import { PhoneErrors } from './PhoneErrors';

const PERIODS = [{ value: '1', label: '24 horas' }, { value: '7', label: '7 días' }, { value: '30', label: '30 días' }];

const PLACES = [{ value: 'servidor', label: 'Servidor' }, { value: 'telefono', label: 'Teléfono' }];

const number = (n: number) => n.toLocaleString('es-UY');
const time = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1).replace('.', ',')} s`);
/** Se redondea para abajo: con un solo error no puede decir 100 %. */
const okRate = (errors: number, requests: number) => (requests
  ? `${(Math.floor((1 - errors / requests) * 10000) / 100).toFixed(2).replace('.', ',')} %` : '–');
const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const when = (iso: string | null) => (iso
  ? new Date(iso).toLocaleString('es-UY', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  : '–');
/** Los ids largos no dicen nada: se muestran como "…". */
const shortPath = (path: string) => path.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, '…').replace(/^\/api/, '') || '/';

export function ErrorsPanel() {
  const [where, setWhere] = useState('servidor');
  const [days, setDays] = useState('7');

  return (
    <>
      <div className="activity-toolbar">
        <Segmented label="Dónde" value={where} options={PLACES} onChange={setWhere} />
        <Segmented label="Período" value={days} options={PERIODS} onChange={setDays} />
      </div>
      {where === 'telefono' ? <PhoneErrors days={days} /> : <ServerErrors days={days} />}
    </>
  );
}

function ServerErrors({ days }: { days: string }) {
  const [data, setData] = useState<ErrorsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    AppMetricsService.getErrors(days)
      .then((d) => { if (alive) { setData(d); setError(null); } })
      .catch((e) => { if (alive) { setData(null); setError(e?.response?.data?.message || 'No se pudieron leer los errores.'); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [days]);

  return (
    <>
      {error && <NotificationBanner type="error" message={error} />}
      {loading && !data && <LoadingSpinner />}

      {data && (
        <div className={loading ? 'activity-updating' : undefined} aria-busy={loading}>
          <div className="activity-tiles">
            <Tile label="Errores" value={number(data.errors)} detail="Pedidos que fallaron por un problema del servidor" />
            <Tile label="Salieron bien" value={okRate(data.errors, data.requests)} detail={`De ${number(data.requests)} pedidos de la app, el panel y el portal`} />
            <Tile label="Demora habitual" value={time(data.p50)} detail="La mitad de los pedidos tarda esto o menos" />
            <Tile label="Los más lentos" value={time(data.p95)} detail="1 de cada 20 pedidos tarda más que esto" />
          </div>

          {data.byDay.length > 1 && (
            <section className="activity-card">
              <h3>Errores por día</h3>
              <MetricLine hint="Tocá un punto para ver el detalle."
                points={data.byDay.map((d) => ({
                  key: d.day, label: dayMonth(d.day), value: d.errors,
                  detail: `${dayMonth(d.day)}: ${d.errors} ${d.errors === 1 ? 'error' : 'errores'} en ${number(d.requests)} pedidos`,
                }))} />
            </section>
          )}

          <section className="activity-card">
            <h3>Qué falló</h3>
            {data.problems.length === 0 ? <p className="activity-muted">Ningún error en este período.</p> : (
              <table className="activity-table activity-table-text">
                <thead><tr><th>Error</th><th>Veces</th><th>Usuarios</th><th>Última vez</th></tr></thead>
                <tbody>
                  {data.problems.map((p) => (
                    <tr key={`${p.method}-${p.message}`}>
                      <td>{p.message}<small>{p.method} {shortPath(p.path)}</small></td>
                      <td data-label="Veces">{p.count}</td>
                      <td data-label="Usuarios">{p.users || '–'}</td>
                      <td data-label="Última vez">{when(p.last)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="activity-card">
            <h3>Lo que más demora</h3>
            <p className="activity-muted">1 de cada 20 veces tarda más que esto. Solo lo que se usó 10 veces o más.</p>
            <table className="activity-table activity-table-text">
              <thead><tr><th>Pedido</th><th>Veces</th><th>Demora</th></tr></thead>
              <tbody>
                {data.slow.map((s) => (
                  <tr key={`${s.method}-${s.route}`}>
                    <td>{s.method} {shortPath(s.route)}</td>
                    <td data-label="Veces">{number(s.count)}</td>
                    <td data-label="Demora">{time(s.p95)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </>
  );
}
