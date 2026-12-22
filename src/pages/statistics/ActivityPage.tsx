/**
 * Estadísticas → Actividad (2026-12-16, rediseñada 2026-12-22): cuánta gente usa la app, qué no encuentra y qué falla.
 * Las fechas y "Sin socios / Con socios" valen para todas las pestañas. Arranca sin las cuentas del equipo: con pocos
 * usuarios, los socios tapaban el uso real.
 */
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { IoChevronBack } from 'react-icons/io5';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { sectionHref } from '../../config/panelSections';
import { usePanelNavigation } from '../../hooks/usePanelNavigation';
import { AppMetricsService, type PeopleFilters } from '../../services/appMetrics.service';
import { Segmented } from './components/ActivityBits';
import { ErrorsPanel } from './components/ErrorsPanel';
import { FiltersMenu } from './components/FiltersMenu';
import { MissingPanel } from './components/MissingPanel';
import { splitMissing } from './components/missing';
import { PeriodPicker } from './components/PeriodPicker';
import { PersonPanel } from './components/PersonPanel';
import { ReachPanel } from './components/ReachPanel';
import { SummaryPanel } from './components/SummaryPanel';
import { TeamAccountsModal } from './components/TeamAccountsModal';
import { presets } from './components/period';
import { useMetric } from './components/useMetric';
import './Activity.css';

const TABS = ['resumen', 'faltan', 'persona', 'avisos', 'errores'] as const;
export type ActivityTab = (typeof TABS)[number];
const LABELS: Record<ActivityTab, string> = {
  resumen: 'Resumen', faltan: 'Qué falta', persona: 'Personas', avisos: 'Avisos y teléfonos', errores: 'Errores',
};

export function ActivityPage() {
  const { location } = usePanelNavigation();
  const [params, setParams] = useSearchParams();
  const asked = params.get('ver');
  // "permisos" era una pestaña aparte: los enlaces guardados siguen andando.
  const tab: ActivityTab = asked === 'permisos' ? 'avisos' : TABS.find((t) => t === asked) ?? 'resumen';
  const [filters, setFilters] = useState<PeopleFilters>(() => ({ period: presets()[3].period, includeTeam: false, platform: '', gender: '', ageBucket: '' }));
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
    faltan: pending ? pending.missing.length + pending.noMatch.length : 0,
    errores: errors.data?.errors,
  };

  return (
    <AdminLayout className="page-activity">
      <Link className="act-back" to={location ? sectionHref(location.section.key) : '/dashboard'}><IoChevronBack aria-hidden />Volver</Link>
      <div className="act-top">
        <h1>Actividad</h1>
        <div className="act-filters">
          {tab !== 'errores' && (
            <Segmented label="Cuentas" value={includeTeam ? 'con' : 'sin'}
              options={[{ value: 'sin', label: 'Sin socios' }, { value: 'con', label: 'Con socios' }]}
              onChange={(v) => set({ includeTeam: v === 'con' })} />
          )}
          {(tab === 'resumen' || tab === 'persona') && <FiltersMenu value={filters} onChange={set} onChooseTeam={() => setChoosing(true)} />}
          <PeriodPicker value={period} onChange={(p) => set({ period: p })} />
        </div>
      </div>

      <nav className="act-tabs" aria-label="Secciones de actividad">
        {TABS.map((t) => (
          <button key={t} type="button" aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>
            {LABELS[t]}{!!badges[t] && <em className={t === 'errores' ? 'bad' : undefined}>{badges[t]}</em>}
          </button>
        ))}
      </nav>

      {tab === 'resumen' && <SummaryPanel key={dates} filters={filters} version={version} pending={pending} reach={notices.data?.reach} errors={errors.data?.errors} onGo={go} />}
      {tab === 'faltan' && <MissingPanel key={scope} metric={missing} />}
      {tab === 'persona' && <PersonPanel filters={filters} version={version} />}
      {tab === 'avisos' && <ReachPanel key={scope} notices={notices} period={period} includeTeam={includeTeam} version={version} />}
      {tab === 'errores' && <ErrorsPanel key={dates} server={errors} period={period} />}

      {choosing && <TeamAccountsModal onClose={(changed) => { setChoosing(false); if (changed) setVersion((n) => n + 1); }} />}
    </AdminLayout>
  );
}
