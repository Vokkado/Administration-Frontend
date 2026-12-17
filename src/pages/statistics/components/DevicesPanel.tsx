import { useEffect, useState } from 'react';
import { LoadingSpinner, NotificationBanner } from '../../../components/ui';
import { AppMetricsService, type DevicesReport, type PermissionCount } from '../../../services/appMetrics.service';
import { Segmented, Steps } from './MetricControls';
import { PERMISSION_TEXT, platformName } from './devices';

const PERIODS = [{ value: '30', label: '30 días' }, { value: '60', label: '60 días' }, { value: '90', label: '90 días' }];
const day = (iso: string) => new Date(iso).toLocaleDateString('es-UY', { day: '2-digit', month: '2-digit', timeZone: 'America/Montevideo' });

function PermissionTable({ title, rows }: { title: string; rows: { platform: string; count: PermissionCount }[] }) {
  return (
    <section className="activity-card">
      <h3>{title}</h3>
      <table className="activity-table">
        <thead><tr><th>Teléfono</th><th>Activado</th><th>Lo negaron</th><th>No contestaron</th></tr></thead>
        <tbody>
          {rows.map(({ platform, count }) => (
            <tr key={platform}>
              <td>{platformName(platform)}</td>
              <td data-label="Activado">{count.granted}</td>
              <td data-label="Lo negaron">{count.denied}</td>
              <td data-label="No contestaron">{count.undetermined}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Lo que puede frenar a alguien: permisos que negó, una versión vieja, o en qué paso se fue la primera vez. */
export function DevicesPanel() {
  const [days, setDays] = useState('30');
  const [includeTeam, setIncludeTeam] = useState(false);
  const [data, setData] = useState<DevicesReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    AppMetricsService.getDevices(days, includeTeam)
      .then((d) => { if (alive) { setData(d); setError(false); } })
      .catch(() => { if (alive) { setData(null); setError(true); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [days, includeTeam]);

  const f = data?.firstUse;

  return (
    <>
      <div className="activity-toolbar">
        <Segmented label="Cuentas" value={includeTeam ? 'con' : 'sin'}
          options={[{ value: 'sin', label: 'Sin socios' }, { value: 'con', label: 'Con socios' }]}
          onChange={(v) => setIncludeTeam(v === 'con')} />
        <Segmented label="Período" value={days} options={PERIODS} onChange={setDays} />
      </div>
      {error && <NotificationBanner type="error" message="No se pudieron cargar los permisos. Probá de nuevo en unos segundos." />}
      {loading && !data && <LoadingSpinner />}

      {data && data.permissions.length === 0 && (
        <section className="activity-card">
          <h3>Todavía no hay datos</h3>
          <p className="activity-muted">Los manda la app. Van a aparecer cuando la gente instale la próxima versión.</p>
        </section>
      )}

      {data && f && data.permissions.length > 0 && (
        <div className={loading ? 'activity-updating' : undefined} aria-busy={loading}>
          <div className="activity-two activity-halves">
            <PermissionTable title="Cámara" rows={data.permissions.map((p) => ({ platform: p.platform, count: p.camera }))} />
            <PermissionTable title="Notificaciones" rows={data.permissions.map((p) => ({ platform: p.platform, count: p.notifications }))} />
          </div>

          <div className="activity-two">
            <section className="activity-card">
              <h3>Primer uso</h3>
              <p className="activity-muted">Teléfonos que instalaron la app en estos {data.days} días, y hasta dónde llegaron.</p>
              {f.opened === 0 ? <p className="activity-muted">Ninguna instalación nueva en este período.</p> : (
                <Steps total={f.opened} steps={[
                  ['Abrieron la app', f.opened],
                  ['Entraron a su cuenta', f.signedIn],
                  ['Vieron la cámara', f.cameraScreen],
                  ['Dieron permiso de cámara', f.cameraGranted],
                  ['Leyeron un código', f.codeRead],
                  ['Vieron el resultado', f.result],
                ]} />
              )}
            </section>
            <section className="activity-card">
              <h3>Versión instalada</h3>
              <p className="activity-muted">Solo las versiones que ya mandan este dato.</p>
              <table className="activity-table">
                <thead><tr><th>Versión</th><th>Teléfonos</th></tr></thead>
                <tbody>{data.versions.map((v) => <tr key={v.version}><td>{v.version === '?' ? 'No se sabe' : v.version}</td><td data-label="Teléfonos">{v.devices}</td></tr>)}</tbody>
              </table>
            </section>
          </div>

          <section className="activity-card">
            <h3>Quiénes tienen algo sin activar</h3>
            <p className="activity-muted">Personas que aceptaron la Política de Privacidad nueva. Primero las que negaron la cámara: no pueden escanear.</p>
            {data.blocked.length === 0 ? <p className="activity-muted">Nadie en este período.</p> : (
              <table className="activity-table activity-table-text">
                <thead><tr><th>Persona</th><th>Cámara</th><th>Notificaciones</th><th>Teléfono</th><th>Último uso</th></tr></thead>
                <tbody>
                  {data.blocked.map((b, i) => (
                    <tr key={`${b.id}-${i}`}>
                      <td>{b.name || 'Sin nombre'}<small>{b.email}</small></td>
                      <td data-label="Cámara">{PERMISSION_TEXT[b.camera ?? ''] ?? 'No se sabe'}</td>
                      <td data-label="Notificaciones">{PERMISSION_TEXT[b.notifications ?? ''] ?? 'No se sabe'}</td>
                      <td data-label="Teléfono">{platformName(b.platform)}{b.appVersion && ` · ${b.appVersion}`}</td>
                      <td data-label="Último uso">{day(b.last)}</td>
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
