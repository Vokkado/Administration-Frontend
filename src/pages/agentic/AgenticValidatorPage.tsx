/**
 * Workflow de validación (hasta el 2026-12-23, "Agentic Validator"): agentes de Claude que prevalidan productos (Lector → Cruce en código → Vinculador →
 * Revisor) y dejan su propuesta con un nivel de confianza; la persona valida en el asistente de siempre. Diseño:
 * docs-for-claude/diseno-agentes-claude-enriquecer-2026-11-29.md. Pestaña en la URL (?tab=).
 */
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { number, PanelPage, PanelTop, useMetric } from '../../components/panel';
import { AgenticService } from '../../services/agentic.service';
import '../statistics/Statistics.css';
import { AgentsTab } from './AgentsTab';
import { BenchTab } from './BenchTab';
import { ControlTab } from './ControlTab';
import { LiveTab } from './LiveTab';
import { ProductsTab } from './ProductsTab';
import { RunsTab } from './RunsTab';
import './Workflow.css';

const TABS = ['vivo', 'control', 'productos', 'listos', 'agentes', 'medicion'] as const;
type Tab = (typeof TABS)[number];
const LABELS: Record<Tab, string> = { vivo: 'En vivo', control: 'Control', productos: 'Productos', listos: 'Listos', agentes: 'Agentes', medicion: 'Medición' };

export function AgenticValidatorPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t === params.get('tab')) ?? 'vivo';
  // Se pide acá porque también va en las pestañas. En vivo tiene su propia consulta, más liviana y seguida.
  const summary = useMetric('resumen', AgenticService.summary, 'No se pudo cargar el estado. Probá de nuevo en unos segundos.', 20_000);
  const [liveStatus, setLiveStatus] = useState<boolean | null>(null);
  const working = liveStatus ?? (summary.data?.counts.running ?? 0) > 0;
  const refresh = () => { summary.reload().catch(() => undefined); };
  // En el celular no entran todas: la elegida queda a la vista.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const button = nav.current?.querySelector<HTMLElement>('[aria-current]');
    if (button) nav.current!.scrollLeft = button.offsetLeft - (nav.current!.clientWidth - button.offsetWidth) / 2;
  }, [tab, summary.data === null]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (next: Tab) => {
    setParams(next === 'vivo' ? {} : { tab: next }, { replace: true });
    window.scrollTo(0, 0);
  };

  return (
    <PanelPage>
      <PanelTop title="Workflow de validación" />
      <nav ref={nav} className="vk-tabs" aria-label="Secciones del workflow de validación">
        {TABS.map((t) => (
          <button key={t} type="button" aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>
            {t === 'vivo' && working && <i className="wf-dot on" aria-hidden />}
            {LABELS[t]}
            {t === 'vivo' && working && <span className="vk-hidden"> (trabajando)</span>}
            {t === 'listos' && !!summary.data?.readyToValidate && <em>{number(summary.data.readyToValidate)}</em>}
          </button>
        ))}
      </nav>

      {tab === 'vivo' && <LiveTab onStatus={setLiveStatus} />}
      {tab === 'control' && <ControlTab summary={summary} onChange={refresh} />}
      {tab === 'productos' && <ProductsTab onQueued={refresh} />}
      {tab === 'listos' && <RunsTab onChange={refresh} />}
      {tab === 'agentes' && <AgentsTab />}
      {tab === 'medicion' && <BenchTab />}
    </PanelPage>
  );
}
