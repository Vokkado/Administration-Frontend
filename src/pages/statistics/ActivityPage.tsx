/**
 * Estadísticas → Actividad (2026-12-16, rediseñada 2026-12-22): cuánta gente usa la app, qué no encuentra y qué falla.
 * Las fechas y "Sin socios / Con socios" valen para todas las pestañas. Arranca sin las cuentas del equipo: con pocos
 * usuarios, los socios tapaban el uso real.
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiltersMenu, lastYear, PanelPage, PanelTop, PeriodPicker, TeamSwitch, useMetric } from '../../components/panel';
import { AppMetricsService, type PeopleFilters } from '../../services/appMetrics.service';
import { ErrorsPanel } from './components/ErrorsPanel';
import { MissingPanel } from './components/MissingPanel';
import { splitMissing } from './components/missing';
import { PersonPanel } from './components/PersonPanel';
import { ReachPanel } from './components/ReachPanel';
import { SummaryPanel } from './components/SummaryPanel';
import { TeamAccountsModal } from './components/TeamAccountsModal';
import './Statistics.css';

const TABS = ['resumen', 'faltan', 'persona', 'avisos', 'errores'] as const;
export type ActivityTab = (typeof TABS)[number];
const LABELS: Record<ActivityTab, string> = {
  resumen: 'Resumen', faltan: 'Qué falta', persona: 'Personas', avisos: 'Avisos y teléfonos', errores: 'Errores',
};

const FILTERS = ['platform', 'gender', 'ageBucket'] as const;

export function ActivityPage() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('ver');
  // "permisos" era una pestaña aparte: los enlaces guardados siguen andando.
  const tab: ActivityTab = asked === 'permisos' ? 'avisos' : TABS.find((t) => t === asked) ?? 'resumen';
  const [filters, setFilters] = useState<PeopleFilters>(() => ({ period: lastYear(), includeTeam: false, platform: '', gender: '', ageBucket: '' }));
  const [choosing, setChoosing] = useState(false);
  /** Cambia al marcar o desmarcar socios: vuelve a pedir todo. */
  const [version, setVersion] = useState(0);

  const { period, includeTeam } = filters;
  const dates = `${period.from}|${period.to}`;
  const scope = `${dates}|${includeTeam}|${version}`;
  // Estos tres los usa también el Resumen ("Para atender") y los numeritos de las pestañas.
  const missing = useMetric(scope, () => AppMetricsService.getMissing(period, includeTeam), 'No se pudo cargar lo que buscan. Probá de nuevo en unos segundos.');
  const notices = useMetric(scope, () => AppMetricsService.getNotifications(period, includeTeam), 'No se pudieron cargar los avisos. Probá de nuevo en unos segundos.');
  const errors = useMetric(dates, () => AppMetricsService.getErrors(period), 'No se pudieron leer los errores. Probá de nuevo en unos segundos.');

  const go = (next: ActivityTab) => {
    setParams(next === 'resumen' ? {} : { ver: next }, { replace: true });
    window.scrollTo(0, 0);
  };
  const set = (patch: Partial<PeopleFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const pending = missing.data ? splitMissing(missing.data) : null;
  const badges: Partial<Record<ActivityTab, number>> = {
    faltan: pending ? pending.missing.length + pending.noMatch.length : undefined,
    errores: errors.data?.errors,
  };

  return (
    <PanelPage>
      <PanelTop title="Actividad">
        {tab !== 'errores' && <TeamSwitch value={includeTeam} onChange={(v) => set({ includeTeam: v })} />}
        {(tab === 'resumen' || tab === 'persona') && <FiltersMenu fields={FILTERS} value={filters} onChange={set} onChooseTeam={() => setChoosing(true)} />}
        <PeriodPicker value={period} onChange={(p) => set({ period: p })} />
      </PanelTop>

      <nav className="vk-tabs" aria-label="Secciones de actividad">
        {TABS.map((t) => (
          <button key={t} type="button" aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>
            {LABELS[t]}{(t === 'faltan' ? missing : t === 'errores' ? errors : null)?.loading && badges[t] === undefined && <em className="vk-block">00</em>}{!!badges[t] && <em className={t === 'errores' ? 'bad' : undefined}>{badges[t]}</em>}
          </button>
        ))}
      </nav>

      {tab === 'resumen' && <SummaryPanel key={dates} filters={filters} version={version} pending={pending} waiting={[missing, notices, errors].some((m) => m.loading && !m.data)} reach={notices.data?.reach} errors={errors.data?.errors} onGo={go} />}
      {tab === 'faltan' && <MissingPanel key={scope} metric={missing} />}
      {tab === 'persona' && <PersonPanel filters={filters} version={version} asked={params.get('id')} />}
      {tab === 'avisos' && <ReachPanel key={scope} notices={notices} period={period} includeTeam={includeTeam} version={version} />}
      {tab === 'errores' && <ErrorsPanel key={dates} server={errors} period={period} />}

      {choosing && <TeamAccountsModal onClose={(changed) => { setChoosing(false); if (changed) setVersion((n) => n + 1); }} />}
    </PanelPage>
  );
}
