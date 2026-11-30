/**
 * En vivo: el recorrido de los agentes (nodos con flechas) sobre el producto que se está trabajando, o la última
 * corrida si no hay ninguno; actividad reciente y próximos en la cola. Se actualiza cada 10 s solo si la pestaña
 * del navegador está visible.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AgenticService, type AgenticSummary, type RunDetail } from '../../services/agentic.service';
import { EnginePanel, usd } from './EnginePanel';

type NodeState = 'done' | 'run' | 'wait' | 'err';
const MODEL_CLASS: Record<string, string> = { sonnet: 'sonnet', haiku: 'haiku', opus: 'opus' };
const STAGE: Record<string, string> = { fuentes: 'Fuentes', lector: 'Leer', cruce: 'Cruzar', vinculador: 'Vincular', revisor: 'Revisar' };
const hhmm = (d: string) => new Date(d).toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function useVisiblePolling(fn: () => void, ms: number) {
  useEffect(() => {
    fn();
    const t = setInterval(() => { if (document.visibilityState === 'visible') fn(); }, ms);
    const onVis = () => { if (document.visibilityState === 'visible') fn(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, [fn, ms]);
}

export function LiveTab({ summary, onChange }: { summary: AgenticSummary | null; onChange: () => void }) {
  const [run, setRun] = useState<RunDetail | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Sigue al producto que se está trabajando; si no hay ninguno, la última corrida terminada.
  const runningId = summary?.running[0]?.id ?? null;

  const load = useCallback(async () => {
    try {
      const followId = runningId ?? (await AgenticService.runs('done'))[0]?.id;
      setRun(followId ? await AgenticService.run(followId) : null);
      setError(null);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'No se pudo leer el estado de los agentes.');
    } finally { setLoaded(true); }
  }, [runningId]);
  useVisiblePolling(load, 10000);

  const steps = summary?.steps ?? [];
  const live = run?.status === 'running';
  const stateOf = (step: string): NodeState => {
    const st = run?.steps.find((x) => x.step === step);
    if (st?.status === 'error') return 'err';
    if (st?.status === 'running') return 'run';
    if (st?.status === 'done' || st?.status === 'skipped') return 'done';
    if (live && run?.currentStep === step) return 'run';
    if (step === 'fuentes' && run && run.steps.length > 0) return 'done';
    return 'wait';
  };
  const states = steps.map((s) => stateOf(s.step));
  const humanState: NodeState = run?.status === 'done' ? (run.productValidated ? 'done' : 'run') : 'wait';

  return (
    <>
      {error && <div className="av-panel av-bad" role="alert">{error}</div>}
      <EnginePanel summary={summary} onChange={onChange} />
      <section className="av-panel" aria-label="Recorrido de los agentes">
        <div className="av-toolbar">
          <h2 style={{ margin: 0 }}>
            {run ? (live ? 'Trabajando ahora: ' : 'Última corrida: ') : loaded ? 'Sin corridas todavía' : 'Cargando…'}
            {run && <span className="av-green">{run.productName}</span>}
          </h2>
          {run && <Link to={`/validation/${run.productId}`} className="av-small">Abrir en el asistente ↗</Link>}
        </div>
        <div className="av-stage">
          {steps.map((s, i) => {
            const st = states[i];
            const step = run?.steps.find((x) => x.step === s.step);
            const next = i < steps.length - 1 ? states[i + 1] : humanState;
            const edge = st === 'done' && (next === 'run') ? 'run' : st === 'done' && next === 'done' ? 'done' : 'wait';
            const modelCls = MODEL_CLASS[s.modelo] ?? 'code';
            return (
              <div className="av-stage-item" key={s.step}>
                <div className={`av-node av-node-${st}`}>
                  <span className="av-node-label">{STAGE[s.step] ?? s.step}</span>
                  <b>{s.nombre}</b>
                  <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className={`av-model av-model-${modelCls}`}>{s.modelo}</span>
                    {step?.usd != null && Number(step.usd) > 0 && <span className="av-small av-muted">{usd(Number(step.usd), 3)}</span>}
                  </span>
                  <span className={`av-node-sum ${st === 'done' ? 'av-ok' : st === 'err' ? 'av-bad' : st === 'run' ? '' : 'av-muted'}`} title={step?.summary ?? undefined}>
                    {st === 'run' ? <><span className="av-spin" aria-hidden="true" /> Trabajando…</> : st === 'done' ? '✓ ' + (step?.summary ?? 'listo') : st === 'err' ? '✗ ' + (step?.error ?? 'error') : '◌ En espera'}
                  </span>
                </div>
                <span className={`av-edge av-edge-${edge}`} aria-hidden="true" />
              </div>
            );
          })}
          <div className="av-stage-item" style={{ flex: '1 1 160px' }}>
            <div className={`av-node av-node-human`}>
              <span className="av-node-label">Validar</span>
              <b>Vos validás</b>
              <span className="av-muted">en el asistente</span>
              {run?.costUsd != null && Number(run.costUsd) > 0 && <span className="av-small av-muted">Costo: {usd(run.costUsd, 3)}</span>}
              {run?.confidence && <span className={`av-pill av-pill-${run.confidence}`} style={{ alignSelf: 'flex-start' }}>Nivel de confianza: {run.confidence}</span>}
              {run?.productValidated && <span className="av-ok">✓ ya validado</span>}
            </div>
          </div>
        </div>
      </section>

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
              ? 'Trabaja el backend por la API de Anthropic (créditos del plan): toma la cola sola y deja la propuesta acá.'
              : 'Trabaja Claude desde Claude Code con la cuenta Ultra: toma la cola cuando se lo pedís y deja la propuesta acá.'} Los agentes no cambian datos del producto.
          </p>
        </section>
      </div>
    </>
  );
}
