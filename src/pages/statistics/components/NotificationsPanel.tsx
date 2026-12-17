import { useEffect, useState } from 'react';
import { LoadingSpinner, NotificationBanner } from '../../../components/ui';
import { AppMetricsService, type NotificationsReport } from '../../../services/appMetrics.service';
import { Segmented, Tile } from './MetricControls';

const PERIODS = [{ value: '30', label: '30 días' }, { value: '60', label: '60 días' }, { value: '90', label: '90 días' }];
const TYPES: Record<string, string> = { PRODUCT_APPROVED: 'Producto validado', BROADCAST: 'Mensaje a todos' };
const day = (iso: string) => new Date(iso).toLocaleDateString('es-UY', { day: '2-digit', month: '2-digit', timeZone: 'America/Montevideo' });

export function NotificationsPanel() {
  const [days, setDays] = useState('30');
  const [data, setData] = useState<NotificationsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    AppMetricsService.getNotifications(days)
      .then((d) => { if (alive) { setData(d); setError(false); } })
      .catch(() => { if (alive) { setData(null); setError(true); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [days]);

  const sum = (key: 'sent' | 'failed' | 'noPhone') => (data?.types ?? []).reduce((n, t) => n + t[key], 0);

  return (
    <>
      <div className="activity-toolbar"><Segmented label="Período" value={days} options={PERIODS} onChange={setDays} /></div>
      {error && <NotificationBanner type="error" message="No se pudieron cargar las notificaciones. Probá de nuevo en unos segundos." />}
      {loading && !data && <LoadingSpinner />}

      {data && (
        <div className={loading ? 'activity-updating' : undefined} aria-busy={loading}>
          <div className="activity-tiles">
            <Tile label="Salieron" value={sum('sent')} detail={`Teléfonos a los que se mandó un aviso en ${data.days} días`} />
            <Tile label="Fallaron" value={sum('failed')} detail="Teléfonos a los que no se pudo mandar" />
            <Tile label="Sin teléfono" value={sum('noPhone')} detail="Avisos para alguien sin notificaciones activas, o con iPhone" />
            <Tile label="Les podemos avisar" value={data.reach.android + data.reach.ios}
              detail={`Android: ${data.reach.android}. iPhone: ${data.reach.ios}${data.reach.ios === 0 ? ' (falta configurarlo con Apple)' : ''}`} />
          </div>

          <section className="activity-card">
            <h3>Por tipo de aviso</h3>
            <p className="activity-muted">Se registra desde diciembre de 2026. Cuántas se abren todavía no se mide: necesita una versión nueva de la app.</p>
            {data.types.length === 0 ? <p className="activity-muted">Ningún aviso en este período.</p> : (
              <table className="activity-table activity-table-text">
                <thead><tr><th>Aviso</th><th>Salieron</th><th>Fallaron</th><th>Sin teléfono</th><th>Último</th></tr></thead>
                <tbody>
                  {data.types.map((t) => (
                    <tr key={t.type}>
                      <td>{TYPES[t.type] ?? 'Otros avisos'}</td>
                      <td data-label="Salieron">{t.sent}</td>
                      <td data-label="Fallaron">{t.failed}</td>
                      <td data-label="Sin teléfono">{t.noPhone}</td>
                      <td data-label="Último">{day(t.last)}</td>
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
