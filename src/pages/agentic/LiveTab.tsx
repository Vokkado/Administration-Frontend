/**
 * En vivo: solo los agentes trabajando. Fondo de puntitos, cada agente con su "globo" diciendo qué hace, y el producto
 * que están mirando. El motor, el gasto, la actividad y la cola están en la pestaña Control. Se actualiza cada 4 s
 * mientras trabajan y cada 10 s en reposo, solo si la pestaña del navegador se ve.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AgenticService, type AgenticSummary, type RunDetail } from '../../services/agentic.service';
import { Palta } from './Palta';

type NodeState = 'done' | 'run' | 'wait' | 'err';
const ICON: Record<string, string> = { fuentes: '📦', buscador: '🌐', lector: '👁', segundo: '🔍', cruce: '⇄', vinculador: '🧩', revisor: '✓' };
/** Lo que dice cada agente mientras trabaja. */
const DOING: Record<string, string> = {
  fuentes: 'Juntando las fotos y textos de la etiqueta',
  buscador: 'Buscando la etiqueta en internet',
  lector: 'Leyendo la etiqueta renglón por renglón',
  segundo: 'Leyendo de nuevo tabla, alérgenos y octógonos para confirmar',
  cruce: 'Cruzando con el catálogo',
  vinculador: 'Eligiendo cada ingrediente y cargando el producto',
  revisor: 'Revisando todo de cero',
};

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

  const steps = summary?.steps ?? [];
  const live = run?.status === 'running';
  const stateOf = (step: string): NodeState => {
    const st = run?.steps.find((x) => x.step === step);
    if (st?.status === 'error') return 'err';
    if (st?.status === 'running') return 'run';
    if (st?.status === 'done' || st?.status === 'skipped') return 'done';
    if (live && run?.currentStep === step) return 'run';
    return 'wait';
  };
  const active = steps.find((s) => stateOf(s.step) === 'run');
  const queued = summary?.counts.queued ?? 0;

  const headline = !loaded ? 'Conectando con los agentes…'
    : live ? (active ? `${active.nombre}: ${DOING[active.step] ?? 'trabajando'}…` : 'Arrancando…')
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
            <Link to={`/validation/${run.productId}`} className="av-small">Abrir en el asistente ↗</Link>
          )}
        </div>
      </div>

      <p className="av-live-headline" role="status" aria-live="polite">{headline}</p>

      <ol className="av-crew">
        {steps.map((s, i) => {
          const st = stateOf(s.step);
          const step = run?.steps.find((x) => x.step === s.step);
          const say = st === 'run' ? DOING[s.step] ?? 'Trabajando'
            : st === 'done' ? (step?.status === 'skipped' ? 'No hizo falta' : step?.summary ?? 'Listo')
            : st === 'err' ? (step?.error ?? 'Se trabó')
            : live ? 'Esperando su turno' : '—';
          return (
            <li key={s.step} className={`av-agent av-agent-${st}`} style={{ animationDelay: `${i * 0.08}s` }}>
              {i > 0 && <span className={`av-wire${st === 'run' || st === 'done' ? ' av-wire-on' : ''}`} aria-hidden="true" />}
              <span className="av-avatar" aria-hidden="true"><span>{ICON[s.step] ?? '•'}</span></span>
              <b className="av-agent-name">{s.nombre}</b>
              <span className="av-agent-model">{s.modelo}</span>
              <span className="av-bubble" title={say}>
                {say}{st === 'run' && <span className="av-typing" aria-hidden="true"><i /><i /><i /></span>}
              </span>
            </li>
          );
        })}
      </ol>

      {run && !live && run.confidence && (
        <p className="av-live-foot">
          <span className={`av-pill av-pill-${run.confidence}`}>Nivel de confianza: {run.confidence}</span>
          {run.doubts?.length ? <span className="av-muted av-small"> · {run.doubts.length} {run.doubts.length === 1 ? 'cosa' : 'cosas'} para mirar al validar</span> : null}
        </p>
      )}
    </section>
  );
}
