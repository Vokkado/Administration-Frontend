/**
 * En vivo: los agentes trabajando. Arriba, el producto en el que están; abajo, por qué paso van.
 *
 * Tiempo real sin saturar (2026-12-02, auditoría pedida por el usuario):
 * - Una sola consulta liviana (/admin/agentic/live, ~3 KB: sin lo que leyó cada agente).
 * - Cada 3 s mientras trabajan o hay cola; cada 15 s en reposo; nunca con la pestaña oculta; nunca dos pedidos a la
 *   vez (si uno tarda, el siguiente espera); si falla, reintenta más espaciado y avisa.
 * - El reloj del paso que trabaja corre cada segundo en el navegador (con la hora del servidor), sin pedir nada.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bone, Chip, count, ProductPhoto, Skeleton } from '../../components/panel';
import { AgenticService, type LiveData } from '../../services/agentic.service';
import { AgentNetwork } from './AgentNetwork';
import { activeNode, doingText, usedSpecialists } from './network';
import { levelText, secs } from './parts';

/** Pide al abrir y después cada `ms`, solo con la pestaña a la vista y nunca dos veces a la vez. */
function useVisiblePolling(fn: () => Promise<unknown>, ms: number) {
  useEffect(() => {
    let busy = false;
    const go = (force = false) => {
      if (busy || (!force && document.visibilityState !== 'visible')) return;
      busy = true;
      fn().catch(() => undefined).finally(() => { busy = false; });
    };
    go(true);
    const timer = setInterval(() => go(), ms);
    const onVisible = () => go();
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [fn, ms]);
}

const FAST_MS = 3_000;
const IDLE_MS = 15_000;
const RETRY_MS = 10_000;

export function LiveTab({ onStatus }: { onStatus: (working: boolean | null) => void }) {
  const [data, setData] = useState<LiveData | null>(null);
  const [failures, setFailures] = useState(0);
  const [offset, setOffset] = useState(0); // hora del servidor − hora del navegador
  const [tick, setTick] = useState(() => Date.now());
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const d = await AgenticService.live();
      setOffset(new Date(d.serverTime).getTime() - Date.now());
      setTick(Date.now());
      setData(d);
      setFailures(0);
    } catch {
      setFailures((f) => f + 1);
    } finally { inFlight.current = false; }
  }, []);

  const busy = !!data && (data.running > 0 || data.queued > 0);
  useVisiblePolling(load, failures >= 2 ? RETRY_MS : busy ? FAST_MS : IDLE_MS);

  const run = data?.run ?? null;
  const live = run?.status === 'running';
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setTick(Date.now()), 1_000);
    return () => clearInterval(t);
  }, [live]);
  const now = tick + offset;
  // La pestaña muestra que están trabajando con este dato; al salir, deja de mandarlo.
  useEffect(() => { if (data) onStatus(live); }, [data, live, onStatus]);
  useEffect(() => () => onStatus(null), [onStatus]);

  const lost = failures >= 2;
  if (!data) {
    return (
      <section className="vk-card wf-live" aria-label="Agentes en vivo">
        {failures > 0 ? <p className="vk-wrong" role="alert">No se pudo conectar con los agentes. Se prueba de nuevo solo.</p> : (
          <Skeleton>
            <div className="wf-now"><span className="vk-photo vk-block" /><div className="vk-grow"><h2><Bone width="150px" /></h2><p className="vk-sub"><Bone width="260px" /></p></div></div>
          </Skeleton>
        )}
        <AgentNetwork run={null} now={now} loading={failures === 0} />
      </section>
    );
  }

  const active = live ? activeNode(run) : null;
  const since = active && run?.steps.find((s) => s.step === active.step)?.startedAt;
  return (
    <section className="vk-card wf-live" aria-label="Agentes en vivo">
      <div className="wf-now">
        {run && <ProductPhoto src={run.image} />}
        <div className="vk-grow">
          {live ? (
            <>
              <h2>{run.productName}{run.bench && <Chip tone="warn">Medición</Chip>}</h2>
              <p className="vk-sub"><span role="status">{active ? doingText(active.step, usedSpecialists(run)) : 'Arrancando'}</span>{since && ` · hace ${secs(now - new Date(since).getTime())}`}</p>
            </>
          ) : (
            <>
              <h2>{data.queued > 0 ? 'Por arrancar' : 'En reposo'}</h2>
              <p className="vk-sub">
                {data.queued > 0 ? `${count(data.queued, 'producto', 'productos')} en la cola` : !run ? 'Mandá productos desde la pestaña Productos' : (
                  <>Lo último: <Link to={`/validation/${run.productId}`}>{run.productName}</Link>{run.confidence && ` · ${levelText(run.confidence).toLowerCase()}`}{run.doubtCount > 0 && ` · ${count(run.doubtCount, 'cosa', 'cosas')} para mirar`}</>
                )}
              </p>
            </>
          )}
        </div>
        {(lost || live) && (
          <span className={`vk-chip ${lost ? 'down' : 'up'} wf-beat`}>
            {!lost && <i className="wf-dot on" aria-hidden />}
            {lost ? 'Sin conexión' : `Trabajando${run?.startedAt ? ` · ${secs(now - new Date(run.startedAt).getTime())}` : ''}`}
          </span>
        )}
      </div>
      <AgentNetwork run={run} now={now} />
    </section>
  );
}
