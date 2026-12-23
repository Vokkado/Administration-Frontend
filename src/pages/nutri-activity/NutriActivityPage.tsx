/**
 * Vokkado Nutri → Actividad (2026-12-23): cuánto usan la web los nutricionistas, hasta dónde llegan y qué falla.
 * Las fechas y "Sin socios / Con socios" valen para todas las pestañas. Nunca muestra datos de un paciente, solo cantidades.
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { lastYear, PanelPage, PanelTop, PeriodPicker, TeamSwitch, useMetric } from '../../components/panel';
import { NutriMetricsService } from '../../services/nutriMetrics.service';
import '../statistics/Statistics.css';
import { BillingPanel } from './components/BillingPanel';
import { NutriErrorsPanel } from './components/NutriErrorsPanel';
import { PeoplePanel } from './components/PeoplePanel';
import { PracticePanel } from './components/PracticePanel';
import { SummaryPanel } from './components/SummaryPanel';

const TABS = ['resumen', 'consultas', 'personas', 'planes', 'errores'] as const;
export type NutriTab = (typeof TABS)[number];
const LABELS: Record<NutriTab, string> = { resumen: 'Resumen', consultas: 'Consultas y turnos', personas: 'Nutricionistas', planes: 'Planes y cobros', errores: 'Errores' };

export function NutriActivityPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t === params.get('ver')) ?? 'resumen';
  const [period, setPeriod] = useState(lastYear);
  const [includeTeam, setIncludeTeam] = useState(false);
  const scope = `${period.from}|${period.to}|${includeTeam}`;
  // Los errores se piden acá porque también van en la pestaña y en el resumen.
  const errors = useMetric(`${period.from}|${period.to}`, () => NutriMetricsService.getErrors(period), 'No se pudieron leer los errores del servidor. Probá de nuevo en unos segundos.');
  const browser = useMetric(scope, () => NutriMetricsService.getBrowserErrors(period, includeTeam), 'No se pudieron cargar los errores del navegador. Probá de nuevo en unos segundos.');
  const failed = errors.data || browser.data ? (errors.data?.errors ?? 0) + (browser.data?.groups ?? []).reduce((n, g) => n + g.times, 0) : undefined;
  const go = (next: NutriTab) => {
    setParams(next === 'resumen' ? {} : { ver: next }, { replace: true });
    window.scrollTo(0, 0);
  };
  const scoped = { period, includeTeam };

  return (
    <PanelPage>
      <PanelTop title="Actividad de Vokkado Nutri">
        <TeamSwitch value={includeTeam} onChange={setIncludeTeam} />
        <PeriodPicker value={period} onChange={setPeriod} />
      </PanelTop>

      <nav className="vk-tabs" aria-label="Secciones de actividad de Vokkado Nutri">
        {TABS.map((t) => (
          <button key={t} type="button" aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>
            {LABELS[t]}{t === 'errores' && !!failed && <em className="bad">{failed}</em>}
          </button>
        ))}
      </nav>

      {tab === 'resumen' && <SummaryPanel key={`${period.from}|${period.to}`} {...scoped} errors={failed} onGo={go} />}
      {tab === 'consultas' && <PracticePanel {...scoped} />}
      {tab === 'personas' && <PeoplePanel {...scoped} />}
      {tab === 'planes' && <BillingPanel {...scoped} />}
      {tab === 'errores' && <NutriErrorsPanel server={errors} browser={browser} period={period} />}
    </PanelPage>
  );
}
