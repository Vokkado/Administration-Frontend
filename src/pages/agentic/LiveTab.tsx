/**
 * En vivo: los agentes trabajando como una red (AgentNetwork). Arriba, el producto que están mirando. El motor, el
 * gasto, la actividad y la cola están en la pestaña Control.
 *
 * Tiempo real sin saturar (2026-12-02, auditoría pedida por el usuario):
 * - Una sola consulta liviana (/admin/agentic/live, ~3 KB: sin lo que leyó cada agente) en vez de resumen + corrida
 *   entera (~50 KB). Así se entera enseguida cuando arranca otro producto (antes tardaba hasta 10 s más).
 * - Cada 3 s mientras trabajan o hay cola; cada 15 s en reposo; nunca con la pestaña oculta; nunca dos pedidos a la
 *   vez (si uno tarda, el siguiente espera); si falla, reintenta más espaciado y avisa.
 * - El reloj del paso que trabaja corre cada segundo en el navegador (con la hora del servidor), sin pedir nada.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuArrowUpRight } from 'react-icons/lu';
import { AgenticService, type LiveData } from '../../services/agentic.service';
import { AgentNetwork, doingText, layersFor, networkStates, secs, usedSpecialists } from './AgentNetwork';

/** Carga una vez al abrir (aunque la pestaña esté de fondo) y después refresca cada `ms` solo con la pestaña visible;
 *  nunca dos pedidos a la vez (si uno tarda, se saltea el turno). */
export function useVisiblePolling(fn: () => void | Promise<unknown>, ms: number) {
  useEffect(() => {
    let busy = false;
    const go = (force = false) => {
      if (busy || (!force && document.visibilityState !== 'visible')) return;
      busy = true;
      Promise.resolve().then(fn).catch(() => undefined).finally(() => { busy = false; });
    };
    go(true);
    const t = setInterval(() => go(), ms);
    const onVis = () => go();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, [fn, ms]);
}

const FAST_MS = 3_000;
const IDLE_MS = 15_000;
const RETRY_MS = 10_000;

export function LiveTab({ onStatus }: { onStatus?: (working: boolean | null) => void } = {}) {
  const [data, setData] = useState<LiveData | null>(null);
  const [failures, setFailures] = useState(0);
  const [lastOk, setLastOk] = useState<number | null>(null);
  const [tick, setTick] = useState(() => Date.now());
  const offset = useRef(0); // hora del servidor − hora del navegador
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const d = await AgenticService.live();
      offset.current = new Date(d.serverTime).getTime() - Date.now();
      setData(d); setFailures(0); setLastOk(Date.now());
    } catch {
      setFailures((f) => f + 1);
    } finally { inFlight.current = false; }
  }, []);

  const busy = !!data && (data.running > 0 || data.queued > 0);
  const every = failures >= 2 ? RETRY_MS : busy ? FAST_MS : IDLE_MS;
  useVisiblePolling(load, every);

  const run = data?.run ?? null;
  const live = run?.status === 'running';
  // Reloj de 1 s solo mientras trabajan (para "hace 23 s" y "actualizado hace…").
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setTick(Date.now()), 1_000);
    return () => clearInterval(t);
  }, [live]);
  const now = tick + offset.current;
  // La página muestra el puntito de "trabajando" junto a En vivo con este dato (al salir de la pestaña, deja de mandarlo).
  useEffect(() => { if (data) onStatus?.(live); }, [data, live, onStatus]);
  useEffect(() => () => onStatus?.(null), [onStatus]);

  const layers = layersFor(run);
  const states = networkStates(run, layers);
  const activeLayer = layers.find((l) => l.nodes.some((n) => states[n.step] === 'run'));
  const activeStep = activeLayer?.nodes.find((n) => states[n.step] === 'run')?.step;
  const queued = data?.queued ?? 0;
  // Desde cuándo trabaja el paso activo (el reloj corre cada segundo en el navegador).
  const stepStarted = activeStep ? run?.steps.find((x) => x.step === activeStep)?.startedAt : null;
  const stepSince = stepStarted ? new Date(stepStarted).getTime() : 0;

  // Arriba, una sola línea: qué están haciendo (o que descansan) y el latido. Minimalista (02/12, pedido del usuario):
  // sin recuadro ni palta; en reposo la red se ve apagada y se enciende cuando arrancan.
  const headline = !data ? (failures ? 'No se pudo conectar con los agentes: reintentando…' : 'Conectando con los agentes…')
    : live ? (activeLayer && activeStep ? `${activeLayer.title}: ${doingText(activeStep, usedSpecialists(run))}${stepSince ? ` · hace ${secs(now - stepSince)}` : ''}` : 'Arrancando…')
    : queued > 0 ? `${queued} en la cola: arrancan en un momento`
    : 'En reposo';
  const ago = lastOk ? Math.round((tick - lastOk) / 1000) : null;

  return (
    <section className={`av-live${live ? ' av-live-on' : ''}`} aria-label="Agentes en vivo">
      <div className="av-live-top">
        {run?.image ? <img className={`av-live-thumb${live ? '' : ' av-live-thumb-off'}`} src={run.image} alt="" /> : run ? <span className="av-live-thumb av-live-thumb-off" aria-hidden="true" /> : null}
        <div className="av-live-what">
          {live && <div className="av-live-product">{run?.productName}{run?.bench && <span className="av-live-bench">Medición</span>}</div>}
          <p className="av-live-headline" role="status" aria-live="polite">
            {headline}{live && <span className="av-typing" aria-hidden="true"><i /><i /><i /></span>}
          </p>
          {!live && run && (
            <p className="av-live-last">
              Última: <Link to={`/validation/${run.productId}`} className="av-link-icon">{run.productName} <LuArrowUpRight size={12} aria-hidden="true" /></Link>
              {run.confidence ? ` · confianza ${run.confidence}` : ''}{run.doubtCount ? ` · ${run.doubtCount} ${run.doubtCount === 1 ? 'cosa' : 'cosas'} para mirar` : ''}
            </p>
          )}
        </div>
        <span className={`av-live-beat${failures >= 2 ? ' av-live-beat-off' : busy ? ' av-live-beat-on' : ''}`}
          title={`Se actualiza cada ${Math.round(every / 1000)} s mientras esta pestaña se ve`}>
          <i aria-hidden="true" />
          {failures >= 2 ? 'Sin conexión' : live && run?.startedAt ? `En vivo · ${secs(now - new Date(run.startedAt).getTime())}`
            : ago != null ? (busy ? 'En vivo' : `Actualizado hace ${ago < 5 ? 'un momento' : `${ago} s`}`) : '…'}
        </span>
      </div>

      <AgentNetwork run={run} now={now} idle={!live} />
    </section>
  );
}
