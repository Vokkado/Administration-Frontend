import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IoCloseCircleOutline, IoRefreshOutline } from 'react-icons/io5';
import { Bone, Confirm, count, Drawer, Empty, LineBones, Loaded, number, ProductPhoto, useMetric } from '../../components/panel';
import { useRoles } from '../../hooks/useRoles';
import { AgenticService, type RunDetail, type RunListItem, type RunStep } from '../../services/agentic.service';
import { ValidationService } from '../../services/validation.service';
import { levelText, plain, secs, stepName, useAction, usd, whenText } from './parts';

interface ProposedIngredient { labelText: string; variantName?: string | null; newVariant?: string | null; by?: string; confidence?: string }
interface ProposedAllergen { name: string; presence: string }

const FIELDS: Record<string, string> = { octogonos: 'Octógonos', alergenos: 'Alérgenos', porcion: 'Porción', nutricion: 'Tabla' };
const fieldName = (field: string) => FIELDS[field] ?? field.charAt(0).toUpperCase() + field.slice(1);

function whoWorked({ worker, engine, costUsd }: RunListItem) {
  if (!worker) return null;
  if (worker === 'banco') return 'Banco de prueba';
  if (engine === 'openai') return `OpenAI, ${usd(costUsd, 3)}`;
  return engine === 'api' || worker === 'api' ? `Claude por la API, ${usd(costUsd, 3)}` : 'Claude Code, con la cuenta';
}

/** Un producto que pasó por los agentes: qué revisar, qué hicieron y qué proponen. */
export function RunDrawer({ run: r, onClose, onChange }: { run: RunListItem; onClose: () => void; onChange: () => void }) {
  const { isAdmin } = useRoles();
  const [asking, setAsking] = useState<'reject' | 'force' | null>(null);
  const { busy, error, run } = useAction();
  const waiting = r.status === 'queued' || r.status === 'running';
  const detail = useMetric(`${r.id}|${r.status}`, () => AgenticService.run(r.id), 'No se pudo cargar qué hicieron. Probá de nuevo en unos segundos.');
  const who = whoWorked(r);
  const look = [...(r.errors ?? []).map((e) => ({ field: fieldName(e.campo), text: e.detalle })), ...(r.doubts ?? []).map((text) => ({ field: '', text }))];

  return (
    <Drawer label={r.productName} onClose={onClose}>
      <div className="vk-drawer-head">
        <ProductPhoto src={r.image} big />
        <div><h2>{r.productName}</h2><p className="vk-sub">{r.barcode ?? 'Sin código de barras'}</p></div>
      </div>
      <div className="vk-facts">
        {r.confidence && !r.noInfo && <span>{levelText(r.confidence)}</span>}
        {r.noInfo && <span className="warn">No encontraron la etiqueta: faltan fotos</span>}
        {r.productValidated ? <span>Ya validado</span> : r.productRejected ? <span>Rechazado</span> : r.ready && <span>Listo para validar</span>}
        {r.isReference && <span>Para enriquecer</span>}
        <span>{r.finishedAt ? `Terminó: ${whenText(r.finishedAt)}` : `Pedido: ${whenText(r.createdAt)}`}</span>
        {who && <span>{who}</span>}
      </div>

      {r.suggestReject && !r.productRejected && !r.productValidated && <p className="vk-wrong"><b>Sugieren rechazarlo.</b> {r.suggestReject}</p>}
      {r.ready === false && !!r.readyWhy?.length && !r.productValidated && <p className="vk-notice">Para revisar con calma: {r.readyWhy.join(', ')}.</p>}

      <div className="vk-actions">
        <Link className="vk-button main" to={`/validation/${r.productId}`}>Abrir en el asistente</Link>
        {isAdmin && waiting && <button type="button" className="vk-button" disabled={busy} onClick={() => run(async () => { await AgenticService.cancel(r.id); onChange(); })}>Sacar de la cola</button>}
        {isAdmin && !waiting && !r.productValidated && <button type="button" className="vk-button" onClick={() => setAsking('force')}>Volver a pasarlo</button>}
        {isAdmin && r.suggestReject && !r.productRejected && !r.productValidated && <button type="button" className="vk-button bad" onClick={() => setAsking('reject')}>Rechazar</button>}
      </div>
      {error && <p className="vk-wrong" role="alert">{error}</p>}

      {look.length > 0 && (
        <>
          <h3>Para mirar al validar</h3>
          <ul className="wf-notes">{look.map((n, i) => <li key={i}>{n.field && <b>{n.field}: </b>}{n.text}</li>)}</ul>
        </>
      )}
      <Loaded metric={detail} skeleton={<><h3>Qué hizo cada agente</h3><StepBones /></>}>{(d) => <Work detail={d} />}</Loaded>

      {asking === 'reject' && (
        <Confirm icon={IoCloseCircleOutline} title="¿Rechazar este producto?" action="Rechazar" onClose={() => setAsking(null)}
          onConfirm={async () => { await ValidationService.reject(r.productId, `Sugerido por el workflow de validación: ${r.suggestReject}`); onChange(); }}>
          Sale de la cola y de la app. Se puede volver a la cola desde el asistente.
        </Confirm>
      )}
      {asking === 'force' && (
        <Confirm icon={IoRefreshOutline} title="¿Volver a pasarlo por los agentes?" action="Volver a pasarlo" onClose={() => setAsking(null)}
          onConfirm={async () => { await AgenticService.enqueue([r.productId], true); onChange(); }}>
          Pisan lo que haya cargado una persona. Queda una copia de cómo estaba.
        </Confirm>
      )}
    </Drawer>
  );
}

function stepText(s: RunStep) {
  if (s.status === 'skipped') return 'No hizo falta';
  if (s.status === 'running') return 'Trabajando';
  return plain(s.summary ?? 'Listo');
}
function stepCost({ usd: cost, tokens: t }: RunStep) {
  if (!t) return null;
  const k = (n: number) => `${number(Math.round(n / 1000))} mil`;
  return `${usd(cost, 3)} · ${count(t.calls, 'llamada', 'llamadas')} · leyó ${k(t.input + t.cacheRead + t.cacheWrite)} tokens y escribió ${k(t.output)}`;
}

function Work({ detail: { steps, proposal } }: { detail: RunDetail }) {
  const ingredients: ProposedIngredient[] = proposal?.ingredients ?? [];
  const allergens: ProposedAllergen[] | undefined = proposal?.allergens;
  return (
    <>
      <h3>Qué hizo cada agente</h3>
      {steps.length === 0 ? <Empty title="Todavía no empezaron" /> : (
        <ul className="vk-timeline">
          {steps.map((s) => (
            <li key={s.step} className={s.status === 'error' ? 'bad' : undefined}>
              <span className="vk-sub">{s.ms ? secs(s.ms).replace(/ min .*/, ' min') : ''}</span><i />
              <span><b>{stepName(s.step)}</b><span className="vk-sub">{stepText(s)}</span>{s.error && <span className="vk-sub wf-bad">{s.error}</span>}{s.tokens && <span className="vk-sub">{stepCost(s)}</span>}</span>
            </li>
          ))}
        </ul>
      )}
      {ingredients.length > 0 && (
        <>
          <h3>Ingredientes que proponen · {ingredients.length}</h3>
          <ol className="vk-rows wf-queue">
            {ingredients.map((x, i) => (
              <li key={i}>
                <span className="vk-grow">
                  <b>{x.labelText}</b>
                  <span className="vk-sub">{x.variantName ? `En el catálogo: ${x.variantName}` : x.newVariant ? <span className="wf-warn">Para crear: {x.newVariant}</span> : 'Sin vincular'}{x.confidence && ` · confianza ${plain(`confianza ${x.confidence}`).slice(10)}`}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
      {allergens && (
        <>
          <h3>El resto de la etiqueta</h3>
          <div className="vk-facts">
            {allergens.length === 0 && <span>Sin alérgenos declarados</span>}
            {allergens.map((a) => <span key={`${a.name}${a.presence}`}>{a.presence === 'MAY_CONTAIN' ? 'Puede contener' : 'Contiene'}: {a.name}</span>)}
            <span>Tabla: {count((proposal.nutrition ?? []).length, 'fila', 'filas')}</span>
            {proposal.portion?.amount && <span>Porción: {proposal.portion.amount} {proposal.portion.unit}</span>}
          </div>
        </>
      )}
    </>
  );
}

function StepBones() {
  return <ul className="vk-timeline">{[0, 1, 2, 3, 4, 5].map((i) => <li key={i}><span className="vk-sub"><Bone width="30px" /></span><i className="vk-block" /><LineBones i={i} /></li>)}</ul>;
}
