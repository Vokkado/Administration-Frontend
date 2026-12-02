/**
 * Red de agentes (2026-12-01, actualizada 02/12): cada agente es una neurona y cada paso una capa. Mientras trabajan,
 * los impulsos viajan hacia la capa que está pensando; lo hecho queda encendido; lo que no hizo falta, apagado.
 * La red se arma con los agentes que de verdad corrieron en ESA corrida: con un Lector y un Revisor (el motor de
 * producción) o con especialistas (ingredientes, tabla, frente) si los hubo; el Juez solo si corrió.
 * Los datos vienen de /admin/agentic/live (liviano: sin lo que leyó cada agente).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { IconType } from 'react-icons';
import {
  LuDatabase, LuGlobe, LuListChecks, LuTable2, LuScanEye, LuRepeat, LuScale, LuGitMerge, LuLink2, LuGavel,
  LuShieldCheck, LuWrench, LuBadgeCheck, LuEye, LuScanText,
} from 'react-icons/lu';
import type { LiveRun, LiveStep } from '../../services/agentic.service';

export type NodeState = 'done' | 'run' | 'wait' | 'err' | 'skip';
type EdgeKind = 'dim' | 'on' | 'flow';
interface NetNode { id: string; step: string; label: string; model: string; icon: IconType; part?: 'ingredientes' | 'tabla' | 'frente' }
export interface Layer { title: string; nodes: NetNode[] }

/** ¿Esta corrida usó especialistas? (el Lector guardó lo de cada uno). */
export const usedSpecialists = (run: LiveRun | null) => !!run?.steps.find((s) => s.step === 'lector')?.parts;

/** Las capas de la red para una corrida (con los agentes que de verdad corrieron). */
export function layersFor(run: LiveRun | null): Layer[] {
  const sp = usedSpecialists(run);
  const juez = !!run?.steps.some((s) => s.step === 'juez');
  const trio = (prefix: string, step: string, icon: IconType): NetNode[] => [
    { id: `${prefix}-ing`, step, label: 'Ingredientes', model: 'sonnet', icon },
    { id: `${prefix}-tab`, step, label: 'Tabla', model: 'sonnet', icon },
    { id: `${prefix}-fre`, step, label: 'Frente', model: 'sonnet', icon },
  ];
  const layers: (Layer | null)[] = [
    { title: 'Fuentes', nodes: [
      { id: 'fuentes', step: 'fuentes', label: 'Fotos y textos', model: 'código', icon: LuDatabase },
      { id: 'buscador', step: 'buscador', label: 'Buscador web', model: 'sonnet', icon: LuGlobe },
    ] },
    sp ? { title: 'Lectores', nodes: [
      { id: 'l-ing', step: 'lector', label: 'Ingredientes', model: 'sonnet', icon: LuListChecks, part: 'ingredientes' },
      { id: 'l-tab', step: 'lector', label: 'Tabla', model: 'sonnet', icon: LuTable2, part: 'tabla' },
      { id: 'l-fre', step: 'lector', label: 'Frente', model: 'sonnet', icon: LuScanEye, part: 'frente' },
    ] } : { title: 'Lector', nodes: [{ id: 'lector', step: 'lector', label: 'Lee la etiqueta', model: 'sonnet', icon: LuScanText }] },
    { title: 'Segunda lectura', nodes: sp
      ? [{ id: 's-ing', step: 'segundo', label: 'Ingredientes', model: 'sonnet', icon: LuRepeat }, { id: 's-tab', step: 'segundo', label: 'Tabla', model: 'sonnet', icon: LuRepeat }, { id: 's-des', step: 'segundo', label: 'Desempate', model: 'sonnet', icon: LuScale }]
      : [{ id: 's-rel', step: 'segundo', label: 'Relee de cero', model: 'sonnet', icon: LuRepeat }, { id: 's-des', step: 'segundo', label: 'Desempate', model: 'sonnet', icon: LuScale }] },
    { title: 'Cruce', nodes: [{ id: 'cruce', step: 'cruce', label: 'Catálogo y decreto', model: 'código', icon: LuGitMerge }] },
    { title: 'Vinculador', nodes: [{ id: 'vin', step: 'vinculador', label: sp ? 'De a 4, en paralelo' : 'Elige y carga', model: 'sonnet', icon: LuLink2 }] },
    juez ? { title: 'Juez', nodes: [{ id: 'juez', step: 'juez', label: 'Variante fiel', model: 'haiku', icon: LuGavel }] } : null,
    sp ? { title: 'Revisores', nodes: trio('r', 'revisor', LuShieldCheck) }
      : { title: 'Revisor', nodes: [{ id: 'rev', step: 'revisor', label: 'Revisa todo', model: 'sonnet', icon: LuShieldCheck }] },
    { title: 'Corrector', nodes: [{ id: 'corr', step: 'corrector', label: 'Arregla lo marcado', model: 'sonnet', icon: LuWrench }] },
    sp ? { title: 'Segunda mirada', nodes: trio('r2', 'revisor2', LuEye) }
      : { title: 'Segunda mirada', nodes: [{ id: 'rev2', step: 'revisor2', label: 'Revisa lo corregido', model: 'sonnet', icon: LuEye }] },
    { title: 'Resultado', nodes: [{ id: 'out', step: '__out', label: 'Propuesta', model: 'para validar', icon: LuBadgeCheck }] },
  ];
  return layers.filter((l): l is Layer => !!l);
}

/** Lo que dice cada paso mientras trabaja. */
export function doingText(step: string, specialists: boolean): string {
  const t: Record<string, string> = {
    fuentes: 'Juntando las fotos y los textos de la etiqueta',
    buscador: 'Buscando la etiqueta en internet',
    lector: specialists ? 'Tres lectores leen a la vez: ingredientes, tabla y frente' : 'Leyendo la etiqueta renglón por renglón',
    segundo: 'Leyendo otra vez de cero para confirmar',
    cruce: 'Cruzando con el catálogo, el decreto y los controles',
    vinculador: 'Eligiendo la variante del catálogo de cada ingrediente',
    juez: 'Mirando que cada variante diga lo mismo que la etiqueta',
    revisor: specialists ? 'Tres revisores revisan todo de cero' : 'Revisando todo de cero, con las fotos',
    corrector: 'Arreglando lo que marcó el Revisor',
    revisor2: 'Segunda mirada a la propuesta corregida',
  };
  return t[step] ?? 'Trabajando';
}

export function stepState(run: LiveRun | null, step: string): NodeState {
  if (!run) return 'wait';
  const live = run.status === 'running';
  if (step === '__out') return run.status === 'done' ? 'done' : run.status === 'error' ? 'err' : 'wait';
  const st = run.steps.find((x) => x.step === step);
  if (st?.status === 'error') return 'err';
  if (st?.status === 'running' || (live && !st && run.currentStep === step)) return 'run';
  if (st?.status === 'skipped') return 'skip';
  if (st?.status === 'done') return 'done';
  return live ? 'wait' : 'skip';
}

/** Estado de cada paso. Entre un paso y otro (guardar, armar el informe) ninguno figura trabajando: se enciende el
 *  próximo que espera, para que la red no se quede quieta en plena corrida. */
export function networkStates(run: LiveRun | null, layers: Layer[] = layersFor(run)): Record<string, NodeState> {
  const order = [...new Set(layers.flatMap((l) => l.nodes.map((n) => n.step)))];
  const m: Record<string, NodeState> = {};
  for (const s of order) m[s] = stepState(run, s);
  if (run?.status === 'running' && !order.some((s) => m[s] === 'run')) {
    const next = order.find((s) => s !== '__out' && m[s] === 'wait');
    if (next) m[next] = 'run';
  }
  return m;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const NODE = 46;

/** Resumen corto de un especialista del Lector. */
function partSummary(step: LiveStep | undefined, part: NetNode['part']): string | null {
  const p = step?.parts;
  if (!p || !part) return null;
  if (part === 'ingredientes') return `${p.ingredientes} ingredientes`;
  if (part === 'tabla') return `${p.filas} filas de la tabla`;
  return p.nombre ? `Leyó «${p.nombre}»` : 'Sin nombre en el frente';
}

export const secs = (ms: number) => (ms < 60_000 ? `${Math.max(0, Math.round(ms / 1000))} s` : `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`);

/** `now`: hora del servidor (ms), corregida; la manda LiveTab y avanza cada segundo mientras trabajan. */
/** `idle`: no están trabajando → la red se ve apagada (todo en el mismo tono, sin impulsos) hasta que arranca. */
export function AgentNetwork({ run, now, idle = false }: { run: LiveRun | null; now: number; idle?: boolean }) {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const [selected, setSelected] = useState<string | null>(null);
  const motion = !reducedMotion();
  // En columnas solo si entran los títulos de las capas; si no, en filas.
  const horizontal = width >= 1000;
  const sp = usedSpecialists(run);
  const hasJuez = !!run?.steps.some((s) => s.step === 'juez');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const LAYERS = useMemo(() => layersFor(run), [sp, hasJuez]);

  const states = useMemo(() => {
    const byStep = networkStates(run, LAYERS);
    const m: Record<string, NodeState> = {};
    for (const l of LAYERS) for (const n of l.nodes) m[n.id] = byStep[n.step];
    return m;
  }, [run, LAYERS]);

  // Posición de cada neurona: capas en columnas (escritorio) o en filas (celular).
  const layout = useMemo(() => {
    const pos: Record<string, { x: number; y: number }> = {};
    const titles: { x: number; y: number; text: string }[] = [];
    if (!width) return { pos, titles, height: 0 };
    if (horizontal) {
      // Las neuronas al medio y los títulos de las capas en una fila abajo.
      // Alto según la capa con más agentes: la fila de títulos queda pegada a la red.
      const gap = 104, pad = 56;
      const half = ((Math.max(...LAYERS.map((l) => l.nodes.length)) - 1) / 2) * gap;
      const mid = 44 + half, titleY = mid + half + 96, height = titleY + 18;
      const colW = (width - pad * 2) / (LAYERS.length - 1);
      LAYERS.forEach((l, i) => {
        const x = pad + i * colW;
        titles.push({ x, y: titleY, text: l.title });
        l.nodes.forEach((n, k) => { pos[n.id] = { x, y: mid + (k - (l.nodes.length - 1) / 2) * gap }; });
      });
      return { pos, titles, height };
    }
    // En filas: el título de la capa va debajo de sus neuronas.
    const rowH = 166, top = 40;
    LAYERS.forEach((l, i) => {
      const y = top + i * rowH;
      titles.push({ x: width / 2, y: y + 76, text: l.title });
      const gap = Math.min(width / 3, 130);
      l.nodes.forEach((n, k) => { pos[n.id] = { x: width / 2 + (k - (l.nodes.length - 1) / 2) * gap, y }; });
    });
    return { pos, titles, height: top + (LAYERS.length - 1) * rowH + 96 };
  }, [width, horizontal, LAYERS]);

  // Conexiones (pedido del usuario: que no se entreveren): entre cada capa y la siguiente, todo se junta en un PUNTO DE
  // UNIÓN y de ahí sale a la capa siguiente. Si una capa entera no hizo falta, el impulso la saltea por el eje.
  const net = useMemo(() => {
    const out: { key: string; d: string; kind: EdgeKind }[] = [];
    const hubs: { key: string; x: number; y: number; kind: EdgeKind }[] = [];
    const boxes: { key: string; x: number; y: number; w: number; h: number; state: NodeState }[] = [];
    if (!width) return { out, hubs, boxes };
    type P = { x: number; y: number };
    const below = NODE / 2 + 66; // en vertical, las líneas salen por debajo del nombre y del título de la capa
    const centers: P[] = LAYERS.map((l) => {
      const ps = l.nodes.map((n) => layout.pos[n.id]);
      return { x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length };
    });
    const hubAt = (i: number): P => horizontal
      ? { x: (centers[i].x + centers[i + 1].x) / 2, y: centers[i].y }
      : { x: centers[i].x, y: (centers[i].y + below + centers[i + 1].y - NODE / 2) / 2 };
    const seg = (a: P, b: P, fromNode: boolean, toNode: boolean) => {
      if (horizontal) {
        const x1 = fromNode ? a.x + NODE / 2 + 2 : a.x, x2 = toNode ? b.x - NODE / 2 - 2 : b.x, dx = (x2 - x1) / 2;
        return `M${x1},${a.y} C${x1 + dx},${a.y} ${x2 - dx},${b.y} ${x2},${b.y}`;
      }
      const y1 = fromNode ? a.y + below : a.y, y2 = toNode ? b.y - NODE / 2 - 2 : b.y, dy = (y2 - y1) / 2;
      return `M${a.x},${y1} C${a.x},${y1 + dy} ${b.x},${y2 - dy} ${b.x},${y2}`;
    };
    const kindOf = (src: NodeState, dst: NodeState): EdgeKind =>
      src === 'done' && dst === 'run' ? 'flow' : src === 'done' && (dst === 'done' || dst === 'err') ? 'on' : 'dim';
    const ls: NodeState[] = LAYERS.map((l) => {
      const st = l.nodes.map((n) => states[n.id]);
      return st.includes('run') ? 'run' : st.includes('err') ? 'err' : st.includes('done') ? 'done' : st.every((s) => s === 'skip') ? 'skip' : 'wait';
    });
    const prevAlive = (i: number) => { let j = i; while (j > 0 && ls[j] === 'skip') j--; return ls[j]; };
    const nextAlive = (i: number) => { let j = i; while (j < ls.length - 1 && ls[j] === 'skip') j++; return ls[j]; };
    for (let i = 0; i < LAYERS.length - 1; i++) {
      const h = hubAt(i), src = prevAlive(i), dst = nextAlive(i + 1);
      const hubKind = kindOf(src, dst);
      hubs.push({ key: `h${i}`, ...h, kind: hubKind });
      for (const a of LAYERS[i].nodes) out.push({ key: `${a.id}>h${i}`, d: seg(layout.pos[a.id], h, true, false), kind: states[a.id] === 'skip' ? 'dim' : kindOf(states[a.id], dst) });
      for (const b of LAYERS[i + 1].nodes) out.push({ key: `h${i}>${b.id}`, d: seg(h, layout.pos[b.id], false, true), kind: states[b.id] === 'skip' ? 'dim' : kindOf(src, states[b.id]) });
      // Capa entera que no hizo falta (sin Corrector, sin Segunda mirada): el impulso pasa de largo por el eje.
      if (i > 0 && ls[i] === 'skip') {
        const p = hubAt(i - 1);
        out.push({ key: `h${i - 1}>>h${i}`, d: horizontal ? `M${p.x},${p.y} L${h.x},${h.y}` : `M${p.x},${p.y} L${h.x},${h.y}`, kind: hubKind });
      }
    }
    // Cajas: los especialistas de una misma capa van agrupados.
    LAYERS.forEach((l, i) => {
      if (l.nodes.length < 2) return;
      const ps = l.nodes.map((n) => layout.pos[n.id]);
      // En columnas, la caja deja lugar al punto de unión entre capas vecinas.
      const half = horizontal ? Math.min(56, (centers[1].x - centers[0].x) / 2 - 9) : 58;
      const x0 = Math.min(...ps.map((p) => p.x)) - half, x1 = Math.max(...ps.map((p) => p.x)) + half;
      const y0 = Math.min(...ps.map((p) => p.y)) - 34, y1 = Math.max(...ps.map((p) => p.y)) + (horizontal ? 66 : 86);
      boxes.push({ key: `b${i}`, x: x0, y: y0, w: x1 - x0, h: y1 - y0, state: ls[i] });
    });
    return { out, hubs, boxes };
  }, [layout, states, width, horizontal, LAYERS]);
  const edges = net.out;

  const live = run?.status === 'running';
  const activeNode = LAYERS.flatMap((l) => l.nodes).find((n) => states[n.id] === 'run');
  const focusId = selected ?? activeNode?.id ?? (run ? 'out' : null);
  const focus = LAYERS.flatMap((l) => l.nodes).find((n) => n.id === focusId) ?? null;
  const focusStep = focus ? run?.steps.find((s) => s.step === focus.step) : undefined;
  const focusState = focus ? states[focus.id] : 'wait';
  const focusText = !focus ? null
    : focus.step === '__out' ? (run?.status === 'done' ? `Nivel de confianza: ${run.confidence ?? '—'}${run.ready ? ' · listo para validar' : ''}${run.doubtCount ? ` · ${run.doubtCount} cosas para mirar` : ''}` : live ? 'Se arma cuando terminen los revisores' : '—')
    : focusState === 'run' ? `${doingText(focus.step, sp)}${focusStep?.startedAt ? ` · hace ${secs(now - new Date(focusStep.startedAt).getTime())}` : ''}`
    : focusState === 'skip' ? 'No hizo falta en esta corrida'
    : focusState === 'err' ? focusStep?.error ?? 'Se trabó'
    : focusState === 'done' ? (partSummary(focusStep, focus.part) ?? focusStep?.summary ?? 'Listo')
    : 'Esperando su turno';

  return (
    <div className="av-net">
      <div ref={wrap} className={`av-net-canvas${horizontal ? '' : ' av-net-vertical'}${idle ? ' av-net-idle' : ''}`} style={{ height: layout.height || 380 }}>
        <svg className="av-net-svg" width={width} height={layout.height} aria-hidden="true">
          <defs>
            <radialGradient id="av-pulse"><stop offset="0%" stopColor="#D8F0A0" /><stop offset="60%" stopColor="#7DB51C" /><stop offset="100%" stopColor="#5B8806" stopOpacity="0" /></radialGradient>
          </defs>
          {net.boxes.map((b) => <rect key={b.key} x={b.x} y={b.y} width={b.w} height={b.h} rx={18} className={`av-net-box av-net-box-${b.state}`} />)}
          {edges.map((e) => <path key={e.key} d={e.d} className={`av-net-edge av-net-edge-${e.kind}`} />)}
          {net.hubs.map((h) => <circle key={h.key} cx={h.x} cy={h.y} r={h.kind === 'flow' ? 5 : 3.5} className={`av-net-hub av-net-hub-${h.kind}`} />)}
          {motion && !idle && edges.filter((e) => e.kind !== 'dim').map((e, i) => {
            const flow = e.kind === 'flow';
            // En los que trabajan, impulsos rápidos y seguidos; en lo ya hecho, alguno lento cada tanto (la red respira).
            const dur = flow ? 1.3 + (i % 5) * 0.12 : 5 + (i % 7) * 0.9;
            return [0, 1].slice(0, flow ? 2 : 1).map((k) => (
              <circle key={`${e.key}-${k}`} r={flow ? 3.6 : 2.4} fill="url(#av-pulse)" opacity={flow ? 1 : 0.55}>
                <animateMotion dur={`${dur}s`} begin={`${(-((i * 0.37) % dur) - k * dur / 2).toFixed(2)}s`} repeatCount="indefinite" path={e.d} />
              </circle>
            ));
          })}
          {layout.titles.map((t) => (
            <text key={t.text} x={t.x} y={t.y} className="av-net-title" textAnchor="middle">
              {/* En columnas, los títulos de dos palabras van en dos renglones. */}
              {horizontal && t.text.includes(' ')
                ? t.text.split(' ').map((w, k) => <tspan key={w} x={t.x} dy={k ? 13 : -6}>{w}</tspan>)
                : t.text}
            </text>
          ))}
        </svg>
        {LAYERS.flatMap((l) => l.nodes).map((n) => {
          const p = layout.pos[n.id];
          if (!p) return null;
          const st = states[n.id];
          const Icon = n.icon;
          return (
            <button key={n.id} type="button" className={`av-neuron av-neuron-${st}${focusId === n.id ? ' av-neuron-focus' : ''}`}
              style={{ left: p.x - NODE / 2, top: p.y - NODE / 2 }} onClick={() => setSelected(selected === n.id ? null : n.id)}
              aria-label={`${LAYERS.find((l) => l.nodes.includes(n))?.title}: ${n.label} (${st === 'run' ? 'trabajando' : st === 'done' ? 'listo' : st === 'skip' ? 'no hizo falta' : st === 'err' ? 'error' : 'esperando'})`}>
              <span className="av-neuron-core"><Icon size={20} aria-hidden="true" /></span>
              <span className="av-neuron-label">{n.label}</span>
              <span className="av-neuron-model">{n.model}</span>
            </button>
          );
        })}
      </div>

      {/* El detalle solo al tocar un agente (lo que está haciendo ya lo dice la línea de arriba). */}
      {focus && selected && (
        <div className={`av-net-detail av-net-detail-${focusState}`} role="status" aria-live="polite">
          <span className="av-net-detail-icon" aria-hidden="true"><focus.icon size={18} /></span>
          <div style={{ minWidth: 0 }}>
            <b>{LAYERS.find((l) => l.nodes.includes(focus))?.title} · {focus.label}</b>
            <p>{focusText}{focusState === 'run' && <span className="av-typing" aria-hidden="true"><i /><i /><i /></span>}</p>
            {focusStep && focusState !== 'run' && (focusStep.ms || focusStep.usd) ? (
              <span className="av-small av-muted">
                {focusStep.ms ? `${Math.round(focusStep.ms / 1000)} s` : ''}
                {focusStep.usd ? ` · US$ ${Number(focusStep.usd).toFixed(3)}` : ''}
                {focusStep.calls ? ` · ${focusStep.calls} llamadas` : ''}
                {focus.part || focus.step === 'revisor' || focus.step === 'revisor2' || focus.step === 'segundo' ? ' (todo el paso)' : ''}
              </span>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
