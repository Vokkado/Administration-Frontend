/**
 * Los agentes, uno por paso. En pantallas anchas, una red de izquierda a derecha con lo que ya está hecho encendido y un
 * pulso que va hacia el que trabaja; en las demás, una lista. En reposo va todo en gris.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { LiveRun } from '../../services/agentic.service';
import { layersFor, nodeText, stepStates, usedSpecialists, type Layer, type NetNode, type NodeState } from './network';
import { secs, usd } from './parts';

const STATE_TEXT: Record<NodeState, string> = { run: 'trabajando', done: 'listo', skip: 'no hizo falta', err: 'con error', wait: 'esperando' };
const NODE = 52;
const ROW = 118;
/** Menos que esto y los nombres se pisan. */
const COLUMN = 112;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const watcher = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    watcher.observe(ref.current!);
    return () => watcher.disconnect();
  }, []);
  return [ref, width] as const;
}

/** now: la hora del servidor, para saber hace cuánto trabaja el que está en eso. */
export function AgentNetwork({ run, now, loading = false }: { run: LiveRun | null; now: number; loading?: boolean }) {
  const [box, width] = useWidth();
  const [selected, setSelected] = useState<string | null>(null);
  const live = run?.status === 'running';
  // En reposo se dibujan los agentes de hoy, no los de la última corrida, que pudo ser una prueba con otros.
  const shown = live ? run : null;
  const specialists = usedSpecialists(shown);
  const judge = !!shown?.steps.some((s) => s.step === 'juez');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layers = useMemo(() => layersFor(shown), [specialists, judge]);
  const states = stepStates(run, layers);
  const wide = width >= layers.length * COLUMN;
  const node = layers.flat().find((n) => n.id === selected);

  return (
    <div ref={box} className={`wf-net${live ? ' on' : ''}${loading ? ' vk-shine' : ''}`}>
      {width > 0 && (wide
        ? <Network layers={layers} states={states} width={width} loading={loading} clickable={!!run} selected={selected} onSelect={(id) => setSelected(id === selected ? null : id)} />
        : (
          <ol className="vk-rows wf-steps">
            {layers.flat().map((n) => (
              <li key={n.id} className={states[n.step]}>
                <Dot node={n} loading={loading} />
                <span className="vk-grow"><b>{n.name}</b><span className="vk-sub">{live ? nodeText(n, states[n.step], run, now) : n.what}</span></span>
              </li>
            ))}
          </ol>
        ))}
      {wide && run && node && <Detail node={node} state={states[node.step]} run={run} now={now} />}
    </div>
  );
}

function Dot({ node: { icon: Icon }, loading }: { node: NetNode; loading: boolean }) {
  return <span className={`wf-node${loading ? ' vk-block' : ''}`} aria-hidden>{!loading && <Icon />}</span>;
}

function Detail({ node, state, run, now }: { node: NetNode; state: NodeState; run: LiveRun; now: number }) {
  const step = run.steps.find((s) => s.step === node.step);
  const model = step?.model && (step.model === 'codigo' ? 'lo hace el código' : `modelo ${step.model}`);
  const facts = state === 'done' && step ? [model, step.ms && secs(step.ms), step.usd && usd(step.usd, 3)].filter(Boolean).join(' · ') : '';
  return (
    <div className="wf-detail" role="status">
      <Dot node={node} loading={false} />
      <p><b>{node.name}{run.status !== 'running' && `, en ${run.productName}`}</b><span>{nodeText(node, state, run, now)}</span>{facts && <span className="vk-sub">{facts}</span>}</p>
    </div>
  );
}

function Network({ layers, states, width, loading, clickable, selected, onSelect }: {
  layers: Layer[]; states: Record<string, NodeState>; width: number; loading: boolean; clickable: boolean; selected: string | null; onSelect: (id: string) => void;
}) {
  const most = Math.max(...layers.map((l) => l.length));
  const mid = NODE / 2 + 8 + ((most - 1) / 2) * ROW;
  const step = width / layers.length;
  const x = (i: number) => step * (i + 0.5);
  const y = (layer: Layer, k: number) => mid + (k - (layer.length - 1) / 2) * ROW;

  // Entre un paso y el siguiente, todo se junta en un punto y de ahí sale. Un paso que no hizo falta se pasa de largo.
  const all = layers.map((l) => {
    const st = l.map((n) => states[n.step]);
    return (['run', 'err', 'done', 'wait'] as const).find((s) => st.includes(s)) ?? 'skip';
  });
  const before = (i: number) => { while (i > 0 && all[i] === 'skip') i -= 1; return all[i]; };
  const after = (i: number) => { while (i < all.length - 1 && all[i] === 'skip') i += 1; return all[i]; };
  const curve = (x1: number, y1: number, x2: number, y2: number) => `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`;
  const links = layers.slice(0, -1).flatMap((l, i) => {
    const join = (x(i) + x(i + 1)) / 2;
    const from = before(i);
    const to = after(i + 1);
    const kind = from !== 'done' ? '' : to === 'run' ? 'flow' : to === 'done' || to === 'err' ? 'done' : '';
    const of = (n: NetNode) => (states[n.step] === 'skip' && (layers[i].length > 1 || layers[i + 1].length > 1) ? '' : kind);
    return [
      ...l.map((n, k) => ({ key: `${n.id}>`, kind: of(n), d: curve(x(i) + NODE / 2, y(l, k), join, mid) })),
      ...layers[i + 1].map((n, k) => ({ key: `>${n.id}`, kind: of(n), d: curve(join, mid, x(i + 1) - NODE / 2, y(layers[i + 1], k)) })),
    ];
  });

  return (
    <div className="wf-map" style={{ height: mid + ((most - 1) / 2) * ROW + NODE / 2 + 62 }}>
      <svg width="100%" height="100%" aria-hidden>
        {links.map((l) => <path key={l.key} d={l.d} className={l.kind || undefined} />)}
        {links.filter((l) => l.kind === 'flow').map((l) => <circle key={l.key} r="4"><animateMotion dur="1.2s" repeatCount="indefinite" path={l.d} /></circle>)}
      </svg>
      {layers.flatMap((l, i) => l.map((n, k) => (
        <button key={n.id} type="button" className={states[n.step]} disabled={!clickable} aria-pressed={selected === n.id} style={{ left: x(i) - step / 2, top: y(l, k) - NODE / 2, width: step }}
          aria-label={`${n.name}: ${n.what} (${STATE_TEXT[states[n.step]]})`} onClick={() => onSelect(n.id)}>
          <Dot node={n} loading={loading} />
          <b>{n.name}</b>
          <span className="vk-sub">{n.what}</span>
        </button>
      )))}
    </div>
  );
}
