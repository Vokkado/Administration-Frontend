import { useEffect, useState } from 'react';
import { LoadingSpinner, NotificationBanner } from '../../../components/ui';
import { AppMetricsService, type PhoneErrorsReport } from '../../../services/appMetrics.service';
import { MetricSelect } from './MetricControls';

const when = (iso: string) => new Date(iso).toLocaleString('es-UY', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Montevideo',
});

/** Errores que pasaron dentro del teléfono, agrupados: el mismo mensaje en la misma pantalla es un solo error. */
export function PhoneErrors({ days }: { days: string }) {
  const [version, setVersion] = useState('');
  const [data, setData] = useState<PhoneErrorsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    AppMetricsService.getPhoneErrors(days, version)
      .then((d) => { if (alive) { setData(d); setError(false); } })
      .catch(() => { if (alive) { setData(null); setError(true); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [days, version]);

  const versions = data?.versions ?? [];
  const options = [
    { value: '', label: 'Todas' },
    ...versions.map((v) => ({ value: v.version, label: `${v.version} (${v.times})` })),
    // La elegida sigue en la lista aunque en este período no tenga errores.
    ...(version && !versions.some((v) => v.version === version) ? [{ value: version, label: `${version} (0)` }] : []),
  ];

  return (
    <>
      {error && <NotificationBanner type="error" message="No se pudieron cargar los errores del teléfono. Probá de nuevo en unos segundos." />}
      {loading && !data && <LoadingSpinner />}
      {data && (
        <div className={loading ? 'activity-updating' : undefined} aria-busy={loading}>
          <div className="activity-filters">
            <MetricSelect label="Versión de la app" value={version} options={options} onChange={setVersion} />
          </div>
          <section className="activity-card">
            <h3>Qué falló en el teléfono</h3>
            <p className="activity-muted">Primero los que cierran la app. “La app se cerró sola” es un cierre del teléfono (memoria o una falla del sistema): sabemos la pantalla, no el motivo exacto. Solo los mandan las versiones que ya traen este registro.</p>
            {data.groups.length === 0 ? <p className="activity-muted">Ningún error en este período.</p> : (
              <table className="activity-table activity-table-text">
                <thead><tr><th>Error</th><th>Cierra la app</th><th>Veces</th><th>Versiones</th><th>Última vez</th></tr></thead>
                <tbody>
                  {data.groups.map((g) => (
                    <tr key={g.id}>
                      <td>
                        {g.message}
                        <small>{g.screen ? `Pantalla: ${g.screen}` : 'Pantalla desconocida'}</small>
                        <details className="activity-details">
                          <summary>Ver detalle</summary>
                          <small>{g.systems.join(', ')}{g.devices.length > 0 && ` · ${g.devices.join(', ')}`}</small>
                          <small>Primera vez: {when(g.first)}{g.users > 0 && ` · Usuarios: ${g.users}`}</small>
                          {g.stack && <pre>{g.stack}</pre>}
                        </details>
                      </td>
                      <td data-label="Cierra la app">{g.fatal ? 'Sí' : 'No'}</td>
                      <td data-label="Veces">{g.times}</td>
                      <td data-label="Versiones">{g.versions.join(', ') || '–'}</td>
                      <td data-label="Última vez">{when(g.last)}</td>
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
