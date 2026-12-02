/**
 * Red de agentes (2026-12-01): cada agente es una neurona y cada paso una capa. Mientras trabajan, los impulsos viajan
 * por las conexiones hacia la capa que está pensando; lo hecho queda encendido; lo que no hizo falta queda apagado.
 * La topología es la del motor (AgenticApiEngine.runOne): lectores, segunda lectura y revisores son especialistas.
 * Corridas viejas (un solo Lector o Revisor) se ven igual: los tres especialistas de ese paso se encienden juntos.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { IconType } from 'react-icons';
import {
  LuDatabase, LuGlobe, LuListChecks, LuTable2, LuScanEye, LuRepeat, LuScale, LuGitMerge, LuLink2, LuGavel,
  LuShieldCheck, LuWrench, LuBadgeCheck, LuEye,
} from 'react-icons/lu';
import type { RunDetail, RunStep } from '../../services/agentic.service';

export type NodeState = 'done' | 'run' | 'wait' | 'err' | 'skip';
interface NetNode { id: string; step: string; label: string; model: string; icon: IconType; part?: 'ingredientes' | 'tabla' | 'frente' }
interface Layer { title: string; nodes: NetNode[] }

export const LAYERS: Layer[] = [
  { title: 'Fuentes', nodes: [
    { id: 'fuentes', step: 'fuentes', label: 'Fotos y textos', model: 'código', icon: LuDatabase },
    { id: 'buscador', step: 'buscador', label: 'Buscador web', model: 'sonnet', icon: LuGlobe },
  ] },
  { title: 'Lectores', nodes: [
    { id: 'l-ing', step: 'lector', label: 'Ingredientes', model: 'sonnet', icon: LuListChecks, part: 'ingredientes' },
    { id: 'l-tab', step: 'lector', label: 'Tabla', model: 'sonnet', icon: LuTable2, part: 'tabla' },
    { id: 'l-fre', step: 'lector', label: 'Frente', model: 'sonnet', icon: LuScanEye, part: 'frente' },
  ] },
  { title: 'Segunda lectura', nodes: [
    { id: 's-ing', step: 'segundo', label: 'Ingredientes', model: 'sonnet', icon: LuRepeat },
    { id: 's-tab', step: 'segundo', label: 'Tabla', model: 'sonnet', icon: LuRepeat },
    { id: 's-des', step: 'segundo', label: 'Desempate', model: 'sonnet', icon: LuScale },
  ] },
  { title: 'Cruce', nodes: [{ id: 'cruce', step: 'cruce', label: 'Catálogo y decreto', model: 'código', icon: LuGitMerge }] },
  { title: 'Vinculador', nodes: [{ id: 'vin', step: 'vinculador', label: 'De a 4, en paralelo', model: 'sonnet', icon: LuLink2 }] },
  { title: 'Juez', nodes: [{ id: 'juez', step: 'juez', label: 'Variante fiel', model: 'haiku', icon: LuGavel }] },
  { title: 'Revisores', nodes: [
    { id: 'r-ing', step: 'revisor', label: 'Ingredientes', model: 'sonnet', icon: LuShieldCheck },
    { id: 'r-tab', step: 'revisor', label: 'Tabla', model: 'sonnet', icon: LuShieldCheck },
    { id: 'r-fre', step: 'revisor', label: 'Frente', model: 'sonnet', icon: LuShieldCheck },
  ] },
  { title: 'Corrector', nodes: [{ id: 'corr', step: 'corrector', label: 'Arregla lo marcado', model: 'sonnet', icon: LuWrench }] },
  { title: 'Segunda mirada', nodes: [
    { id: 'r2-ing', step: 'revisor2', label: 'Ingredientes', model: 'sonnet', icon: LuEye },
    { id: 'r2-tab', step: 'revisor2', label: 'Tabla', model: 'sonnet', icon: LuEye },
    { id: 'r2-fre', step: 'revisor2', label: 'Frente', model: 'sonnet', icon: LuEye },
  ] },
  { title: 'Resultado', nodes: [{ id: 'out', step: '__out', label: 'Propuesta', model: 'para validar', icon: LuBadgeCheck }] },
];

/** Lo que dice cada paso mientras trabaja. */
export const DOING: Record<string, string> = {
  fuentes: 'Juntando las fotos y los textos de la etiqueta',
  buscador: 'Buscando la etiqueta en internet',
  lector: 'Tres lectores leen a la vez: ingredientes, tabla y frente',
  segundo: 'Leyendo otra vez de cero para confirmar',
  cruce: 'Cruzando con el catálogo, el decreto y los controles',
  vinculador: 'Eligiendo la variante del catálogo de cada ingrediente',
  juez: 'Mirando que cada variante diga lo mismo que la etiqueta',
  revisor: 'Tres revisores revisan todo de cero',
  corrector: 'Arreglando lo que marcaron los revisores',
  revisor2: 'Segunda mirada a la propuesta corregida',
};

export function stepState(run: RunDetail | null, step: string): NodeState {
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

/** Resumen corto de un especialista del Lector (sale de lo que guardó el paso). */
function partSummary(step: RunStep | undefined, part: NetNode['part']): string | null {
  const p = step?.output?.porLector?.[part ?? ''];
  if (!p) return null;
  if (part === 'ingredientes') return `${p.ingredients?.length ?? 0} ingredientes${p.allergenStatement ? ' · alérgenos leídos' : ''}`;
  if (part === 'tabla') return `${p.nutrition?.rows?.length ?? 0} filas de la tabla`;
  return p.productName ? `Leyó «${p.productName}»` : 'Sin nombre en el frente';
}

export function AgentNetwork({ run }: { run: RunDetail | null }) {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const [selected, setSelected] = useState<string | null>(null);
  const motion = !reducedMotion();
  const horizontal = width >= 760;

  const states = useMemo(() => {
    const m: Record<string, NodeState> = {};
    for (const l of LAYERS) for (const n of l.nodes) m[n.id] = stepState(run, n.step);
    return m;
  }, [run]);

  // Posición de cada neurona: capas en columnas (escritorio) o en filas (celular).
  const layout = useMemo(() => {
    const pos: Record<string, { x: number; y: number }> = {};
    const titles: { x: number; y: number; text: string }[] = [];
    if (!width) return { pos, titles, height: 0 };
    if (horizontal) {
      const height = 380, pad = 56, top = 40;
      const colW = (width - pad * 2) / (LAYERS.length - 1);
      LAYERS.forEach((l, i) => {
        const x = pad + i * colW;
        titles.push({ x, y: 16, text: l.title });
        const gap = 104;
        l.nodes.forEach((n, k) => { pos[n.id] = { x, y: top + (height - top) / 2 + (k - (l.nodes.length - 1) / 2) * gap }; });
      });
      return { pos, titles, height };
    }
    const rowH = 138, top = 58;
    LAYERS.forEach((l, i) => {
      const y = top + i * rowH;
      titles.push({ x: 8, y: y - 48, text: l.title });
      const gap = Math.min(width / 3, 130);
      l.nodes.forEach((n, k) => { pos[n.id] = { x: width / 2 + (k - (l.nodes.length - 1) / 2) * gap, y }; });
    });
    return { pos, titles, height: top + (LAYERS.length - 1) * rowH + 70 };
  }, [width, horizontal]);

  // Conexiones: todas contra todas entre capas seguidas (y un puente cuando la capa del medio no hizo falta).
  const edges = useMemo(() => {
    const out: { key: string; d: string; kind: 'dim' | 'on' | 'flow' }[] = [];
    if (!width) return out;
    const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      // Salen del borde de la neurona (en vertical, por debajo del nombre) y llegan al borde de la siguiente.
      if (horizontal) {
        const x1 = a.x + NODE / 2 + 2, x2 = b.x - NODE / 2 - 2, dx = (x2 - x1) / 2;
        return `M${x1},${a.y} C${x1 + dx},${a.y} ${x2 - dx},${b.y} ${x2},${b.y}`;
      }
      const y1 = a.y + NODE / 2 + 40, y2 = b.y - NODE / 2 - 2, dy = (y2 - y1) / 2;
      return `M${a.x},${y1} C${a.x},${y1 + dy} ${b.x},${y2 - dy} ${b.x},${y2}`;
    };
    const kindOf = (a: NodeState, b: NodeState) => (a === 'done' && b === 'run' ? 'flow' : a === 'done' && (b === 'done' || b === 'err') ? 'on' : 'dim');
    const alive = (l: Layer) => l.nodes.some((n) => states[n.id] !== 'skip');
    for (let i = 0; i < LAYERS.length - 1; i++) {
      for (const a of LAYERS[i].nodes) for (const b of LAYERS[i + 1].nodes) {
        out.push({ key: `${a.id}>${b.id}`, d: curve(layout.pos[a.id], layout.pos[b.id]), kind: kindOf(states[a.id], states[b.id]) });
      }
      // Puente sobre capas que no hicieron falta (sin Buscador, sin Corrector…): el impulso sigue de largo.
      if (!alive(LAYERS[i + 1])) {
        let j = i + 1;
        while (j < LAYERS.length && !alive(LAYERS[j])) j++;
        if (j < LAYERS.length) for (const a of LAYERS[i].nodes) for (const b of LAYERS[j].nodes) {
          const kind = kindOf(states[a.id], states[b.id]);
          if (kind !== 'dim') out.push({ key: `${a.id}>>${b.id}`, d: curve(layout.pos[a.id], layout.pos[b.id]), kind });
        }
      }
    }
    return out;
  }, [layout, states, width, horizontal]);

  const live = run?.status === 'running';
  const activeNode = LAYERS.flatMap((l) => l.nodes).find((n) => states[n.id] === 'run');
  const focusId = selected ?? activeNode?.id ?? (run ? 'out' : null);
  const focus = LAYERS.flatMap((l) => l.nodes).find((n) => n.id === focusId) ?? null;
  const focusStep = focus ? run?.steps.find((s) => s.step === focus.step) : undefined;
  const focusState = focus ? states[focus.id] : 'wait';
  const focusText = !focus ? null
    : focus.step === '__out' ? (run?.status === 'done' ? `Nivel de confianza: ${run.confidence ?? '—'}${run.ready ? ' · listo para validar' : ''}${run.doubts?.length ? ` · ${run.doubts.length} cosas para mirar` : ''}` : live ? 'Se arma cuando terminen los revisores' : '—')
    : focusState === 'run' ? DOING[focus.step] ?? 'Trabajando'
    : focusState === 'skip' ? 'No hizo falta en esta corrida'
    : focusState === 'err' ? focusStep?.error ?? 'Se trabó'
    : focusState === 'done' ? (partSummary(focusStep, focus.part) ?? focusStep?.summary ?? 'Listo')
    : 'Esperando su turno';

  return (
    <div className="av-net">
      <div ref={wrap} className={`av-net-canvas${horizontal ? '' : ' av-net-vertical'}`} style={{ height: layout.height || 380 }}>
        <svg className="av-net-svg" width={width} height={layout.height} aria-hidden="true">
          <defs>
            <radialGradient id="av-pulse"><stop offset="0%" stopColor="#D8F0A0" /><stop offset="60%" stopColor="#7DB51C" /><stop offset="100%" stopColor="#5B8806" stopOpacity="0" /></radialGradient>
          </defs>
          {edges.map((e) => <path key={e.key} d={e.d} className={`av-net-edge av-net-edge-${e.kind}`} />)}
          {motion && edges.filter((e) => e.kind !== 'dim').map((e, i) => {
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
            <text key={t.text} x={t.x} y={t.y} className="av-net-title" textAnchor={horizontal ? 'middle' : 'start'}>{t.text}</text>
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

      {focus && (
        <div className={`av-net-detail av-net-detail-${focusState}`} role="status" aria-live="polite">
          <span className="av-net-detail-icon" aria-hidden="true"><focus.icon size={18} /></span>
          <div style={{ minWidth: 0 }}>
            <b>{LAYERS.find((l) => l.nodes.includes(focus))?.title} · {focus.label}</b>
            <p>{focusText}{focusState === 'run' && <span className="av-typing" aria-hidden="true"><i /><i /><i /></span>}</p>
            {focusStep && focusState !== 'run' && (focusStep.ms || focusStep.usd) ? (
              <span className="av-small av-muted">
                {focusStep.ms ? `${Math.round(focusStep.ms / 1000)} s` : ''}
                {focusStep.usd ? ` · US$ ${Number(focusStep.usd).toFixed(3)}` : ''}
                {focusStep.tokens?.calls ? ` · ${focusStep.tokens.calls} llamadas` : ''}
                {focus.part || focus.step === 'revisor' || focus.step === 'revisor2' || focus.step === 'segundo' ? ' (todo el paso)' : ''}
              </span>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
