import { useEffect, useState } from 'react';
import { LoadingSpinner, NotificationBanner } from '../../../components/ui';
import { AppMetricsService, type ActivityFilters, type ActivityReport, type SeriesGroup, type SeriesPoint } from '../../../services/appMetrics.service';
import { MetricLine } from './MetricLine';
import { MetricSelect, Segmented, Tile, Steps } from './MetricControls';
import { TeamAccountsModal } from './TeamAccountsModal';

type Metric = 'active' | 'opened' | 'scans' | 'signups' | 'uploads' | 'adminScans';

const METRICS: { value: Metric; label: string }[] = [
  { value: 'active', label: 'Usuarios activos' },
  { value: 'opened', label: 'Abrieron la app' },
  { value: 'scans', label: 'Escaneos' },
  { value: 'signups', label: 'Cuentas nuevas' },
  { value: 'uploads', label: 'Productos cargados' },
  { value: 'adminScans', label: 'Escáner admin' },
];
const GROUPS: { value: SeriesGroup; label: string }[] = [
  { value: 'day', label: 'Día' }, { value: 'week', label: 'Semana' }, { value: 'month', label: 'Mes' },
];
const PERIODS = [{ value: '30', label: '30 días' }, { value: '60', label: '60 días' }, { value: '90', label: '90 días' }];
const PLATFORMS = [{ value: '', label: 'Todos' }, { value: 'ios', label: 'iPhone' }, { value: 'android', label: 'Android' }];
const GENDERS = [
  { value: '', label: 'Todos' }, { value: 'female', label: 'Femenino' }, { value: 'male', label: 'Masculino' },
  { value: 'prefer-not-to-say', label: 'Prefiere no decirlo' },
];
const AGES = [
  { value: '', label: 'Todas' }, { value: '<18', label: 'Menos de 18' }, { value: '18-24', label: '18 a 24' },
  { value: '25-34', label: '25 a 34' }, { value: '35-44', label: '35 a 44' }, { value: '45-54', label: '45 a 54' },
  { value: '55+', label: '55 o más' },
];
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const DEFAULTS: ActivityFilters = { includeTeam: false, days: '30', group: 'week', platform: '', gender: '', ageBucket: '' };

const percent = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)} %` : '–');
const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const sunday = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
const monthName = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1];
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const members = (n: number) => count(n, 'socio', 'socios');

/** "15 al 21/12"; si la semana cruza de mes, "29/11 al 5/12". */
function weekLabel(start: string) {
  const end = sunday(start);
  const day = (iso: string) => Number(iso.slice(8, 10));
  const from = start.slice(5, 7) === end.slice(5, 7) ? `${day(start)}` : `${day(start)}/${Number(start.slice(5, 7))}`;
  return `${from} al ${day(end)}/${Number(end.slice(5, 7))}`;
}

function toPoint(p: SeriesPoint, group: SeriesGroup, metric: Metric) {
  let when = dayMonth(p.start);
  if (group === 'week') when = `Del ${when} al ${dayMonth(sunday(p.start))}`;
  if (group === 'month') when = `${monthName(p.start)} ${p.start.slice(0, 4)}`;
  const label = group === 'month' ? monthName(p.start).slice(0, 3) : group === 'week' ? weekLabel(p.start) : dayMonth(p.start);
  const point = { key: p.start, label, value: p[metric] ?? 0 };
  if (metric === 'adminScans') return { ...point, detail: `${when}: ${count(point.value, 'escaneo', 'escaneos')} con el escáner admin` };
  if (metric === 'uploads' && !p.team) return { ...point, detail: `${when}: ${count(point.value, 'producto cargado', 'productos cargados')}` };
  if (p.team) {
    const team = p.team[metric] ?? 0;
    const users = point.value - team;
    const things = metric === 'scans' ? count(point.value, 'escaneo', 'escaneos') : metric === 'uploads' ? count(point.value, 'producto', 'productos') : null;
    const split = things
      ? `${things}: ${users} de usuarios · ${team} de socios`
      : `${count(users, 'usuario', 'usuarios')} · ${members(team)}`;
    return { ...point, team, detail: `${when}: ${split}` };
  }
  return {
    ...point,
    detail: `${when}: ${metric === 'opened' ? `${count(p.opened, 'abrió la app', 'abrieron la app')} · ` : ''} ${count(p.active, 'activo', 'activos')} · ${count(p.scans, 'escaneo', 'escaneos')} · ${count(p.signups, 'cuenta nueva', 'cuentas nuevas')}`,
  };
}

export function UsagePanel() {
  const [filters, setFilters] = useState<ActivityFilters>(DEFAULTS);
  const [metric, setMetric] = useState<Metric>('active');
  const [data, setData] = useState<ActivityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    AppMetricsService.getActivity(filters)
      .then((d) => { if (alive) { setData(d); setError(false); } })
      .catch(() => { if (alive) { setData(null); setError(true); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [filters, reload]);

  const set = (patch: Partial<ActivityFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const closeChooser = (changed: boolean) => {
    setChoosing(false);
    if (changed) setReload((n) => n + 1);
  };
  const team = data?.team;
  const admin = data?.adminScanner;
  // Sin socios no hay datos del escáner admin: el gráfico vuelve a los activos.
  const shown: Metric = metric === 'adminScans' && !admin ? 'active' : metric;
  const steps: [string, number, number?][] = data ? [
    ['Se registraron', data.funnel.signups, team?.funnel.signups],
    ['Completaron el perfil', data.funnel.profiled, team?.funnel.profiled],
    ['Escanearon alguna vez', data.funnel.scanned, team?.funnel.scanned],
    ['Escanearon en 2 días o más', data.funnel.repeated, team?.funnel.repeated],
    ['Activos en los últimos 30 días', data.funnel.active, team?.funnel.active],
  ] : [];

  return (
    <>
      <div className="activity-toolbar">
        <Segmented label="Cuentas" value={filters.includeTeam ? 'con' : 'sin'}
          options={[{ value: 'sin', label: 'Sin socios' }, { value: 'con', label: 'Con socios' }]}
          onChange={(v) => set({ includeTeam: v === 'con' })} />
        <span className="activity-muted">
          {data && (filters.includeTeam
            ? 'Se cuentan también los socios y las cuentas de prueba.'
            : `${count(data.teamAccounts, 'cuenta afuera', 'cuentas afuera')} (socios y pruebas).`)}{' '}
          <button type="button" className="activity-link" onClick={() => setChoosing(true)}>Elegir cuentas</button>
        </span>
      </div>

      <div className="activity-filters">
        <MetricSelect label="Período" value={filters.days} options={PERIODS} onChange={(days) => set({ days })} />
        <MetricSelect label="Teléfono" value={filters.platform} options={PLATFORMS} onChange={(platform) => set({ platform })} />
        <MetricSelect label="Género" value={filters.gender} options={GENDERS} onChange={(gender) => set({ gender })} />
        <MetricSelect label="Edad" value={filters.ageBucket} options={AGES} onChange={(ageBucket) => set({ ageBucket })} />
        {(filters.platform || filters.gender || filters.ageBucket) && (
          <button type="button" className="activity-link" onClick={() => set({ platform: '', gender: '', ageBucket: '' })}>Quitar filtros</button>
        )}
      </div>
      {filters.platform && <p className="activity-muted">Las cuentas de las que no sabemos el teléfono (sobre todo las viejas) quedan afuera de este filtro.</p>}

      {error && <NotificationBanner type="error" message="No se pudieron cargar las métricas. Probá de nuevo en unos segundos." />}
      {loading && !data && <LoadingSpinner />}

      {data && (
        <div className={loading ? 'activity-updating' : undefined} aria-busy={loading}>
          <div className="activity-tiles">
            <Tile label="Activos por semana" value={data.week.value} team={team && members(team.week)}
              detail={`Escanearon en los últimos 7 días. Los 7 anteriores: ${data.week.previous}`} />
            <Tile label={`Activos en ${data.days} días`} value={data.active.value} team={team && members(team.active)}
              detail={`Los ${data.days} días anteriores: ${data.active.previous}`} />
            <Tile label="Abandono" value={percent(data.churn.lost, data.churn.before)}
              detail={data.churn.before
                ? `${data.churn.lost} de los ${data.churn.before} activos de los ${data.days} días anteriores no volvieron a escanear`
                : `No hubo activos en los ${data.days} días anteriores`} />
            <Tile label="Abrieron y no escanearon" value={data.opens.noScan} team={team && members(team.noScan)}
              detail={`De ${data.opens.value} que abrieron la app en ${data.days} días`} />
            <Tile label="Productos escaneados" value={data.products.value} team={team && `${count(team.scans, 'escaneo', 'escaneos')} de socios`}
              detail={`Distintos, en ${data.days} días. Escaneos en total: ${data.products.scans}`} />
          </div>

          <div className="activity-two">
            <section className="activity-card">
              <div className="activity-card-head">
                <MetricSelect label="Ver" value={shown} options={METRICS.filter((m) => (m.value !== 'opened' || data.opens.since) && (m.value !== 'adminScans' || admin) && (m.value !== 'uploads' || data.series.some((p) => p.uploads !== undefined)))} onChange={(v) => setMetric(v as Metric)} />
                <Segmented label="Agrupar por" value={filters.group} options={GROUPS} onChange={(v) => set({ group: v as SeriesGroup })} />
              </div>
              {team && (
                <p className="activity-legend">
                  {shown !== 'adminScans' && <span><i />Usuarios</span>}
                  <span><i className="team" />Socios</span>
                </p>
              )}
              <MetricLine points={data.series.map((p) => toPoint(p, data.group, shown))} ongoing onlyTeam={shown === 'adminScans'}
                hint={`${data.group === 'week' ? 'Cada punto es una semana, de lunes a domingo. ' : ''}${data.group === 'day' ? 'El último está' : data.group === 'month' ? 'El último mes está' : 'La última está'} en curso. Tocá un punto para ver el detalle.`} />
              {shown === 'opened' && data.opens.since && (
                <p className="activity-muted">Se cuenta desde el {dayMonth(data.opens.since)}. Puede faltar gente: no se guarda la apertura de quien no aceptó la política de privacidad nueva.</p>
              )}
              {shown === 'uploads' && <p className="activity-muted">Los que cargó una persona y no se rechazaron. No incluye los importados de los súper.</p>}
            </section>

            <section className="activity-card">
              <h3>Hasta dónde llegan</h3>
              <p className="activity-muted">Los que se registraron en los últimos 90 días</p>
              <Steps steps={steps} total={data.funnel.signups} />
            </section>
          </div>

          {admin && (
            <section className="activity-card">
              <h3>Escáner admin</h3>
              <p className="activity-muted">El del botón naranja de la app, en los últimos {data.days} días. No cuentan como escaneos normales.</p>
              {admin.scans === 0 ? <p className="activity-muted">Nadie lo usó en este período.</p> : (
                <table className="activity-table activity-admin-scans">
                  <thead><tr><th>Socio</th><th>Productos</th><th>Con fotos mandadas</th><th>Escaneos</th></tr></thead>
                  <tbody>
                    {[...admin.people, { ...admin, id: 'total', name: 'Total' }].map((p) => (
                      <tr key={p.id}>
                        <td>{p.name || 'Sin nombre'}</td>
                        <td data-label="Productos">{p.products}</td>
                        <td data-label="Con fotos mandadas">{p.withPhotos}</td>
                        <td data-label="Escaneos">{p.scans}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          )}

          <section className="activity-card">
            <h3>¿Vuelven?</h3>
            <p className="activity-muted">Por mes de registro. “En curso”: todavía no pasaron los días para saberlo.</p>
            <table className="activity-table">
              <thead>
                <tr><th>Se registraron en</th><th>Cuentas</th><th>Escanearon</th><th>Volvieron la 1.ª semana</th><th>Volvieron entre los días 8 y 30</th></tr>
              </thead>
              <tbody>
                {data.cohorts.map((c) => {
                  const cell = (n: number | null) => (n === null ? <span className="activity-muted">en curso</span> : `${n} · ${percent(n, c.signups)}`);
                  return (
                    <tr key={c.month}>
                      <td>{monthName(`${c.month}-01`)} {c.month.slice(0, 4)}</td>
                      <td data-label="Cuentas">{c.signups}</td>
                      <td data-label="Escanearon">{cell(c.scanned)}</td>
                      <td data-label="Volvieron la 1.ª semana">{cell(c.week1)}</td>
                      <td data-label="Volvieron entre los días 8 y 30">{cell(c.month1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {choosing && <TeamAccountsModal onClose={closeChooser} />}
    </>
  );
}
