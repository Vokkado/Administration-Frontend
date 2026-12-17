import { useEffect, useState } from 'react';
import { LoadingSpinner, NotificationBanner } from '../../../components/ui';
import { AppMetricsService, type NotificationsReport } from '../../../services/appMetrics.service';
import { MetricSelect, Segmented, Tile } from './MetricControls';
import { PUSH_STATUS } from './devices';

const PERIODS = [{ value: '30', label: '30 días' }, { value: '60', label: '60 días' }, { value: '90', label: '90 días' }];
const TYPES: Record<string, string> = { PRODUCT_APPROVED: 'Producto validado', BROADCAST: 'Mensaje a todos' };
const STATUSES = ['opened', 'ignored', 'unknown', 'noPhone', 'failed'];
const when = (iso: string) => new Date(iso).toLocaleString('es-UY', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Montevideo',
});

export function NotificationsPanel() {
  const [days, setDays] = useState('30');
  const [includeTeam, setIncludeTeam] = useState(false);
  const [status, setStatus] = useState('');
  const [data, setData] = useState<NotificationsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    AppMetricsService.getNotifications(days, includeTeam)
      .then((d) => { if (alive) { setData(d); setError(false); } })
      .catch(() => { if (alive) { setData(null); setError(true); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [days, includeTeam]);

  const sum = (key: 'sent' | 'opened' | 'ignored' | 'unknown') => (data?.types ?? []).reduce((n, t) => n + t[key], 0);
  const people = (data?.people ?? []).filter((p) => !status || p.status === status);

  return (
    <>
      <div className="activity-toolbar">
        <Segmented label="Cuentas" value={includeTeam ? 'con' : 'sin'}
          options={[{ value: 'sin', label: 'Sin socios' }, { value: 'con', label: 'Con socios' }]}
          onChange={(v) => setIncludeTeam(v === 'con')} />
        <Segmented label="Período" value={days} options={PERIODS} onChange={setDays} />
      </div>
      {error && <NotificationBanner type="error" message="No se pudieron cargar las notificaciones. Probá de nuevo en unos segundos." />}
      {loading && !data && <LoadingSpinner />}

      {data && (
        <div className={loading ? 'activity-updating' : undefined} aria-busy={loading}>
          <h3 className="activity-section">A quién le podemos avisar</h3>
          <div className="activity-tiles">
            <Tile label="Activadas" value={data.reach.on} detail={`De ${data.reach.people} personas que usaron la app en ${data.days} días. Android: ${data.reach.android}. iPhone: ${data.reach.ios}`} />
            <Tile label="Apagadas" value={data.reach.off} detail="Las apagaron desde la app, o su teléfono dejó de recibirlas" />
            <Tile label="Sin registrar" value={data.reach.none} detail="No dieron permiso, o tienen iPhone (falta configurarlo con Apple)" />
          </div>

          <h3 className="activity-section">Qué pasó con cada aviso</h3>
          <div className="activity-tiles">
            <Tile label="Llegaron" value={sum('sent')} detail={`Personas a las que se les mandó un aviso en ${data.days} días`} />
            <Tile label="Entraron" value={sum('opened')} detail="Tocaron el aviso" />
            <Tile label="No entraron" value={sum('ignored')} detail="Les llegó y no lo tocaron" />
            <Tile label="No se sabe" value={sum('unknown')} detail="Tienen una versión de la app que todavía no avisa si lo tocaron" />
          </div>

          <section className="activity-card">
            <h3>Por tipo de aviso</h3>
            {data.types.length === 0 ? <p className="activity-muted">Ningún aviso en este período. Se registran desde diciembre de 2026.</p> : (
              <table className="activity-table activity-table-text">
                <thead><tr><th>Aviso</th><th>Llegaron</th><th>Entraron</th><th>No entraron</th><th>No se sabe</th><th>Fallaron</th><th>Sin notificaciones</th></tr></thead>
                <tbody>
                  {data.types.map((t) => (
                    <tr key={t.type}>
                      <td>{TYPES[t.type] ?? 'Otros avisos'}</td>
                      <td data-label="Llegaron">{t.sent}</td>
                      <td data-label="Entraron">{t.opened}</td>
                      <td data-label="No entraron">{t.ignored}</td>
                      <td data-label="No se sabe">{t.unknown}</td>
                      <td data-label="Fallaron">{t.failed}</td>
                      <td data-label="Sin notificaciones">{t.noPhone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {data.people.length > 0 && (
            <section className="activity-card">
              <div className="activity-card-head">
                <div>
                  <h3>Persona por persona</h3>
                  <p className="activity-muted">Los últimos 200. El nombre aparece si aceptó la Política de Privacidad nueva.</p>
                </div>
                <MetricSelect label="Mostrar" value={status} onChange={setStatus}
                  options={[{ value: '', label: 'Todos' }, ...STATUSES.map((s) => ({ value: s, label: PUSH_STATUS[s] }))]} />
              </div>
              {people.length === 0 ? <p className="activity-muted">Nadie.</p> : (
                <table className="activity-table activity-table-text">
                  <thead><tr><th>Persona</th><th>Aviso</th><th>Se mandó</th><th>Qué hizo</th></tr></thead>
                  <tbody>
                    {people.map((p) => (
                      <tr key={p.id}>
                        <td>{p.name || p.email || 'Sin identificar'}{p.name && <small>{p.email}</small>}</td>
                        <td data-label="Aviso">{TYPES[p.type] ?? 'Otro aviso'}</td>
                        <td data-label="Se mandó">{when(p.at)}</td>
                        <td data-label="Qué hizo">{PUSH_STATUS[p.status]}{p.openedAt && ` el ${when(p.openedAt)}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          )}
        </div>
      )}
    </>
  );
}
