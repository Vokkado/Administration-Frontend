/**
 * Agentic Validator (2026-11-30): agentes de Claude que prevalidan productos (Lector → Cruce en código → Vinculador →
 * Revisor) y dejan su propuesta con un nivel de confianza; la persona valida en el asistente de siempre. Diseño:
 * docs-for-claude/diseno-agentes-claude-enriquecer-2026-11-29.md. Pestaña en la URL (?tab=).
 */
import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Palta } from './Palta';
import { LiveTab, useVisiblePolling } from './LiveTab';
import { usd } from './EnginePanel';
import { AgenticService, ENGINE_LABEL } from '../../services/agentic.service';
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

  const c = summary?.counts;
  return (
    <AdminLayout className="page-agentic">
      <div className="av-page">
        <header className="av-hero">
          <Palta width={78} background="#FCFCFC" className="av-hero-palta" />
          <div style={{ position: 'relative' }}>
            <h1><span className="av-green">AGENTIC</span> VALIDATOR</h1>
            <p>Los agentes leen la etiqueta, vinculan y revisan; vos validás en el asistente. Nada cambia en el producto hasta que una persona valida.</p>
          </div>
          <div className="av-chips">
            <span className="av-chip"><span className={`av-dot${c?.running ? ' av-dot-live' : ''}`} aria-hidden="true" />{c ? `${c.running} trabajando` : 'Conectando…'}</span>
            <span className="av-chip">{c?.queued ?? 0} en cola</span>
            <span className="av-chip">{summary?.readyToValidate ?? 0} listos para validar</span>
            <span className="av-chip">Trabaja: {summary?.budget ? `${ENGINE_LABEL[summary.budget.engine] ?? summary.budget.engine}${summary.budget.engine === 'openai' && summary.budget.openaiModel ? ` · ${summary.budget.openaiModel}` : ''}` : '…'}</span>
            {summary?.budget && <span className="av-chip">API este mes: {usd(summary.budget.spentUsd)} de {summary.budget.monthlyBudgetUsd}</span>}
          </div>
        </header>

        <nav className="av-tabs" aria-label="Secciones">
          {TABS.map((t) => (
            <button key={t.key} type="button" className="av-tab" aria-current={tab === t.key ? 'page' : undefined}
              onClick={() => setParams(t.key === 'vivo' ? {} : { tab: t.key })}>
              {t.label}{t.key === 'listos' && summary?.readyToValidate ? ` · ${summary.readyToValidate}` : ''}
            </button>
          ))}
        </nav>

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
