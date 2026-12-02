/**
 * Agentic Validator (2026-11-30): agentes de Claude que prevalidan productos (Lector → Cruce en código → Vinculador →
 * Revisor) y dejan su propuesta con un nivel de confianza; la persona valida en el asistente de siempre. Diseño:
 * docs-for-claude/diseno-agentes-claude-enriquecer-2026-11-29.md. Pestaña en la URL (?tab=).
 */
import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { LiveTab, useVisiblePolling } from './LiveTab';
import { AgenticService } from '../../services/agentic.service';
import { ProductsTab } from './ProductsTab';
import { RunsTab } from './RunsTab';
import { AgentsTab } from './AgentsTab';
import { BenchTab } from './BenchTab';
import { ControlTab } from './ControlTab';
import type { AgenticSummary } from '../../services/agentic.service';
import './AgenticValidator.css';

const TABS = [
  { key: 'vivo', label: 'En vivo' },
  { key: 'control', label: 'Control' },
  { key: 'productos', label: 'Productos' },
  { key: 'listos', label: 'Listos' },
  { key: 'agentes', label: 'Agentes' },
  { key: 'medicion', label: 'Medición' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

export function AgenticValidatorPage() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'vivo') as TabKey;
  const [summary, setSummary] = useState<AgenticSummary | null>(null);
  // Los contadores de arriba se actualizan en cualquier pestaña (cada 20 s, solo si la pestaña del navegador se ve; En
  // vivo tiene su propia consulta liviana y más seguida).
  const refresh = useCallback(async () => {
    try { setSummary(await AgenticService.summary()); } catch { /* sigue con lo último */ }
  }, []);
  useVisiblePolling(refresh, 20000);

  return (
    <AdminLayout className="page-agentic">
      <div className="av-page">
        {/* Encabezado mínimo (02/12, pedido del usuario): solo el nombre y las secciones como texto subrayado. Los
            contadores y el gasto están en Control; la pantalla la ocupa lo que está pasando. */}
        <header className="av-top">
          <h1><span className="av-green">AGENTIC</span> VALIDATOR</h1>
          <nav className="av-tabs" aria-label="Secciones">
            {TABS.map((t) => (
              <button key={t.key} type="button" className="av-tab" aria-current={tab === t.key ? 'page' : undefined}
                onClick={() => setParams(t.key === 'vivo' ? {} : { tab: t.key })}>
                {t.label}{t.key === 'listos' && summary?.readyToValidate ? <span className="av-tab-count">{summary.readyToValidate}</span> : null}
              </button>
            ))}
          </nav>
        </header>

        {tab === 'vivo' && <LiveTab />}
        {tab === 'control' && <ControlTab summary={summary} onChange={refresh} />}
        {tab === 'productos' && <ProductsTab onQueued={refresh} />}
        {tab === 'listos' && <RunsTab onChange={refresh} />}
        {tab === 'agentes' && <AgentsTab />}
        {tab === 'medicion' && <BenchTab />}
      </div>
    </AdminLayout>
  );
}
