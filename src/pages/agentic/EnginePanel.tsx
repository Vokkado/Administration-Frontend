/**
 * Quién trabaja la cola y cuánto se gastó (2026-11-30; OpenAI desde el 02/12).
 *   api: el trabajador del backend llama a la API de Anthropic con los créditos del plan y se frena solo al llegar al tope.
 *   openai: el mismo trabajador y las mismas fichas, con la clave de OpenAI del backend.
 *   claude-code: Claude trabaja desde Claude Code con la cuenta; no tiene costo por producto.
 */
import { useState } from 'react';
import { Bone, Card, Chip, count, LineBones, Loaded, number, type Metric } from '../../components/panel';
import { useRoles } from '../../hooks/useRoles';
import { AgenticService, type AgenticSummary, type Engine } from '../../services/agentic.service';
import { useAction, usd } from './parts';

const ENGINES: { key: Engine; label: string; hint: string; best?: boolean }[] = [
  { key: 'api', label: 'Claude, por la API', best: true, hint: 'Trabaja solo, desde el servidor. Usa los US$ 200 por mes de créditos del plan; los que no se usan, se pierden.' },
  { key: 'claude-code', label: 'Claude Code, con la cuenta', hint: 'Toma la cola cuando se lo pedís. Gasta el uso semanal del plan, el mismo con el que programamos.' },
  { key: 'openai', label: 'OpenAI', hint: 'Solo de respaldo. En la prueba del 2 de diciembre dejó bien 7 productos de 20; Claude, 10.' },
];

export function EnginePanel({ summary, onChange }: { summary: Metric<AgenticSummary>; onChange: () => void }) {
  return (
    <div className="vk-grid two top">
      <Card title="Quién trabaja">
        <Loaded metric={summary} skeleton={<>{ENGINES.map((e, i) => <div key={e.key} className="wf-choice"><i className="vk-round vk-block" /><LineBones i={i} /></div>)}<div className="wf-worker"><LineBones i={5} /><span className="vk-button vk-block" /></div></>}>
          {(data) => <Worker data={data} onChange={onChange} />}
        </Loaded>
      </Card>
      <Card className="wf-card-money" title="Gasto de este mes" note="Lo que se pagó por las API de Claude y de OpenAI">
        <Loaded metric={summary} skeleton={(
          <>
            <p className="vk-big"><Bone width="190px" /></p>
            <div className="vk-track"><i className="vk-block" style={{ width: '55%' }} /></div>
            <p><Bone width="80%" /></p>
            <p className="vk-sub vk-after"><Bone width="92%" /></p>
            <div className="wf-field"><label>Tope por mes, en dólares</label><span className="vk-select vk-block" /><span className="vk-button vk-block" /></div>
          </>
        )}>
          {(data) => <Spending data={data} onChange={onChange} />}
        </Loaded>
      </Card>
    </div>
  );
}

function Worker({ data: { budget, worker, counts }, onChange }: { data: AgenticSummary; onChange: () => void }) {
  const { isAdmin } = useRoles();
  const { busy, error, run } = useAction();
  const save = (action: () => Promise<unknown>) => run(async () => { await action(); onChange(); });
  const byApi = budget.engine !== 'claude-code';
  return (
    <>
      <div role="radiogroup" aria-label="Quién trabaja">
        {ENGINES.map(({ key, label, hint, best }) => (
          <label key={key} className="wf-choice">
            <input type="radio" name="motor" checked={budget.engine === key} disabled={!isAdmin || busy} onChange={() => save(() => AgenticService.settings({ engine: key }))} />
            <span className="vk-grow"><b>{label}</b>{best && <Chip>Recomendado</Chip>}<span className="vk-sub">{hint}</span></span>
          </label>
        ))}
      </div>
      {budget.engine === 'openai' && (
        <div className="wf-field">
          <label htmlFor="wf-model">Modelo</label>
          <select id="wf-model" className="vk-select" disabled={!isAdmin || busy} value={budget.openaiModel ?? ''} onChange={(e) => save(() => AgenticService.settings({ openaiModel: e.target.value }))}>
            {(budget.openaiModels?.length ? budget.openaiModels : [budget.openaiModel ?? '']).map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
      )}
      {byApi && (
        <div className="wf-worker">
          <p className="vk-grow">
            <b><i className={`wf-dot${worker.running ? ' on' : ''}`} aria-hidden />{worker.running ? 'Trabajando' : 'Quieto'}</b>
            <span className="vk-sub">{worker.running ? 'Si lo parás, termina el producto en el que está.' : worker.lastStop ?? (counts.queued ? `${number(counts.queued)} en la cola` : 'La cola está vacía')}</span>
          </p>
          {isAdmin && worker.configured && (worker.running
            ? <button type="button" className="vk-button" disabled={busy} onClick={() => save(AgenticService.stopWorker)}>Parar</button>
            : <button type="button" className="vk-button main" disabled={busy || !counts.queued} onClick={() => save(AgenticService.startWorker)}>Trabajar la cola</button>)}
        </div>
      )}
      {byApi && !worker.configured && <p className="vk-wrong">Falta la clave de la API en el servidor.</p>}
      {byApi && worker.lastError && <p className="vk-wrong">Último error: {worker.lastError}</p>}
      {error && <p className="vk-wrong" role="alert">{error}</p>}
    </>
  );
}

function Spending({ data: { budget: b }, onChange }: { data: AgenticSummary; onChange: () => void }) {
  const { isAdmin } = useRoles();
  const { busy, error, setError, run } = useAction();
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? String(b.monthlyBudgetUsd);
  const wanted = Number(shown.replace(',', '.'));
  const part = b.monthlyBudgetUsd > 0 ? Math.min(100, (b.spentUsd / b.monthlyBudgetUsd) * 100) : 100;
  const left = Math.max(0, b.monthlyBudgetUsd - b.spentUsd);
  const save = () => {
    if (!shown.trim() || !Number.isFinite(wanted) || wanted < 0 || wanted > 200) { setError('El tope va de 0 a 200 dólares.'); return; }
    run(async () => { await AgenticService.settings({ monthlyBudgetUsd: wanted }); onChange(); });
  };
  return (
    <>
      <p className="vk-big">{usd(b.spentUsd)} <span>de {usd(b.monthlyBudgetUsd, 0)}</span></p>
      <div className="vk-track" role="meter" aria-label="Gasto del mes" aria-valuemin={0} aria-valuemax={b.monthlyBudgetUsd} aria-valuenow={Number(b.spentUsd.toFixed(2))}>
        {b.spentUsd > 0 && <i className={part >= 90 ? 'wf-over' : undefined} style={{ width: `${part}%` }} />}
      </div>
      {b.apiRunsDone > 0 && (
        <p>
          {count(b.apiRunsDone, 'producto', 'productos')}, a {usd(b.avgPerProductUsd, 3)} cada uno.
          {!!b.avgPerProductUsd && ` Con lo que queda alcanza para unos ${number(Math.floor(left / b.avgPerProductUsd))} más.`}
        </p>
      )}
      <p className="vk-sub vk-after">Es una cuenta nuestra: lo oficial está en las páginas de Anthropic y de OpenAI. Los créditos de Anthropic se renuevan el día 19.</p>
      {isAdmin && (
        <form className="wf-field" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <label htmlFor="wf-top">Tope por mes, en dólares</label>
          <input id="wf-top" className="vk-input" inputMode="decimal" value={shown} onChange={(e) => { setText(e.target.value); setError(''); }} />
          <button type="submit" className="vk-button" disabled={busy || wanted === b.monthlyBudgetUsd}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </form>
      )}
      {error && <p className="vk-wrong" role="alert">{error}</p>}
    </>
  );
}
