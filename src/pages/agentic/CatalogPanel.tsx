/**
 * Catálogo (agente Catalogador, 2026-11-30): variantes repetidas (mismo nombre salvo mayúsculas, tildes, espacios o
 * signos), qué haría la regla (queda la validada, después la más usada) y el historial de cambios con "Deshacer".
 * Cada cambio guarda una foto de todo lo que tocó: deshacer lo deja exactamente como estaba.
 */
import { useState } from 'react';
import { IoArrowUndoOutline, IoGitMergeOutline } from 'react-icons/io5';
import { Card, Chip, Confirm, count, Empty, Loaded, number, Paged, RowBones, type Metric } from '../../components/panel';
import { useRoles } from '../../hooks/useRoles';
import { AgenticService, type CatalogChange, type DupPlan } from '../../services/agentic.service';
import { whenText } from './parts';

const uses = (n: number) => count(n, 'uso', 'usos');

export function RepeatedIngredients({ plans, onDone }: { plans: Metric<DupPlan[]>; onDone: () => void }) {
  const { isAdmin } = useRoles();
  const [merging, setMerging] = useState(false);
  const ready = (plans.data ?? []).filter((p) => !p.skip).length;
  return (
    <>
      <Card title="Ingredientes repetidos" note="El mismo nombre, salvo mayúsculas, tildes o signos"
        side={isAdmin && ready > 0 && <button type="button" className="vk-button main" onClick={() => setMerging(true)}>Unificar {number(ready)}</button>}>
        <Loaded metric={plans} skeleton={<RowBones rows={5} pager />}>
          {(list) => (list.length === 0 ? <Empty title="No hay repetidos" /> : (
            <Paged items={list} size={5}>
              {(page) => (
                <ul className="vk-rows">
                  {page.map((p) => (
                    <li key={p.key}>
                      <span className="vk-grow">
                        <b>{p.keep.name}</b>
                        <span className="vk-sub">Queda este ({p.keep.validated ? 'validado' : 'sin validar'}, {uses(p.keep.uses)}) y se le suma: {p.merge.map((m) => `${m.name} (${uses(m.uses)})`).join(', ')}</span>
                        {p.skip && <span className="vk-sub wf-warn">{p.skip}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Paged>
          ))}
        </Loaded>
      </Card>
      {merging && (
        <Confirm icon={IoGitMergeOutline} title={`¿Unificar ${count(ready, 'ingrediente repetido', 'ingredientes repetidos')}?`} action="Unificar" onClose={() => setMerging(false)}
          onConfirm={async () => { await AgenticService.mergeDuplicates(); setMerging(false); onDone(); }}>
          Cambia en todos los productos que los usan. Después se puede deshacer uno por uno.
        </Confirm>
      )}
    </>
  );
}

export function CatalogChanges({ changes, onDone }: { changes: Metric<CatalogChange[]>; onDone: () => void }) {
  const { isAdmin } = useRoles();
  const [undoing, setUndoing] = useState<CatalogChange | null>(null);
  return (
    <>
      <Card className="vk-below" title="Cambios en el catálogo" note="Lo que unificaron los agentes. Todo se puede deshacer.">
        <Loaded metric={changes} skeleton={<RowBones rows={5} end="button" pager />}>
          {(list) => (list.length === 0 ? <Empty title="Todavía no tocaron el catálogo" /> : (
            <Paged items={list} size={5}>
              {(page) => (
                <ul className="vk-rows wf-changes">
                  {page.map((c) => (
                    <li key={c.id}>
                      <span className="vk-grow"><b title={c.title}>{c.title}</b><span className="vk-sub">{whenText(c.appliedAt)} · {count(c.result?.productos ?? 0, 'producto', 'productos')}</span></span>
                      {c.revertedAt ? <Chip title={whenText(c.revertedAt)}>Deshecho</Chip> : isAdmin && <button type="button" className="vk-button" onClick={() => setUndoing(c)}>Deshacer</button>}
                    </li>
                  ))}
                </ul>
              )}
            </Paged>
          ))}
        </Loaded>
      </Card>
      {undoing && (
        <Confirm icon={IoArrowUndoOutline} title="¿Deshacer este cambio?" action="Deshacer" onClose={() => setUndoing(null)}
          onConfirm={async () => { await AgenticService.revertChange(undoing.id); setUndoing(null); onDone(); }}>
          {undoing.title}. Los productos vuelven a como estaban.
        </Confirm>
      )}
    </>
  );
}
