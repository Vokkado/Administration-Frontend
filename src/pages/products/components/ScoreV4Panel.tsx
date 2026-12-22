/**
 * Puntaje v4 (el que guarda y ve la app desde el 2026-11-22), con su desglose y, desde el 2026-11-29, la barrita del nivel
 * de procesamiento (nada / procesado / leve / ultra / intenso) con cada ingrediente y lo que resta.
 * Modelo: pilares (nutrición 60 % · procesamiento 25 % · aditivos 15 %) por familia de producto, con techo,
 * los mismos 5 tramos de color que la app (85/65/45/25) y confianza según la calidad de los datos. Especificación: Backend/docs/MODELO_PUNTAJE_V4.md.
 */
import { useState } from 'react';
import { apiService } from '../../../services/api.service';
import { scoreColor } from '../../../constants/scoreColors';
export interface ScoreV4Result {
  score: number | null;
  reason?: string;
  family?: string;
  pillars?: { nutrition: number; processing: number; additives: number };
  novaMarkers?: number;
  /** Nivel de procesamiento (modelo graduado 2026-11-29) e intensidad 0–100. */
  novaLevel?: 'nada' | 'procesado' | 'leve' | 'ultra' | 'intenso';
  novaIntensity?: number | null;
  ceilingEscaped?: boolean;
  cap?: string | null;
  confidence?: 'alta' | 'media' | 'baja';
  dataIssues?: string[];
  estimates?: string[];
  version?: string;
  undeclared?: string[];
  explanation?: ScoreExplanation;
  /** Puntaje aproximado: al producto le falta información (sin tabla, sin porción, datos clave o sin tipo). */
  approximate?: boolean;
  approxReasons?: string[];
  /** 'nutrition': la app le pide al próximo usuario una foto de la tabla nutricional. */
  photoNeeded?: 'nutrition' | null;
}

/** Desglose transparente (el mismo que verá la app): arranca en el máximo de su familia (start) + Σ delta = puntaje. */
export interface ScoreExplanation {
  headline: string;
  start?: number;
  startDetail?: string | null;
  groups: Array<{ id: string; label: string; subtotal: number; summary?: string; items?: Array<{ label: string; note?: string | null; delta: number }>; meter?: ProcessingMeter }>;
  steps: Array<{ id: string; group: string; label: string; detail: string | null; delta: number; estimated: boolean }>;
  good: string[];
  notices: Array<{ kind: 'undeclared' | 'estimated' | 'data' | 'info' | 'approximate'; text: string }>;
  approximate?: boolean;
}
/** Barrita del nivel de procesamiento (la misma que la app). */
export interface ProcessingMeter { level: 'nada' | 'procesado' | 'leve' | 'ultra' | 'intenso'; step: number; label: string; intensity: number | null; description: string }
const METER_COLORS = ['#1baf7a', '#8cc63f', '#eda100', '#eb6834', 'var(--vk-red)'];
const METER_STEPS = ['Nada', 'Procesado', 'Leve', 'Ultra', 'Intenso'];
function MeterBar({ m }: { m: ProcessingMeter }) {
  return (
    <div style={{ margin: '4px 0 6px 12px' }} aria-label={`Nivel de procesamiento: ${m.label}`}>
      <div style={{ display: 'flex', gap: 3 }}>
        {METER_STEPS.map((_, i) => <div key={i} style={{ flex: 1, height: 7, borderRadius: 2, background: i <= m.step ? METER_COLORS[m.step] : 'var(--vk-line)' }} />)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, opacity: 0.6, marginTop: 2 }}>{METER_STEPS.map((x) => <span key={x}>{x}</span>)}</div>
      <div style={{ marginTop: 4 }}><strong style={{ color: METER_COLORS[m.step] }}>{m.label}</strong>{m.intensity != null && m.step >= 2 ? <span style={{ opacity: 0.7 }}> · intensidad {m.intensity}/100</span> : null}</div>
      <div style={{ fontSize: 12, opacity: 0.75 }}>{m.description}</div>
    </div>
  );
}
const num = (x: number) => (x > 0 ? '+' : x < 0 ? '−' : '') + String(Math.abs(x)).replace('.', ',');

function Breakdown({ e, score }: { e: ScoreExplanation; score: number }) {
  // Defensivo: una respuesta parcial (backend viejo o error) no puede tirar el modal.
  const notices = e.notices ?? [];
  const groups = e.groups ?? [];
  const steps = e.steps ?? [];
  const good = e.good ?? [];
  const undeclared = notices.filter((n) => n.kind === 'undeclared');
  const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '3px 0' };
  return (
    <div style={{ marginTop: 10, fontSize: 13 }}>
      {undeclared.map((n, i) => (
        <div key={`u${i}`} role="alert" style={{ background: 'var(--vk-amber-bg)', border: '1px solid var(--vk-amber-line)', color: 'var(--vk-amber)', borderRadius: 12, padding: '6px 8px', marginBottom: 6 }}>{n.text}</div>
      ))}
      <p style={{ margin: '0 0 8px', fontStyle: 'italic' }}>{e.headline}</p>
      <div style={{ borderTop: '1px solid var(--vk-line)', paddingTop: 6 }}>
        <div style={{ ...row, fontWeight: 600 }}>
          <span>Arranca en{e.startDetail ? <span style={{ fontWeight: 400, opacity: 0.7 }}> — {e.startDetail}</span> : null}</span>
          <span>{e.start ?? 100}</span>
        </div>
        {groups.map((g) => (
          <div key={g.id} style={{ marginTop: 4 }}>
            <div style={{ ...row, fontWeight: 600 }}><span>{g.label}</span><span>{num(g.subtotal)}</span></div>
            {g.meter && <MeterBar m={g.meter} />}
            {g.meter && g.items ? (
              <>
                {g.items.filter((it) => it.delta !== 0).map((it, i) => (
                  <div key={`pi${i}`} style={{ ...row, paddingLeft: 12, opacity: 0.9 }}>
                    <span>{it.label}{it.note ? <span style={{ opacity: 0.7 }}> — {it.note}</span> : null}</span>
                    <span style={{ whiteSpace: 'nowrap' }}>{num(it.delta)}</span>
                  </div>
                ))}
                {g.items.some((it) => it.delta === 0) && (
                  <div style={{ ...row, paddingLeft: 12, fontSize: 12, opacity: 0.6 }}>
                    <span>Sin efecto: {g.items.filter((it) => it.delta === 0).map((it) => it.label).join(', ')}</span>
                  </div>
                )}
              </>
            ) : steps.filter((s) => s.group === g.id).map((s) => (
              <div key={s.id} style={{ ...row, paddingLeft: 12, opacity: 0.9 }}>
                <span>{s.label}{s.detail ? <span style={{ opacity: 0.7 }}> — {s.detail}</span> : null}</span>
                <span style={{ whiteSpace: 'nowrap' }}>{s.estimated ? '≈ ' : ''}{num(s.delta)}</span>
              </div>
            ))}
          </div>
        ))}
        <div style={{ ...row, fontWeight: 700, borderTop: '1px solid var(--vk-line)', marginTop: 4, paddingTop: 6 }}><span>Puntaje final</span><span>{score}</span></div>
      </div>
      {!!good.length && <div style={{ marginTop: 6 }}>A favor: {good.join(' · ')}</div>}
      {notices.filter((n) => n.kind !== 'undeclared').map((n, i) => <div key={`n${i}`} style={{ marginTop: 4, fontSize: 12, opacity: 0.85 }}>{n.kind === 'approximate' ? '≈' : 'ⓘ'} {n.text}</div>)}
    </div>
  );
}

/** Mismos 5 tramos y colores que el puntaje de la app (85/65/45/25), con nombres neutros. */
function light(score: number): { color: string; label: string } {
  const s = Math.round(score);
  const color = scoreColor(s);
  if (s >= 85) return { color, label: 'Muy alto' };
  if (s >= 65) return { color, label: 'Alto' };
  if (s >= 45) return { color, label: 'Medio' };
  if (s >= 25) return { color, label: 'Bajo' };
  return { color, label: 'Muy bajo' };
}

const CONFIDENCE: Record<string, { color: string; text: string }> = {
  alta: { color: 'var(--color-primary-dark)', text: 'Confianza alta: datos completos y coherentes' },
  media: { color: '#F9A825', text: 'Confianza media: algún dato faltante se estimó del lado conservador' },
  baja: { color: 'var(--vk-red)', text: 'Confianza baja: la ficha tiene datos que se contradicen (revisarla)' },
};

const KEY_LABEL: Record<string, string> = { sugar: 'azúcares', sodium: 'sodio', sat: 'grasas saturadas', energy: 'calorías' };
const human = (s: string) => s.replace(/\b(sugar|sodium|sat|energy)\b/g, (k) => KEY_LABEL[k] ?? k);

/** Borra la frase de IA guardada del producto: se vuelve a redactar la próxima vez que alguien abra el desglose en la app. */
function RegenerateHeadline({ productId }: { productId: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const run = async () => {
    setState('busy');
    try { await apiService.post(`/products/${encodeURIComponent(productId)}/score-explanation/regenerate`, {}); setState('done'); }
    catch { setState('error'); }
  };
  return (
    <div style={{ marginTop: 8, fontSize: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
      <button type="button" className="btn btn-secondary" onClick={run} disabled={state === 'busy'} style={{ padding: '4px 10px', fontSize: 12 }}>
        {state === 'busy' ? 'Borrando…' : 'Regenerar frase de IA'}
      </button>
      {state === 'done' && <span>Listo: la frase se vuelve a redactar la próxima vez que alguien abra el desglose.</span>}
      {state === 'error' && <span style={{ color: 'var(--vk-red)' }}>No se pudo borrar la frase. Probá de nuevo.</span>}
    </div>
  );
}

/** Puntaje aproximado: por qué, y si la app le está pidiendo la foto de la tabla al próximo usuario. */
function Approximate({ reasons, photoNeeded }: { reasons?: string[] | null; photoNeeded?: 'nutrition' | null }) {
  const list = Array.isArray(reasons) ? reasons.filter((r) => typeof r === 'string' && r.trim()) : [];
  return (
    <div style={{ marginTop: 8, fontSize: 13, background: 'var(--vk-amber-bg)', border: '1px solid #F9A825', borderRadius: 12, padding: '6px 8px' }}>
      <span style={{ display: 'inline-block', background: '#F9A825', color: '#3E2723', borderRadius: 12, padding: '1px 8px', fontWeight: 600, fontSize: 12 }}>
        ≈ Aproximado
      </span>
      {list.length > 0 && (
        <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
          {list.map((r, i) => <li key={i}>{human(r)}</li>)}
        </ul>
      )}
      {photoNeeded === 'nutrition' && (
        <div style={{ marginTop: 4 }}>Falta la foto de la tabla nutricional (la app se la pide al próximo usuario)</div>
      )}
    </div>
  );
}

const LEVEL_TEXT: Record<NonNullable<ScoreV4Result['novaLevel']>, string> = { nada: 'sin procesar', procesado: 'procesado', leve: 'ultraprocesado leve', ultra: 'ultraprocesado', intenso: 'ultraprocesado intenso' };

export function ScoreV4Panel({ result, productId }: { result: ScoreV4Result | null | undefined; productId?: string }) {
  if (result === undefined) return null; // backend viejo: no manda el campo
  const box: React.CSSProperties = { border: '1px dashed var(--vk-dim)', borderRadius: 12, padding: 12, marginTop: 16, background: 'rgba(0,0,0,0.02)' };
  const title = (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
      <h4 style={{ margin: 0 }}>Puntaje <span style={{ fontWeight: 400, fontSize: 12 }}>(el que ve la app)</span></h4>
      {result?.version && <span style={{ fontSize: 11, opacity: 0.7 }}>v{result.version.replace(/-sombra$/, '')}</span>}
    </div>
  );
  if (result === null) return <div style={box}>{title}<p style={{ margin: '8px 0 0' }}>No se pudo calcular.</p></div>;
  if (result.score == null) {
    return <div style={box}>{title}<p style={{ margin: '8px 0 0' }}>Sin puntaje: {result.reason}{result.family ? ` (familia: ${result.family})` : ''}.</p></div>;
  }
  const l = light(result.score);
  const conf = result.confidence ? CONFIDENCE[result.confidence] : null;
  const approximate = result.approximate === true || result.explanation?.approximate === true;
  return (
    <div style={box}>
      {title}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8 }}>
        <div style={{ background: l.color, color: '#fff', borderRadius: '50%', width: 52, height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18, flexShrink: 0 }}
          aria-label={`Puntaje ${result.score}`}>
          {result.score}
        </div>
        <div style={{ fontSize: 13, lineHeight: 1.5 }}>
          <div><strong style={{ color: l.color }}>{l.label}</strong> · familia <strong>{result.family}</strong>{result.ceilingEscaped ? ' · salió del techo de su familia (producto limpio)' : ''}</div>
          {result.pillars && (
            <div>Nutrición <strong>{result.pillars.nutrition}</strong>/100 · Procesamiento <strong>{result.pillars.processing}</strong>/100 · Aditivos <strong>{result.pillars.additives}</strong>/100
              {result.novaLevel && result.novaLevel !== 'nada' ? ` · ${LEVEL_TEXT[result.novaLevel]}${result.novaIntensity ? ` (${result.novaIntensity}/100)` : ''}` : result.novaMarkers ? ` · ${result.novaMarkers} marcador(es) de ultraprocesado` : ''}</div>
          )}
          {result.cap && <div>Tope aplicado: {result.cap}</div>}
          {conf && <div style={{ color: conf.color }}>{conf.text}</div>}
        </div>
      </div>
      {approximate && <Approximate reasons={result.approxReasons} photoNeeded={result.photoNeeded} />}
      {result.explanation && <Breakdown e={result.explanation} score={result.score} />}
      {result.explanation && productId && <RegenerateHeadline productId={productId} />}
      {!result.explanation && !!result.dataIssues?.length && <div style={{ fontSize: 12, marginTop: 6 }}>Datos a revisar: {result.dataIssues.map(human).join(' · ')}</div>}
      {!result.explanation && !!result.estimates?.length && <div style={{ fontSize: 12, marginTop: 4, opacity: 0.8 }}>Estimado: {result.estimates.map(human).join(' · ')}</div>}
    </div>
  );
}
