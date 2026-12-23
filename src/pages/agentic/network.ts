/** Los pasos del workflow y en qué está cada uno, a partir de una corrida de /admin/agentic/live. */
import type { IconType } from 'react-icons';
import {
  LuBadgeCheck, LuDatabase, LuEye, LuGavel, LuGitMerge, LuGlobe, LuLink2, LuListChecks, LuRepeat, LuScale, LuScanEye, LuScanText, LuShieldCheck, LuTable2, LuWrench,
} from 'react-icons/lu';
import type { LiveRun, LiveStep } from '../../services/agentic.service';
import { count } from '../../components/panel';
import { levelText, plain, secs } from './parts';

export type NodeState = 'done' | 'run' | 'wait' | 'err' | 'skip';
type Part = 'ingredientes' | 'tabla' | 'frente';
export interface NetNode { id: string; step: string; name: string; what: string; icon: IconType; part?: Part }
export type Layer = NetNode[];

/** El último paso no es un agente: es la propuesta que queda. */
const RESULT = 'resultado';

/** ¿Esta corrida usó especialistas? (el Lector guardó lo de cada uno). */
export const usedSpecialists = (run: LiveRun | null) => !!run?.steps.find((s) => s.step === 'lector')?.parts;

/** Los pasos, con los agentes que de verdad corrieron. Los que trabajan a la vez van juntos. */
export function layersFor(run: LiveRun | null): Layer[] {
  const sp = usedSpecialists(run);
  const one = (step: string, name: string, what: string, icon: IconType): Layer => [{ id: step, step, name, what, icon }];
  const trio = (step: string, what: string, icon: IconType): Layer => [
    { id: `${step}-ing`, step, name: 'Ingredientes', what, icon }, { id: `${step}-tab`, step, name: 'Tabla', what, icon }, { id: `${step}-fre`, step, name: 'Frente', what, icon },
  ];
  return [
    [
      { id: 'fuentes', step: 'fuentes', name: 'Fuentes', what: 'Junta fotos y textos', icon: LuDatabase },
      { id: 'buscador', step: 'buscador', name: 'Buscador web', what: 'Busca la etiqueta', icon: LuGlobe },
    ],
    sp ? [
      { id: 'l-ing', step: 'lector', name: 'Ingredientes', what: 'Lector', icon: LuListChecks, part: 'ingredientes' as const },
      { id: 'l-tab', step: 'lector', name: 'Tabla', what: 'Lector', icon: LuTable2, part: 'tabla' as const },
      { id: 'l-fre', step: 'lector', name: 'Frente', what: 'Lector', icon: LuScanEye, part: 'frente' as const },
    ] : one('lector', 'Lector', 'Lee la etiqueta', LuScanText),
    sp ? [
      { id: 's-ing', step: 'segundo', name: 'Ingredientes', what: 'Segunda lectura', icon: LuRepeat },
      { id: 's-tab', step: 'segundo', name: 'Tabla', what: 'Segunda lectura', icon: LuRepeat },
      { id: 's-des', step: 'segundo', name: 'Desempate', what: 'Segunda lectura', icon: LuScale },
    ] : one('segundo', 'Segunda lectura', 'Relee y desempata', LuRepeat),
    one('cruce', 'Cruce', 'Catálogo y decreto', LuGitMerge),
    one('vinculador', 'Vinculador', 'Elige los ingredientes', LuLink2),
    ...(run?.steps.some((s) => s.step === 'juez') ? [one('juez', 'Juez', 'Controla la elección', LuGavel)] : []),
    sp ? trio('revisor', 'Revisor', LuShieldCheck) : one('revisor', 'Revisor', 'Revisa todo', LuShieldCheck),
    one('corrector', 'Corrector', 'Arregla lo marcado', LuWrench),
    sp ? trio('revisor2', 'Segunda mirada', LuEye) : one('revisor2', 'Segunda mirada', 'Revisa lo corregido', LuEye),
    one(RESULT, 'Propuesta', 'Para validar', LuBadgeCheck),
  ];
}

/** Lo que dice cada paso mientras trabaja. */
export function doingText(step: string, specialists: boolean): string {
  const t: Record<string, string> = {
    fuentes: 'Juntando las fotos y los textos de la etiqueta',
    buscador: 'Buscando la etiqueta en internet',
    lector: specialists ? 'Tres lectores leen a la vez: ingredientes, tabla y frente' : 'Leyendo la etiqueta renglón por renglón',
    segundo: 'Leyendo otra vez de cero para confirmar',
    cruce: 'Cruzando con el catálogo, el decreto y los controles',
    vinculador: 'Eligiendo el ingrediente del catálogo que corresponde a cada uno',
    juez: 'Mirando que cada ingrediente diga lo mismo que la etiqueta',
    revisor: specialists ? 'Tres revisores revisan todo de cero' : 'Revisando todo de cero, con las fotos',
    corrector: 'Arreglando lo que marcó el Revisor',
    revisor2: 'Mirando de nuevo la propuesta corregida',
  };
  return t[step] ?? 'Trabajando';
}

function stepState(run: LiveRun, step: string): NodeState {
  const live = run.status === 'running';
  if (step === RESULT) return run.status === 'done' ? 'done' : run.status === 'error' ? 'err' : 'wait';
  const st = run.steps.find((x) => x.step === step);
  if (st?.status === 'error') return 'err';
  if (st?.status === 'running' || (live && !st && run.currentStep === step)) return 'run';
  if (st?.status === 'skipped') return 'skip';
  if (st?.status === 'done') return 'done';
  return live ? 'wait' : 'skip';
}

/** Estado de cada paso. Entre uno y otro (guardar, armar el informe) ninguno figura trabajando: se enciende el próximo
 *  que espera, para que no parezca que se frenaron. */
export function stepStates(run: LiveRun | null, layers: Layer[]): Record<string, NodeState> {
  const order = [...new Set(layers.flat().map((n) => n.step))];
  const states = Object.fromEntries(order.map((s) => [s, run ? stepState(run, s) : 'wait'])) as Record<string, NodeState>;
  if (run?.status === 'running' && !order.some((s) => states[s] === 'run')) {
    const next = order.find((s) => s !== RESULT && states[s] === 'wait');
    if (next) states[next] = 'run';
  }
  return states;
}

export function activeNode(run: LiveRun | null) {
  const layers = layersFor(run);
  const states = stepStates(run, layers);
  return layers.flat().find((n) => states[n.step] === 'run') ?? null;
}

function partText(step: LiveStep | undefined, part?: Part) {
  const p = step?.parts;
  if (!p || !part) return null;
  if (part === 'ingredientes') return count(p.ingredientes, 'ingrediente', 'ingredientes');
  if (part === 'tabla') return `${count(p.filas, 'fila', 'filas')} de la tabla`;
  return p.nombre ? `Leyó «${p.nombre}»` : 'Sin nombre en el frente';
}

/** Qué hizo o está haciendo un paso en esta corrida. */
export function nodeText(node: NetNode, state: NodeState, run: LiveRun, now: number): string {
  if (node.step === RESULT) {
    if (run.status === 'running') return 'Se arma cuando terminan de revisar';
    if (run.status === 'error') return 'No llegaron a armarla';
    return [run.confidence && levelText(run.confidence), run.ready && 'listo para validar', run.doubtCount > 0 && `${count(run.doubtCount, 'cosa', 'cosas')} para mirar`].filter(Boolean).join(' · ') || 'Lista';
  }
  const step = run.steps.find((s) => s.step === node.step);
  if (state === 'run') return `${doingText(node.step, usedSpecialists(run))}${step?.startedAt ? ` · hace ${secs(now - new Date(step.startedAt).getTime())}` : ''}`;
  if (state === 'skip') return 'No hizo falta';
  if (state === 'err') return step?.error ?? 'Se trabó';
  if (state === 'wait') return 'Esperando su turno';
  const text = plain(partText(step, node.part) ?? step?.summary ?? 'Listo');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
