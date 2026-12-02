/**
 * En vivo: los agentes trabajando como una red (AgentNetwork): cada agente es una neurona, cada paso una capa, y los
 * impulsos viajan hacia la capa que está pensando. Arriba, el producto que están mirando. El motor, el gasto, la
 * actividad y la cola están en la pestaña Control. Se actualiza cada 4 s mientras trabajan y cada 10 s en reposo, solo
 * si la pestaña del navegador se ve.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuArrowUpRight } from 'react-icons/lu';
import { AgenticService, type AgenticSummary, type RunDetail } from '../../services/agentic.service';
import { Palta } from './Palta';
import { AgentNetwork, DOING, LAYERS, networkStates } from './AgentNetwork';

export function useVisiblePolling(fn: () => void, ms: number) {
  useEffect(() => {
    fn();
    const t = setInterval(() => { if (document.visibilityState === 'visible') fn(); }, ms);
    const onVis = () => { if (document.visibilityState === 'visible') fn(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, [fn, ms]);
}

export function LiveTab({ summary }: { summary: AgenticSummary | null }) {
  const [run, setRun] = useState<RunDetail | null>(null);
  const [loaded, setLoaded] = useState(false);
  // Sigue al producto que se está trabajando; si no hay ninguno, la última corrida terminada.
  const runningId = summary?.running[0]?.id ?? null;

  const load = useCallback(async () => {
    try {
      const followId = runningId ?? (await AgenticService.runs('done'))[0]?.id;
      setRun(followId ? await AgenticService.run(followId) : null);
    } catch { /* sigue con lo último */ } finally { setLoaded(true); }
  }, [runningId]);
  useVisiblePolling(load, runningId ? 4000 : 10000);

  const live = run?.status === 'running';
  // El paso que está trabajando (con el nombre de su capa en la red).
  const states = networkStates(run);
  const activeLayer = LAYERS.find((l) => l.nodes.some((n) => states[n.step] === 'run'));
  const activeStep = activeLayer?.nodes.find((n) => states[n.step] === 'run')?.step;
  const queued = summary?.counts.queued ?? 0;

  const headline = !loaded ? 'Conectando con los agentes…'
    : live ? (activeLayer && activeStep ? `${activeLayer.title}: ${DOING[activeStep] ?? 'trabajando'}…` : 'Arrancando…')
    : queued > 0 ? `Hay ${queued} en la cola: arrancan en un momento.`
    : run ? 'Descansando. Esto es lo último que hicieron.' : 'Los agentes esperan trabajo: mandales productos desde la pestaña Productos.';

  return (
    <section className={`av-live${live ? ' av-live-on' : ''}`} aria-label="Agentes en vivo">
      <div className="av-live-dots" aria-hidden="true" />
      <Palta width={220} background="transparent" scanning={live} className="av-live-palta" />

      <div className="av-live-top">
        {run?.image ? <img className="av-live-thumb" src={run.image} alt="" /> : <span className="av-live-thumb" aria-hidden="true" />}
        <div style={{ minWidth: 0 }}>
          <span className="av-node-label">{live ? 'Trabajando ahora' : run ? 'Última corrida' : 'Agentic Validator'}</span>
          <div className="av-live-product">{run?.productName ?? '—'}</div>
          {run && !live && (
            <Link to={`/validation/${run.productId}`} className="av-small av-link-icon">Abrir en el asistente <LuArrowUpRight size={13} aria-hidden="true" /></Link>
          )}
        </div>
      </div>

      <p className="av-live-headline" role="status" aria-live="polite">{headline}</p>

      <AgentNetwork run={run} />

      {run && !live && run.confidence && (
        <p className="av-live-foot">
          <span className={`av-pill av-pill-${run.confidence}`}>Nivel de confianza: {run.confidence}</span>
          {run.doubts?.length ? <span className="av-muted av-small"> · {run.doubts.length} {run.doubts.length === 1 ? 'cosa' : 'cosas'} para mirar al validar</span> : null}
        </p>
      )}
    </section>
  );
}
