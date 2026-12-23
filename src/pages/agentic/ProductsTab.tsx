/**
 * Productos: la cola de validación (los cargados desde la app y los enriquecidos) con qué fuentes tienen y su última
 * pasada por los agentes. Un administrador elige y los manda; tocar un producto lo abre en el asistente.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IoChevronForward } from 'react-icons/io5';
import { Card, Chip, count, Empty, LineBones, Loaded, number, Pager, PagerBones, ProductPhoto, SearchBox, Segmented, useMetric, usePage, useSearch } from '../../components/panel';
import { useRoles } from '../../hooks/useRoles';
import { AgenticService, type AgenticProduct, type ProductScope } from '../../services/agentic.service';
import { needsPhotosShort, needsPhotosText, shownNote, skippedPhotosText } from '../../services/validation.service';
import { Level } from './Level';
import { useAction } from './parts';

type Info = 'todos' | 'falta' | 'con';
const SIZE = 20;
const NOTES: Record<ProductScope, string> = {
  validar: 'Tienen la lista o la tabla cargada. Los agentes los toman primero.',
  enriquecer: 'Tienen código, nombre y foto, pero ni lista ni tabla. Primero se buscan fotos y textos; si no aparece nada, quedan como "faltan fotos".',
};

export function ProductsTab({ onQueued }: { onQueued: () => void }) {
  const { isAdmin } = useRoles();
  const [scope, setScope] = useState<ProductScope>('validar');
  const [info, setInfo] = useState<Info>('todos');
  const { text, setText, term } = useSearch();
  const asked = JSON.stringify([scope, info, term]);
  const [page, setPage] = usePage(asked);
  const products = useMetric(`${asked}|${page}`, () => AgenticService.products(term, page * SIZE, info, scope, SIZE), 'No se pudo cargar la lista. Probá de nuevo en unos segundos.', 15_000);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [skipped, setSkipped] = useState(0);
  const { busy, error, run } = useAction();

  const toggle = (id: string) => setChosen((old) => {
    const next = new Set(old);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const send = () => run(async () => {
    const result = await AgenticService.enqueue([...chosen]);
    setSkipped(result.skipped);
    setChosen(new Set());
    onQueued();
    await products.reload().catch(() => undefined);
  });
  const total = products.data?.total;

  return (
    <Card title={`Productos${total === undefined || products.loading ? '' : ` · ${number(total)}`}`} note={NOTES[scope]}
      side={<Segmented label="Qué productos" value={scope} options={[{ value: 'validar', label: 'Para validar' }, { value: 'enriquecer', label: 'Para enriquecer' }]}
        onChange={(s) => { setScope(s); setChosen(new Set()); setSkipped(0); }} />}>
      <div className="wf-tools">
        <SearchBox placeholder="Nombre o código de barras" value={text} onChange={setText} />
        <select className="vk-select" aria-label="Qué información tienen" value={info} onChange={(e) => setInfo(e.target.value as Info)}>
          <option value="todos">Con y sin información</option>
          <option value="con">Con información</option>
          <option value="falta">Les faltan fotos</option>
        </select>
      </div>
      {error && <p className="vk-wrong" role="alert">{error}</p>}
      {skipped > 0 && <p className="vk-notice" role="status">{count(skipped, 'producto ya estaba', 'productos ya estaban')} en la cola o no se puede mandar.</p>}
      <Loaded metric={products} skeleton={<ProductBones choose={isAdmin} />}>
        {({ items, total: all }) => (items.length === 0
          ? <Empty title={term ? 'No hay productos con esa búsqueda' : scope === 'validar' ? 'No hay productos para validar' : 'No hay productos para enriquecer'} />
          : (
            <>
              <ul className="vk-rows">
                {items.map((p) => <ProductRow key={p.id} product={p} chosen={chosen.has(p.id)} onToggle={isAdmin ? () => toggle(p.id) : undefined} />)}
              </ul>
              <Pager page={page} size={SIZE} total={all} onPage={(n) => { setPage(n); window.scrollTo(0, 0); }} />
            </>
          ))}
      </Loaded>
      {chosen.size > 0 && (
        <div className="wf-bar" role="region" aria-label="Productos elegidos">
          <p className="vk-grow"><b>{count(chosen.size, 'elegido', 'elegidos')}</b><span className="vk-sub">Los agentes cargan lo que leen. Los valida una persona.</span></p>
          <button type="button" className="vk-button" disabled={busy} onClick={() => setChosen(new Set())}>Quitar</button>
          <button type="button" className="vk-button main" disabled={busy} onClick={send}>{busy ? 'Mandando…' : 'Mandar a los agentes'}</button>
        </div>
      )}
    </Card>
  );
}

function has({ isReference, searched, hasList, hasTable }: AgenticProduct) {
  if (isReference) return searched ? 'Ya se buscaron fotos y textos' : 'Falta buscar fotos y textos';
  if (hasList && hasTable) return 'Con lista y tabla';
  return hasList ? 'Con lista, sin tabla' : hasTable ? 'Con tabla, sin lista' : 'Sin lista ni tabla';
}

function ProductRow({ product: p, chosen, onToggle }: { product: AgenticProduct; chosen: boolean; onToggle?: () => void }) {
  const working = p.runStatus === 'queued' || p.runStatus === 'running';
  const missing = `Falta foto de ${needsPhotosText(p.needsPhotosParts)}.${p.needsPhotosNote ? ` ${shownNote(p.needsPhotosNote)}` : ''}`;
  return (
    <li className="wf-item">
      {onToggle && <label className="wf-check"><input type="checkbox" aria-label={`Elegir ${p.name}`} checked={chosen} disabled={working} onChange={onToggle} /></label>}
      <ProductPhoto src={p.image} />
      <span className="vk-grow">
        <Link to={`/validation/${p.id}`}>{p.name}</Link>
        <span className="vk-sub">{[has(p), p.barcode, p.uploaderEmail && `lo cargó ${p.uploaderEmail}`].filter(Boolean).join(' · ')}</span>
      </span>
      <span className="vk-chips">
        {p.needsPhotos && <Chip tone="warn" title={missing}>Falta foto: {needsPhotosShort(p.needsPhotosParts).toLowerCase()}</Chip>}
        {!!p.skippedLabelPhotos?.length && <Chip title={`Quien lo cargó avisó que el envase no tiene ${skippedPhotosText(p.skippedLabelPhotos)}.`}>Sin {skippedPhotosText(p.skippedLabelPhotos).replace('lista de ingredientes', 'lista').replace('tabla nutricional', 'tabla')} en el envase</Chip>}
        {!!p.pendingScorePhotos && <Chip tone="warn" title="Un usuario mandó la foto de la tabla porque el puntaje quedó aproximado.">Foto de tabla nueva</Chip>}
        {p.enriched && <Chip title="Se completó con datos de otras fuentes">Enriquecido</Chip>}
        {p.runStatus === 'queued' && <Chip tone="up">En la cola</Chip>}
        {p.runStatus === 'running' && <Chip tone="up"><i className="wf-dot on" aria-hidden />Trabajando</Chip>}
        {p.runStatus === 'error' && <Chip tone="down">Los agentes fallaron</Chip>}
        {p.runStatus === 'done' && (p.runConfidence ? <Level value={p.runConfidence} /> : <Chip tone="up">Listo</Chip>)}
      </span>
      <IoChevronForward aria-hidden className="wf-go" />
    </li>
  );
}

function ProductBones({ choose }: { choose: boolean }) {
  return (
    <>
      <ul className="vk-rows">
        {Array.from({ length: 10 }, (_, i) => (
          <li key={i} className="wf-item">
            {choose && <span className="wf-check"><i className="vk-block" /></span>}
            <span className="vk-photo vk-block" />
            <LineBones i={i} />
            <span className="vk-chips"><span className="vk-chip vk-block" /></span>
          </li>
        ))}
      </ul>
      <PagerBones />
    </>
  );
}
