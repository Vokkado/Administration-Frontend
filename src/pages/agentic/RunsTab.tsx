/**
 * Listos (y el resto de los estados): lo que dejaron los agentes, con su nivel de confianza y las dudas para la
 * persona. "Ver qué hizo cada agente" muestra cada paso y la propuesta; se valida en el asistente.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AgenticService, type RunDetail, type RunListItem, type RunStatus } from '../../services/agentic.service';
import { ValidationService } from '../../services/validation.service';
import { useRoles } from '../../hooks/useRoles';
import { useVisiblePolling } from './LiveTab';
import { LuBadgeCheck } from 'react-icons/lu';
import { usd } from './EnginePanel';

const FILTERS: { status: RunStatus; label: string }[] = [
  { status: 'done', label: 'Listos' },
  { status: 'queued', label: 'En cola' },
  { status: 'running', label: 'Trabajando' },
  { status: 'error', label: 'Con error' },
];
const STEP_NAME: Record<string, string> = { fuentes: 'Fuentes', lector: 'Lector', cruce: 'Cruce', vinculador: 'Vinculador', revisor: 'Revisor' };
const when = (d: string | null) => (d ? new Date(d).toLocaleString('es-UY', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');

function RunDetailView({ id }: { id: string }) {
  const [d, setD] = useState<RunDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { AgenticService.run(id).then(setD).catch(() => setErr('No se pudo cargar el detalle.')); }, [id]);
  if (err) return <p className="av-bad">{err}</p>;
  if (!d) return <p className="av-muted">Cargando…</p>;
  const ings: any[] = d.proposal?.ingredients ?? [];
  return (
    <div style={{ marginTop: 12 }}>
      <ol style={{ margin: '0 0 12px', paddingLeft: 20, lineHeight: 1.7, fontSize: 14 }}>
        {d.steps.map((s) => (
          <li key={s.step}><b>{STEP_NAME[s.step] ?? s.step}</b> <span className="av-muted">({s.model ?? '—'})</span>: {s.status === 'skipped' ? 'no hizo falta' : s.summary ?? s.status}{s.error ? <span className="av-bad"> · {s.error}</span> : null}
            {s.tokens && <span className="av-muted av-small"> · {usd(s.usd, 3)} · {s.tokens.calls} {s.tokens.calls === 1 ? 'llamada' : 'llamadas'}, {Math.round((s.tokens.input + s.tokens.cacheRead + s.tokens.cacheWrite) / 1000)}k tokens de entrada ({Math.round(s.tokens.cacheRead / 1000)}k de caché), {Math.round(s.tokens.output / 1000)}k de salida{s.ms ? ` · ${Math.round(s.ms / 1000)} s` : ''}</span>}</li>
        ))}
      </ol>
      {ings.length > 0 && (
        <div className="av-scroll">
          <table className="av-table">
            <thead><tr><th>#</th><th>Etiqueta</th><th>Propuesta</th><th>Quién</th><th>Confianza</th></tr></thead>
            <tbody>
              {ings.map((x, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{x.labelText}</td>
                  <td>{x.variantName ?? (x.newVariant ? <span className="av-warn">crear: {x.newVariant}</span> : '—')}</td>
                  <td>{x.by}</td>
                  <td>{x.confidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {d.proposal?.allergens && (
        <p className="av-small" style={{ marginTop: 10 }}>
          <b>Alérgenos:</b> {d.proposal.allergens.length ? d.proposal.allergens.map((a: any) => `${a.name} (${a.presence === 'MAY_CONTAIN' ? 'puede contener' : 'contiene'})`).join(', ') : 'sin declaración en el envase'}
          {' · '}<b>Tabla:</b> {(d.proposal.nutrition ?? []).length} filas · <b>Porción:</b> {d.proposal.portion?.amount ?? '—'} {d.proposal.portion?.unit ?? ''}
        </p>
      )}
    </div>
  );
}

export function RunsTab({ onChange }: { onChange: () => void }) {
  const { isAdmin } = useRoles();
  const [status, setStatus] = useState<RunStatus>('done');
  const [hideValidated, setHideValidated] = useState(true);
  const [runs, setRuns] = useState<RunListItem[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setRuns(await AgenticService.runs(status)); } catch { /* sigue con lo último */ } finally { setLoading(false); }
  }, [status]);
  // En cola / trabajando cambian solos: se actualiza cada 15 s mientras se ve.
  useVisiblePolling(load, 15000);

  const list = runs.filter((r) => !(hideValidated && status === 'done' && r.productValidated));
  const cancel = async (id: string) => { await AgenticService.cancel(id); await load(); onChange(); };

  return (
    <section className="av-panel" aria-label="Corridas">
      <div className="av-toolbar">
        <div className="av-tabs" style={{ margin: 0 }}>
          {FILTERS.map((f) => (
            <button key={f.status} type="button" className="av-tab" aria-current={status === f.status ? 'page' : undefined} onClick={() => setStatus(f.status)}>{f.label}</button>
          ))}
        </div>
        {status === 'done' && (
          <label className="av-small" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input type="checkbox" checked={hideValidated} onChange={(e) => setHideValidated(e.target.checked)} /> Ocultar los que ya se validaron
          </label>
        )}
      </div>
      {loading && list.length === 0 && <div className="av-empty">Cargando…</div>}
      {!loading && list.length === 0 && <div className="av-empty">Nada por acá.</div>}
      {list.map((r) => (
        <article key={r.id} className="av-panel" style={{ marginBottom: 10, background: 'var(--color-surface)' }}>
          <div className="av-toolbar" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              {r.image ? <img className="av-thumb" src={r.image} alt="" loading="lazy" /> : <span className="av-thumb" aria-hidden="true" />}
              <div style={{ minWidth: 0 }}>
                <div className="av-row-title">{r.productName}</div>
                <div className="av-small av-muted">
                  {r.status === 'done' ? `Terminó ${when(r.finishedAt)}` : r.status === 'running' ? `Trabajando · ${r.currentStep ?? 'empezando'}` : `Pedido ${when(r.createdAt)}`}
                  {r.worker ? ` · ${r.worker === 'banco' ? 'banco de prueba' : r.engine === 'openai' ? `OpenAI · ${usd(r.costUsd, 3)}` : r.engine === 'api' || r.worker === 'api' ? `API · ${usd(r.costUsd, 3)}` : 'Claude Code (cuenta)'}` : ''}
                  {r.productValidated ? ' · ya validado' : ''}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              {r.noInfo
                ? <span className="av-pill av-pill-bajo" title="No se encontró la etiqueta: quedó marcado faltan fotos">Sin información · faltan fotos</span>
                : r.confidence && <span className={`av-pill av-pill-${r.confidence}`}>Nivel de confianza: {r.confidence}</span>}
              {r.ready && !r.productValidated && <span className="av-pill av-pill-alto" title="Revisor alto, las dos lecturas coinciden y no falta nada: revisalo y validalo"><LuBadgeCheck size={14} aria-hidden="true" /> Listo para validar</span>}
              {r.ready === false && r.readyWhy?.length ? <span className="av-pill av-pill-info" title={`No está listo: ${r.readyWhy.join(', ')}`}>Revisar con calma</span> : null}
              {r.isReference && <span className="av-pill av-pill-info">Para enriquecer</span>}
              {r.suggestReject && (r.productRejected
                ? <span className="av-pill av-pill-info">Rechazado</span>
                : <span className="av-pill av-pill-bajo" title={r.suggestReject}>Sugiere rechazar</span>)}
              {isAdmin && r.suggestReject && !r.productRejected && !r.productValidated && (
                <button type="button" className="btn btn-outline" title="Lo rechaza de verdad (sale de la cola y de la app; se puede volver a la cola desde el asistente)."
                  onClick={async () => { if (window.confirm(`¿Rechazar "${r.productName}"?

Motivo de los agentes: ${r.suggestReject}`)) { await ValidationService.reject(r.productId, `Sugerido por el workflow de validación: ${r.suggestReject}`); onChange(); load(); } }}>
                  Confirmar rechazo
                </button>
              )}
              {r.status === 'done' && <button type="button" className="btn btn-outline" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? 'Ocultar' : 'Ver qué hizo cada agente'}</button>}
              {isAdmin && (r.status === 'queued' || r.status === 'running') && <button type="button" className="btn btn-outline" onClick={() => cancel(r.id)}>Cancelar</button>}
              {isAdmin && (r.status === 'done' || r.status === 'error') && !r.productValidated && (
                <button type="button" className="btn btn-outline" title="Los agentes vuelven a trabajarlo y cargan el producto aunque una persona ya lo haya empezado a editar (queda un respaldo de cómo estaba)."
                  onClick={async () => { if (window.confirm(`¿Forzar con los agentes "${r.productName}"? Pisan lo que haya cargado una persona (queda un respaldo).`)) { await AgenticService.enqueue([r.productId], true); onChange(); load(); } }}>
                  Forzar con los agentes
                </button>
              )}
              <Link to={`/validation/${r.productId}`} className="btn btn-primary" style={{ textDecoration: 'none' }}>Abrir en el asistente ↗</Link>
            </div>
          </div>
          {r.suggestReject && !r.productRejected && (
            <div className="av-doubts"><b className="av-warn">Sugieren rechazarlo:</b> {r.suggestReject}</div>
          )}
          {r.status === 'done' && (r.doubts?.length > 0 || r.errors?.length > 0) && (
            <div className="av-doubts">
              <b className="av-warn">Para mirar al validar</b>
              <ul>
                {r.errors?.map((e, i) => <li key={`e${i}`}><b>{e.campo}:</b> {e.detalle}</li>)}
                {r.doubts?.map((d, i) => <li key={`d${i}`}>{d}</li>)}
              </ul>
            </div>
          )}
          {open === r.id && <RunDetailView id={r.id} />}
        </article>
      ))}
    </section>
  );
}
