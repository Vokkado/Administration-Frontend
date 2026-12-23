/**
 * Listos (y el resto de los estados): lo que dejaron los agentes. La lista dice cuál mirar primero; al tocar uno se ve
 * lo que hay que revisar, qué hizo cada agente y la propuesta. Se valida en el asistente.
 */
import { useState } from 'react';
import { IoChevronForward } from 'react-icons/io5';
import { Card, Chip, count, Empty, Loaded, Paged, ProductPhoto, RowBones, Segmented, useMetric } from '../../components/panel';
import { AgenticService, type RunListItem, type RunStatus } from '../../services/agentic.service';
import { Level } from './Level';
import { stepName, whenText } from './parts';
import { RunDrawer } from './RunDrawer';

const FILTERS: { value: RunStatus; label: string }[] = [
  { value: 'done', label: 'Listos' }, { value: 'queued', label: 'En la cola' }, { value: 'running', label: 'Trabajando' }, { value: 'error', label: 'Con error' },
];
/** Los que manda el servidor de una vez. */
const MOST = 50;
const EMPTY: Partial<Record<RunStatus, string>> = { queued: 'La cola está vacía', running: 'Ahora no hay ninguno trabajando', error: 'Ninguno terminó con error' };

export function RunsTab({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState<RunStatus>('done');
  const [validated, setValidated] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const runs = useMetric(status, () => AgenticService.runs(status), 'No se pudo cargar la lista. Probá de nuevo en unos segundos.', 15_000);
  const open = runs.data?.find((r) => r.id === openId);
  const changed = () => { setOpenId(null); onChange(); runs.reload().catch(() => undefined); };

  return (
    <Card title="Lo que hicieron los agentes" note={`Los últimos ${MOST} de cada estado`}
      side={<Segmented label="Estado" value={status} options={FILTERS} onChange={setStatus} />}>
      {status === 'done' && (
        <label className="wf-only"><input type="checkbox" checked={validated} onChange={(e) => setValidated(e.target.checked)} />Mostrar también los que ya se validaron</label>
      )}
      <Loaded metric={runs} skeleton={<RowBones rows={10} shape="photo" end="chip" pager />}>
        {(all) => {
          const list = all.filter((r) => validated || status !== 'done' || !r.productValidated);
          if (!list.length) return <Empty title={EMPTY[status] ?? 'No hay ninguno sin validar'}>{status === 'done' && all.length > 0 && `Los últimos ${all.length} ya están validados.`}</Empty>;
          return (
            <Paged key={`${status}${validated}`} items={list} size={10}>
              {(page) => <ul className="vk-rows">{page.map((r) => <RunRow key={r.id} run={r} onOpen={() => setOpenId(r.id)} />)}</ul>}
            </Paged>
          );
        }}
      </Loaded>
      {open && <RunDrawer run={open} onClose={() => setOpenId(null)} onChange={changed} />}
    </Card>
  );
}

function RunRow({ run: r, onOpen }: { run: RunListItem; onOpen: () => void }) {
  const look = (r.doubts?.length ?? 0) + (r.errors?.length ?? 0);
  return (
    <li className="wf-item">
      <ProductPhoto src={r.image} />
      <span className="vk-grow">
        <button type="button" onClick={onOpen}>{r.productName}</button>
        <span className="vk-sub">
          {r.status === 'running' ? `Está en: ${r.currentStep ? stepName(r.currentStep) : 'empezando'}` : r.finishedAt ? `Terminó: ${whenText(r.finishedAt)}` : `Pedido: ${whenText(r.createdAt)}`}
          {r.status === 'done' && look > 0 && ` · ${count(look, 'cosa', 'cosas')} para mirar`}
        </span>
      </span>
      <span className="vk-chips"><RunChips run={r} /></span>
      <IoChevronForward aria-hidden className="wf-go" />
    </li>
  );
}

function RunChips({ run: r }: { run: RunListItem }) {
  if (r.productValidated) return <Chip>Ya validado</Chip>;
  if (r.productRejected) return <Chip>Rechazado</Chip>;
  return (
    <>
      {r.isReference && <Chip>Para enriquecer</Chip>}
      {r.suggestReject && <Chip tone="down">Sugieren rechazarlo</Chip>}
      {r.noInfo ? <Chip tone="warn">Faltan fotos</Chip> : r.confidence && <Level value={r.confidence} />}
      {r.ready && <Chip tone="up" title="El Revisor no encontró nada, las dos lecturas coinciden y no falta información">Listo para validar</Chip>}
    </>
  );
}
