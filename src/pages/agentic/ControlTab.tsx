/**
 * Control: quién trabaja (API o Claude Code), gasto del mes con su tope, actividad reciente y próximos en la cola.
 * Antes estaba todo en "En vivo"; ahora "En vivo" es solo los agentes trabajando.
 */
import { EnginePanel } from './EnginePanel';
import { CatalogPanel } from './CatalogPanel';
import type { AgenticSummary } from '../../services/agentic.service';

const hhmm = (d: string) => new Date(d).toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function ControlTab({ summary, onChange }: { summary: AgenticSummary | null; onChange: () => void }) {
  const steps = summary?.steps ?? [];
  return (
    <>
      <EnginePanel summary={summary} onChange={onChange} />
      <div className="av-grid2">
        <section className="av-panel" aria-label="Actividad">
          <h2>Actividad reciente</h2>
          {summary && summary.activity.length > 0 ? (
            <ul className="av-log">
              {summary.activity.map((a, i) => (
                <li key={`${a.runId}-${a.step}-${i}`} style={{ animationDelay: `${i * 0.05}s` }}>
                  <time>{hhmm(a.at)}</time><b>{(steps.find((s) => s.step === a.step)?.nombre) ?? a.step}</b> · {a.productName}: <span className="av-muted">{a.summary ?? a.status}</span>
                </li>
              ))}
            </ul>
          ) : <p className="av-muted">Todavía no trabajó ningún agente.</p>}
        </section>
        <section className="av-panel" aria-label="Próximos en la cola">
          <h2>Próximos en la cola</h2>
          {summary && summary.next.length > 0 ? (
            <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>{summary.next.map((n) => <li key={n.id}>{n.productName}</li>)}</ol>
          ) : <p className="av-muted">La cola está vacía. Elegí productos en la pestaña Productos.</p>}
          <p className="av-small av-muted" style={{ marginTop: 12 }}>
            {summary?.budget?.engine === 'api'
              ? 'Trabaja la API de Anthropic en AWS (créditos del plan): toma la cola sola, de a un producto.'
              : summary?.budget?.engine === 'openai'
                ? `Trabaja la API de OpenAI (${summary.budget.openaiModel ?? 'gpt-4.1'}) en AWS: toma la cola sola, de a un producto.`
                : 'Trabaja Claude desde Claude Code con la cuenta Ultra: toma la cola cuando se lo pedís.'}
          </p>
        </section>
      </div>
      <CatalogPanel />
    </>
  );
}
