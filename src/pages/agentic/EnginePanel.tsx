/**
 * Quién trabaja la cola y cuánto se gastó (2026-11-30; OpenAI desde el 02/12).
 *   API (créditos): el trabajador del backend llama a la API de Anthropic con los US$ 200/mes del plan Ultra. Cada
 *     paso mide sus tokens y su costo; se frena solo al llegar al tope del mes.
 *   OpenAI (ChatGPT): el mismo trabajador, los mismos agentes y fichas, pero responde la API de OpenAI con el modelo
 *     elegido (se paga con la clave de OpenAI del backend, aparte de los créditos de Anthropic).
 *   Claude Code (cuenta): Claude trabaja desde Claude Code con la cuenta Ultra; no tiene costo por producto.
 */
import { useEffect, useState } from 'react';
import { AgenticService, ENGINE_LABEL, type AgenticSummary, type Engine } from '../../services/agentic.service';
import { useRoles } from '../../hooks/useRoles';

export const usd = (n: number | null | undefined, digits = 2) =>
  n == null ? '—' : `US$ ${n.toLocaleString('es-UY', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export function EnginePanel({ summary, onChange }: { summary: AgenticSummary | null; onChange: () => void }) {
  const { isAdmin } = useRoles();
  const b = summary?.budget;
  const w = summary?.worker;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [budgetInput, setBudgetInput] = useState('');
  useEffect(() => { if (b && budgetInput === '') setBudgetInput(String(b.monthlyBudgetUsd)); }, [b, budgetInput]);

  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); if (ok) setMsg(ok); onChange(); } catch (e: any) { setMsg(e?.response?.data?.message || 'No se pudo guardar.'); } finally { setBusy(false); }
  };
  const setEngine = (engine: Engine) => act(() => AgenticService.settings({ engine }),
    engine === 'claude-code' ? 'Motor: Claude Code. El trabajador por la API se frena al terminar el producto en curso.' : `Motor: ${ENGINE_LABEL[engine]}. Si hay cola, empieza a trabajar ahora.`);
  const setModel = (openaiModel: string) => act(() => AgenticService.settings({ openaiModel }), `Modelo de OpenAI: ${openaiModel}.`);
  const byApi = b?.engine === 'api' || b?.engine === 'openai';
  const saveBudget = () => {
    const n = Number(budgetInput.replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 200) { setMsg('El tope va de 0 a 200 dólares.'); return; }
    act(() => AgenticService.settings({ monthlyBudgetUsd: n }), 'Tope guardado.');
  };

  if (!b || !w) return null;
  const pct = b.monthlyBudgetUsd > 0 ? Math.min(100, (b.spentUsd / b.monthlyBudgetUsd) * 100) : 100;
  const level = pct >= 90 ? 'bad' : pct >= 70 ? 'warn' : 'ok';
  const left = Math.max(0, b.monthlyBudgetUsd - b.spentUsd);
  const canDo = b.avgPerProductUsd ? Math.floor(left / b.avgPerProductUsd) : null;

  return (
    <section className="av-panel" aria-label="Quién trabaja y gasto">
      <div className="av-engine">
        <div>
          <h2>Quién trabaja</h2>
          <div className="av-seg" role="radiogroup" aria-label="Motor de los agentes">
            {([['api', 'Claude · API de Anthropic · recomendado', 'Solo, desde el backend. Usa los US$ 200/mes de créditos del plan (si no se usan, se pierden).'],
              ['openai', 'OpenAI · ChatGPT (peores resultados)', 'Medido el 02/12 con los mismos 20 productos: 7 bien contra 10 de Claude, más errores en ingredientes y se confía de más. Es 15 % más barato. Solo de respaldo.'],
              ['claude-code', 'Claude Code (cuenta)', 'Claude desde Claude Code. Gasta el uso semanal del plan (el mismo con el que programamos).']] as const).map(([k, label, hint]) => (
              <button key={k} type="button" role="radio" aria-checked={b.engine === k} disabled={!isAdmin || busy}
                className={`av-seg-btn${b.engine === k ? ' av-seg-on' : ''}`} onClick={() => b.engine !== k && setEngine(k)}>
                <b>{label}</b><span>{hint}</span>
              </button>
            ))}
          </div>
          {b.engine === 'openai' && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
              <label className="av-small" htmlFor="av-openai-model">Modelo de OpenAI</label>
              <select id="av-openai-model" className="av-input" style={{ minWidth: 0, width: 'auto' }} disabled={!isAdmin || busy}
                value={b.openaiModel ?? 'gpt-4.1'} onChange={(e) => setModel(e.target.value)}>
                {(b.openaiModels?.length ? b.openaiModels : ['gpt-4.1']).map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <span className="av-small av-muted">El paso más simple usa gpt-4.1-mini.</span>
            </div>
          )}
          <p className="av-small" style={{ margin: '10px 0 0' }}>
            {byApi ? (
              w.running
                ? <><span className="av-dot av-dot-live" style={{ display: 'inline-block', marginRight: 6 }} aria-hidden="true" />Trabajando por la API {b.engine === 'openai' ? 'de OpenAI ' : ''}{w.mode === 'lambda' ? 'en AWS' : 'en esta compu'}</>
                : <span className="av-muted">Quieto{w.lastStop ? `: ${w.lastStop}` : ''}</span>
            ) : <span className="av-muted">La cola la toma Claude desde Claude Code cuando se lo pedís.</span>}
            {w.lastError && <span className="av-bad"> · Último error: {w.lastError}</span>}
          </p>
          {byApi && !w.configured && <p className="av-small av-bad" style={{ margin: '6px 0 0' }}>Falta la clave de la API en el backend.</p>}
          {isAdmin && byApi && w.configured && (
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              {w.running
                ? <button type="button" className="btn btn-outline" disabled={busy} onClick={() => act(() => AgenticService.stopWorker(), 'Se frena al terminar el producto en curso.')}>Parar</button>
                : <button type="button" className="btn btn-primary" disabled={busy || (summary?.counts.queued ?? 0) === 0} onClick={() => act(() => AgenticService.startWorker())}>Trabajar la cola ahora</button>}
            </div>
          )}
        </div>

        <div>
          <h2>Gasto de la API este mes</h2>
          <div className="av-spend"><b>{usd(b.spentUsd)}</b> <span className="av-muted">de {usd(b.monthlyBudgetUsd, 0)} de tope</span></div>
          <div className={`av-meter av-meter-${level}`} role="meter" aria-valuemin={0} aria-valuemax={b.monthlyBudgetUsd} aria-valuenow={Number(b.spentUsd.toFixed(2))} aria-label="Gasto del mes">
            <span style={{ width: `${pct}%` }} />
          </div>
          <p className="av-small av-muted" style={{ margin: '8px 0 0', lineHeight: 1.6 }}>
            {b.apiRunsDone > 0 ? <>{b.apiRunsDone} productos por la API · promedio {usd(b.avgPerProductUsd, 3)} por producto{canDo != null ? ` · alcanza para ~${canDo} más` : ''}<br /></> : null}
            Medido con los tokens de cada paso (Claude y OpenAI juntos). Las cifras oficiales están en la Console de Anthropic y en platform.openai.com. Los créditos de Anthropic se renuevan el día 19.
          </p>
          {isAdmin && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
              <label className="av-small" htmlFor="av-budget">Tope del mes (US$)</label>
              <input id="av-budget" className="av-input" style={{ minWidth: 0, width: 90 }} inputMode="decimal" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} />
              <button type="button" className="btn btn-outline" disabled={busy} onClick={saveBudget}>Guardar</button>
            </div>
          )}
        </div>
      </div>
      {msg && <p className="av-small" role="status" style={{ margin: '12px 0 0' }}>{msg}</p>}
    </section>
  );
}
