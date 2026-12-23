/**
 * Lista de productos a validar (cargados por IA, sin inspeccionar). Tabla con el conteo
 * de colores por producto. Clic en "Revisar" → wizard de validación paso a paso.
 */
import { useCallback, useState } from 'react';
import { UploaderFilter } from './UploaderFilter';
import { ValidatorCountsModal } from './ValidatorCountsModal';
import { validatedByText } from '../../utils/validatedBy';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button, DataTable, Pagination, SearchInput, PageHeader, Tooltip } from '../../components/ui';
import { LabelPhotoThumbs } from './LabelPhotoThumbs';
import type { DataTableColumn, DataTableSort } from '../../components/ui/DataTable';
import { usePaginatedList, type PaginatedFetchParams } from '../../hooks/usePaginatedList';
import { ValidationService, needsPhotosText, shownNote, needsPhotosShort, skippedPhotosText, type LinkColor, type ValidationQueueItem } from '../../services/validation.service';
import { COLORS } from './composition';
import './ValidationWizardPage.css';

/** Qué cuenta cada color en la cola (la consulta solo cuenta vínculos de ingredientes). */
const COUNT_HINTS: Record<LinkColor, (n: number) => string> = {
  green: (n) => `${n} ${n === 1 ? 'ingrediente ya existía' : 'ingredientes ya existían'} y no hace falta revisarlos.`,
  yellow: (n) => `${n} ${n === 1 ? 'ingrediente se vinculó' : 'ingredientes se vincularon'} por aproximación o sinónimo, o ya ${n === 1 ? 'existía' : 'existían'} pero nadie ${n === 1 ? 'lo' : 'los'} validó: conviene revisarlos.`,
  red: (n) => `${n} ${n === 1 ? 'ingrediente lo creó' : 'ingredientes los creó'} la IA: hay que validarlos.`,
};

function CountBadge({ n, color }: { n: number; color: LinkColor }) {
  if (!n) return null;
  return (
    <Tooltip content={COUNT_HINTS[color](n)}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 8, fontSize: 13, cursor: 'help' }}>
        <span style={{ width: 9, height: 9, borderRadius: '50%', background: COLORS[color].dot, display: 'inline-block' }} /> {n}
      </span>
    </Tooltip>
  );
}

/** dd/mm/aaaa; el detalle con hora queda en el tooltip. */
const formatDate = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('es-UY');
};

export function ValidationListPage() {
  const navigate = useNavigate();
  // Orden: lo resuelve el backend, porque la cola está paginada del lado del servidor
  // (ordenar solo la página visible daría un resultado engañoso).
  //
  // Por defecto, los creados más recientemente primero (pedido del equipo, 2026-11-25): la última
  // modificación los movía arriba con cualquier guardado. Ojo: un producto que venía del catálogo de
  // referencia conserva la fecha del día que se importó, así que queda más abajo; "Actualizado" sigue
  // a un clic en el encabezado.
  const [sort, setSort] = useState<DataTableSort>({ key: 'createdAt', direction: 'desc' });
  // Filtro "info insuficiente": todos / solo esperando fotos / sin esa marca.
  const [needsFilter, setNeedsFilter] = useState<'all' | 'yes' | 'no' | 'rejected' | 'validated' | 'scorePhotos'>(
    () => (new URLSearchParams(window.location.search).get('filtro') === 'fotos-tabla' ? 'scorePhotos' : 'all'),
  );
  // Filtro por quién lo cargó (mail).
  const [uploader, setUploader] = useState('');
  const [uploaderExact, setUploaderExact] = useState(false);
  const pickUploader = (email: string, exact: boolean) => { setUploader(email); setUploaderExact(exact); setCurrentPage(1); };
  // "Cuántos" (solo en Validados): cuántos validó cada persona.
  const [showCounts, setShowCounts] = useState(false);
  const fetchFn = useCallback(
    (params: PaginatedFetchParams) =>
      ValidationService.getQueue(
        params.limit,
        params.offset,
        params.search,
        // La columna Vínculos ordena por la cantidad total de ingredientes vinculados.
        // En "Validados" el orden por fecha es por cuándo se validó.
        (sort.key === 'counts' ? 'links' : needsFilter === 'validated' && (sort.key === 'updatedAt' || sort.key === 'createdAt') ? 'validatedAt' : sort.key) as 'name' | 'createdAt' | 'updatedAt' | 'links' | 'validatedAt',
        sort.direction,
        needsFilter === 'all' || needsFilter === 'rejected' || needsFilter === 'validated' || needsFilter === 'scorePhotos' ? undefined : needsFilter === 'yes',
        needsFilter === 'rejected',
        needsFilter === 'validated',
        uploader || undefined,
        uploaderExact,
        needsFilter === 'scorePhotos',
      ).then((r) => ({ data: r.items, total: r.total })),
    [sort, needsFilter, uploader, uploaderExact],
  );
  const { items, total, loading, currentPage, totalPages, setCurrentPage, searchTerm, setSearchTerm } =
    usePaginatedList<ValidationQueueItem>({ fetchFn });

  const renderCounts = (p: ValidationQueueItem) => (
    <span>
      <CountBadge n={p.counts.green} color="green" />
      <CountBadge n={p.counts.yellow} color="yellow" />
      <CountBadge n={p.counts.red} color="red" />
      {!p.counts.green && !p.counts.yellow && !p.counts.red && <span style={{ color: 'var(--vk-dim)', fontSize: 13 }}>—</span>}
    </span>
  );

  const columns: DataTableColumn<ValidationQueueItem>[] = [
    {
      key: 'image', header: '', bone: { photo: 40 }, width: '56px', hideOnMobile: true, render: (p) => p.image
        ? <img src={p.image} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'contain', background: 'var(--vk-idle)' }} />
        : <div style={{ width: 40, height: 40, borderRadius: 6, background: 'var(--vk-idle)' }} />,
    },
    {
      key: 'name', header: 'Producto', bone: { title: 'Alfajor de dulce de frambuesa 60 g', note: 'correo@ejemplo.com' }, render: (p) => (
        <>
          <strong>{p.name}</strong>
          {p.uploaderEmail && (
            <button type="button" className="vq-uploader" title="Ver solo los que cargó esta persona"
              onClick={(e) => { e.stopPropagation(); pickUploader(p.uploaderEmail as string, true); }}>
              {p.uploaderEmail}
            </button>
          )}
          {p.isRejected && (
            <Tooltip content={`Rechazado${p.rejectedAt ? ` el ${new Date(p.rejectedAt).toLocaleDateString('es-UY')}` : ''}.${p.rejectedReason ? ` Motivo: ${p.rejectedReason}` : ''} Entrá para volverlo a la cola.`}>
              <span className="vq-needs-photos vq-rejected">Rechazado{p.rejectedByEmail ? ` por ${p.rejectedByEmail.split('@')[0]}` : ''}</span>
            </Tooltip>
          )}
          {needsFilter === 'validated' && (
            <Tooltip content={validatedByText(p.validatedByEmail, p.validatedAt)}>
              <span className="vq-needs-photos vq-validated">{p.validatedByEmail ? p.validatedByEmail.split('@')[0] : 'sin registro'}{p.validatedAt ? ` · ${new Date(p.validatedAt).toLocaleDateString('es-UY')}` : ''}</span>
            </Tooltip>
          )}
          {!!p.skippedLabelPhotos?.length && (
            <Tooltip content={`Quien lo cargó avisó que el envase no tiene ${skippedPhotosText(p.skippedLabelPhotos)} (salteó esa foto en la app).`}>
              <span className="vq-needs-photos vq-skipped">Sin {p.skippedLabelPhotos.map((s) => (s === 'nutritionFacts' ? 'tabla' : 'lista')).join(' ni ')} en el envase</span>
            </Tooltip>
          )}
          {!!p.pendingScorePhotos && (
            <Tooltip content={p.validatedAt
              ? 'Un usuario mandó fotos nuevas (las de "Falta información" o la de la tabla por puntaje aproximado). Sigue validado: entrá, comparalas con lo cargado y corregí lo que no coincida.'
              : 'Un usuario mandó la foto de la tabla porque el puntaje quedó aproximado. Entrá, cargá los datos y validá.'}>
              <span className="vq-needs-photos vq-score-photo">{p.pendingScorePhotos > 1 ? 'Fotos nuevas' : 'Foto nueva'}</span>
            </Tooltip>
          )}
          {p.needsPhotos && (
            <Tooltip content={`Esperando foto de ${needsPhotosText(p.needsPhotosParts)}.${p.needsPhotosNote ? ` Nota: ${shownNote(p.needsPhotosNote)}` : ''}`}>
              <span className="vq-needs-photos">Info insuficiente · {needsPhotosShort(p.needsPhotosParts)}</span>
            </Tooltip>
          )}
          {/* En celular no entran las columnas Vínculos y acciones: van debajo del nombre. */}
          <div className="vq-mobile-extra">
            {renderCounts(p)}
            <Button variant="primary" size="small" onClick={() => navigate(`/validation/${p.id}`)}>Revisar →</Button>
          </div>
        </>
      ),
    },
    { key: 'brand', header: 'Marca', bone: 'La Marca', hideOnMobile: true, width: '160px', render: (p) => p.brand || '—' },
    { key: 'barcode', header: 'Código', bone: '7798147781779', hideOnMobile: true, width: '170px', render: (p) => <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 13 }}>{p.barcode || '—'}</span> },
    {
      key: 'photos', header: 'Fotos', bone: { thumbs: 4 }, hideOnMobile: true, width: '170px',
      render: (p) => <LabelPhotoThumbs photos={p.labelPhotos} />,
    },
    {
      key: 'createdAt',
      header: 'Creado',
      bone: '29/11/2026',
      sortable: true,
      align: 'center',
      hideOnMobile: true,
      width: '130px',
      render: (p) => (
        <span title={p.createdAt ? new Date(p.createdAt).toLocaleString('es-UY') : ''}>
          {formatDate(p.createdAt)}
        </span>
      ),
    },
    {
      key: 'updatedAt',
      header: 'Actualizado',
      bone: '30/11/2026',
      sortable: true,
      align: 'center',
      hideOnMobile: true,
      width: '130px',
      render: (p) => (
        <span title={p.updatedAt ? new Date(p.updatedAt).toLocaleString('es-UY') : ''}>
          {formatDate(p.updatedAt)}
        </span>
      ),
    },
    {
      key: 'counts', header: 'Vínculos', bone: { badge: '12' }, sortable: true, width: '140px', hideOnMobile: true, render: renderCounts,
    },
  ];

  return (
    <AdminLayout className="page-validation">
      <PageHeader
        title="Validar productos"
        count={loading && !total ? undefined : total}
        countLabel="productos"
        description="Productos cargados por IA pendientes de validación."
        actions={
          <div className="header-actions">

            <select className="vq-filter" value={needsFilter} aria-label="Filtrar por información"
              onChange={(e) => { setNeedsFilter(e.target.value as 'all' | 'yes' | 'no' | 'rejected' | 'validated' | 'scorePhotos'); setCurrentPage(1); }}>
              <option value="all">Todos</option>
              <option value="yes">Info insuficiente</option>
              <option value="no">Con información</option>
              <option value="rejected">Rechazados</option>
              <option value="validated">Validados</option>
              <option value="scorePhotos">Fotos nuevas</option>
            </select>
            {needsFilter === 'validated' && (
              <button type="button" className="vq-filter vq-counts-btn" onClick={() => setShowCounts(true)}
                title="Cuántos productos validó cada persona">
                Cuántos
              </button>
            )}
            <UploaderFilter value={uploader} exact={uploaderExact} onChange={pickUploader} />
            <div className="header-search">
              <SearchInput
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder="Buscar por nombre o código…"
              />
            </div>
          </div>
        }
      />
      <DataTable
        actionsBone={{ buttons: ['Revisar →'] }}
        columns={columns}
        data={items}
        loading={loading}
        emptyMessage="No hay productos pendientes de validación."
        actionsHeader=""
        actionsWidth="150px"
        hideActionsOnMobile
        fixedLayout
        sort={sort}
        // Al cambiar el orden se vuelve a la página 1: seguir en la 5 con otro orden
        // muestra un tramo arbitrario de la cola.
        onSortChange={(next) => { setSort(next); setCurrentPage(1); }}
        renderActions={(p) => <Button variant="primary" onClick={() => navigate(`/validation/${p.id}`)}>Revisar →</Button>}
      />
      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
      <ValidatorCountsModal show={showCounts} onClose={() => setShowCounts(false)} />
    </AdminLayout>
  );
}
