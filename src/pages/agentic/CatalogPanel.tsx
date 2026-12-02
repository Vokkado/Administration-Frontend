/**
 * Catálogo (agente Catalogador, 2026-11-30): variantes duplicadas (mismo nombre salvo mayúsculas, tildes, espacios o
 * signos), qué haría la regla (queda la validada, después la más usada) y el historial de cambios con "Deshacer".
 * Cada cambio guarda una foto de todo lo que tocó: deshacer lo deja exactamente como estaba.
 */
import { useCallback, useState } from 'react';
import { AgenticService, type CatalogChange, type DupPlan } from '../../services/agentic.service';
import { useRoles } from '../../hooks/useRoles';
import { useVisiblePolling } from './LiveTab';

const when = (d: string) => new Date(d).toLocaleString('es-UY', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function CatalogPanel() {
  const { isAdmin } = useRoles();
  const [plans, setPlans] = useState<DupPlan[] | null>(null);
  const [changes, setChanges] = useState<CatalogChange[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([AgenticService.duplicates(), AgenticService.catalogChanges()]);
      setPlans(p); setChanges(c);
    } catch { setMsg('No se pudo leer el catálogo.'); }
  }, []);
  useVisiblePolling(load, 30000);
  const auto = (plans ?? []).filter((p) => !p.skip);

  const merge = async () => {
    if (!window.confirm(`¿Unificar ${auto.length} grupos de duplicados? Queda la validada (o la más usada). Cada cambio se puede deshacer.`)) return;
    setBusy(true); setMsg(null);
    try { const r = await AgenticService.mergeDuplicates(); setMsg(`Se unificaron ${r.unificados} grupos.`); await load(); }
    catch (e: any) { setMsg(e?.response?.data?.message || 'No se pudo unificar.'); } finally { setBusy(false); }
  };
  const revert = async (c: CatalogChange) => {
    if (!window.confirm(`¿Deshacer "${c.title}"? Vuelve todo a como estaba.`)) return;
    setBusy(true); setMsg(null);
    try { const r = await AgenticService.revertChange(c.id); setMsg(`Deshecho: ${r.productos} productos volvieron a como estaban.`); await load(); }
    catch (e: any) { setMsg(e?.response?.data?.message || 'No se pudo deshacer.'); } finally { setBusy(false); }
  };

  return (
    <section className="av-panel" aria-label="Catálogo">
      <div className="av-toolbar">
        <h2 style={{ margin: 0 }}>Catálogo · duplicados {plans ? `· ${plans.length}` : ''}</h2>
        {isAdmin && auto.length > 0 && <button type="button" className="btn btn-primary" disabled={busy} onClick={merge}>Unificar {auto.length} duplicados</button>}
      </div>
      <p className="av-small av-muted" style={{ marginTop: 0 }}>Mismo nombre salvo mayúsculas, tildes, espacios o signos. Queda la validada; si no hay, la más usada. Dos validadas con atributos distintos las decide una persona.</p>
      {msg && <p className="av-small" role="status">{msg}</p>}
      {plans === null ? <p className="av-muted">Cargando…</p> : plans.length === 0 ? <p className="av-muted">No hay duplicados.</p> : (
        <ul style={{ margin: '0 0 12px', paddingLeft: 18, fontSize: 13.5, lineHeight: 1.6 }}>
          {plans.slice(0, 12).map((p) => (
            <li key={p.key}>
              Queda <b>{p.keep.name}</b> <span className="av-muted">({p.keep.validated ? 'validada' : 'sin validar'}, {p.keep.uses} usos)</span>
              {' ← '}{p.merge.map((m) => `${m.name} (${m.uses} usos)`).join(', ')}
              {p.skip && <span className="av-warn"> · {p.skip}</span>}
            </li>
          ))}
        </ul>
      )}
      <h2 style={{ fontSize: 15 }}>Cambios del agente en el catálogo</h2>
      {changes.length === 0 ? <p className="av-muted av-small">Todavía no tocó el catálogo.</p> : (
        <ul className="av-log" style={{ fontFamily: 'inherit' }}>
          {changes.map((c) => (
            <li key={c.id} style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
              <time>{when(c.appliedAt)}</time>
              <span style={{ flex: 1, minWidth: 200, textDecoration: c.revertedAt ? 'line-through' : undefined }}>{c.title} <span className="av-muted">· {c.result?.productos ?? 0} productos</span></span>
              {c.revertedAt ? <span className="av-muted av-small">deshecho {when(c.revertedAt)}</span>
                : isAdmin && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => revert(c)}>Deshacer</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
