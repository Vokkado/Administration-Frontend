/**
 * Componente de Tabla de Productos
 */
import { useMemo } from 'react';
import { DataTable, ColumnFilter, ScoreBadge } from '../../../components/ui';
import type { DataTableColumn, DataTableSort, ColumnFilterOption } from '../../../components/ui';
import type { Product } from '../types';
import { IoPencilOutline, IoTrashOutline, IoCubeOutline } from 'react-icons/io5';
import { AdminOnly } from '../../../components/routing/AdminOnly';
import { ValidatedBy } from '../../ingredients/components/ValidationStatus';
import { LabelPhotoThumbs } from '../../validation/LabelPhotoThumbs';

interface Category {
  id: string;
  name: string;
  isAssignable: boolean;
  /** null = categoría raíz. Se usa para anidar las subcategorías en el menú de filtro. */
  parentCategoryId: string | null;
}

interface ProductTableProps {
  products: Product[];
  categories: Category[];
  loading: boolean;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
  onCalculateScore: (product: Product) => void;
  onShowPrices: (product: Product) => void;
  onValidationChange: (id: string, currentState: boolean) => void;
  validatingId: string | null;
  sort: DataTableSort;
  onSortChange: (sort: DataTableSort) => void;
  filterInspected: string;
  onFilterInspectedChange: (value: string) => void;
  /** NORMAL | REFERENCE. El backend muestra uno u otro, nunca ambos. */
  filterReference: string;
  onFilterReferenceChange: (value: string) => void;
  /** ALL | approximate | outdated | alcohol | none */
  filterScore: string;
  onFilterScoreChange: (value: string) => void;
  /** ALL | NONE | p:<parentId> | c:<categoryId> */
  filterCategoryValue: string;
  onFilterCategoryValueChange: (value: string) => void;
}

const SCORE_OPTIONS: ColumnFilterOption[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'approximate', label: 'Solo aproximados (≈)' },
  { value: 'outdated', label: 'Solo desactualizados' },
  { value: 'alcohol', label: 'Bebidas con alcohol' },
  { value: 'none', label: 'Sin puntaje' },
];

const INSPECTED_OPTIONS: ColumnFilterOption[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'VALIDATED', label: 'Validados' },
  { value: 'NOT_VALIDATED', label: 'No Validados' },
];

/** Sin opción "Todos": una ficha de referencia y un producto normal no conviven en la lista. */
const TYPE_OPTIONS: ColumnFilterOption[] = [
  { value: 'NORMAL', label: 'Normales' },
  { value: 'REFERENCE', label: 'Referencia' },
];

/** dd/mm/aaaa; el detalle con hora queda en el tooltip. */
const formatDate = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('es-UY');
};

export function ProductTable({
  products,
  categories,
  loading,
  onEdit,
  onDelete,
  onCalculateScore,
  onShowPrices,
  onValidationChange,
  validatingId,
  sort,
  onSortChange,
  filterInspected,
  onFilterInspectedChange,
  filterReference,
  onFilterReferenceChange,
  filterScore,
  onFilterScoreChange,
  filterCategoryValue,
  onFilterCategoryValueChange,
}: ProductTableProps) {
  /**
   * Un solo menú con las dos jerarquías: las categorías padre y, indentadas, sus
   * subcategorías asignables. Evita el paso extra de "mostrar subcategorías" que tenía
   * la barra de filtros.
   */
  const categoryOptions = useMemo<ColumnFilterOption[]>(() => {
    const parents = categories
      .filter((cat) => !cat.isAssignable)
      .sort((a, b) => a.name.localeCompare(b.name));

    const options: ColumnFilterOption[] = [
      { value: 'ALL', label: 'Todas' },
      { value: 'NONE', label: 'Sin categoría' },
    ];
    for (const parent of parents) {
      options.push({ value: `p:${parent.id}`, label: parent.name });
      const children = categories
        .filter((cat) => cat.isAssignable && cat.parentCategoryId === parent.id)
        .sort((a, b) => a.name.localeCompare(b.name));
      for (const child of children) options.push({ value: `c:${child.id}`, label: `— ${child.name}` });
    }
    // Asignables sin padre: quedarían fuera del recorrido anterior.
    for (const orphan of categories.filter((c) => c.isAssignable && !c.parentCategoryId)) {
      options.push({ value: `c:${orphan.id}`, label: orphan.name });
    }
    return options;
  }, [categories]);

  const columns = useMemo<DataTableColumn<Product>[]>(
    () => [
      {
        key: 'name',
        header: 'Nombre',
        bone: { photo: 46, title: 'Néctar de fruta 1,5 L' },
        render: (product) => (
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {product.image ? (
              <img
                src={product.image}
                alt=""
                loading="lazy"
                className="product-thumb"
                style={{ borderRadius: 8, objectFit: 'contain', background: 'var(--vk-mist)', flexShrink: 0 }}
              />
            ) : (
              <span
                className="product-thumb"
                style={{ borderRadius: 12, background: 'var(--vk-mist)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 22 }}
              >
                <IoCubeOutline aria-hidden />
              </span>
            )}
            {/* El badge REF salió de acá: ahora el dato vive en la columna Tipo. */}
            <span className="td-name">{product.name}</span>
          </span>
        ),
      },
      {
        key: 'type',
        header: 'Tipo',
        bone: { badge: 'Normal' },
        align: 'center',
        width: '94px',
        headerAction: (
          <ColumnFilter
            value={filterReference}
            options={TYPE_OPTIONS}
            onChange={onFilterReferenceChange}
            neutralValue="NORMAL"
            title="Filtrar por tipo de producto"
          />
        ),
        render: (product) => (
          <span
            className={`badge ${product.isReference ? 'badge-reference' : 'badge-normal'}`}
            title={product.isReference
              ? 'Ficha de referencia (sin nutrición). Completala para validarla.'
              : 'Producto completo'}
          >
            {product.isReference ? 'Referencia' : 'Normal'}
          </span>
        ),
      },
      {
        key: 'brand',
        header: 'Marca',
        bone: 'La Marca',
        width: '106px',
        render: (product) => product.brand,
      },
      {
        key: 'barcode',
        // "Código de Barras" no entra en un ancho razonable y se recortaba.
        header: 'Código',
        bone: '7730130002593',
        hideOnMobile: true,
        width: '130px',
        render: (product) => product.barcode,
      },
      {
        // Si tiene cada foto de la etiqueta (portada, ingredientes, tabla, sellos). Igual que en Validar productos.
        key: 'photos',
        header: 'Fotos',
        bone: { thumbs: 4 },
        hideOnMobile: true,
        width: '148px',
        render: (product) => <LabelPhotoThumbs photos={product.labelPhotos} />,
      },
      {
        key: 'category',
        header: 'Categoría',
        bone: { badge: 'Refrescos' },
        hideOnMobile: true,
        width: '130px',
        headerAction: (
          <ColumnFilter
            value={filterCategoryValue}
            options={categoryOptions}
            onChange={onFilterCategoryValueChange}
            title="Filtrar por categoría"
          />
        ),
        render: (product) => (
          <span className="badge badge-category">
            {categories.find((cat) => cat.id === product.categoryId)?.name ||
              'Sin categoría'}
          </span>
        ),
      },
      {
        key: 'score',
        header: 'Puntaje',
        bone: { circle: 38 },
        sortable: true,
        sortFirst: 'desc',
        hideOnMobile: true,
        align: 'center',
        width: '112px',
        headerAction: (
          <ColumnFilter
            value={filterScore}
            options={SCORE_OPTIONS}
            onChange={onFilterScoreChange}
            title="Filtrar por puntaje"
          />
        ),
        render: (product) => (
          <ScoreBadge score={product.score} approximate={product.scoreApproximate} alcohol={product.alcoholGraduation}
            ai={!!product.aiGenerated && !product.inspected} outdated={product.scoreOutdated} />
        ),
      },
      {
        key: 'createdAt',
        header: 'Creado',
        bone: '10/2/2026',
        sortable: true,
        align: 'center',
        hideOnMobile: true,
        width: '98px',
        render: (product) => (
          <span title={product.createdAt ? new Date(product.createdAt).toLocaleString('es-UY') : ''}>
            {formatDate(product.createdAt)}
          </span>
        ),
      },
      {
        key: 'inspected',
        header: 'Validado',
        bone: { badge: 'Sin validar' },
        align: 'center',
        width: '114px',
        headerAction: (
          <ColumnFilter
            value={filterInspected}
            options={INSPECTED_OPTIONS}
            onChange={onFilterInspectedChange}
            title="Filtrar por estado de validación"
          />
        ),
        render: (product) =>
          product.isReference ? (
            // Un reference no se "valida" suelto: hay que completarlo (modal) y eso lo promueve.
            <button
              className="badge badge-clickable validated-no"
              onClick={() => onEdit(product)}
              title="Completar los datos y validar (deja de ser reference)"
            >
              Completar
            </button>
          ) : (
            <button
              className={`badge badge-clickable ${
                product.inspected ? 'validated-yes' : 'validated-no'
              } ${validatingId === product.id ? 'badge-loading' : ''}`}
              onClick={() => onValidationChange(product.id, product.inspected)}
              disabled={validatingId !== null}
            >
              {validatingId === product.id
                ? '…'
                : product.inspected
                  ? 'Validado'
                  : 'Sin validar'}
            </button>
          ),
      },
      {
        // Como en Ingredientes: usuario y, debajo, la fecha. Email completo y hora en el tooltip.
        key: 'validatedBy',
        header: 'Validado por',
        bone: 'nombre',
        align: 'center',
        hideOnMobile: true,
        width: '108px',
        render: (product) => (
          <ValidatedBy
            isValidated={product.inspected && !product.isReference}
            email={product.validatedByEmail}
            at={product.validatedAt}
          />
        ),
      },
    ],
    [
      categories, categoryOptions, onValidationChange, validatingId, onEdit,
      filterInspected, onFilterInspectedChange,
      filterReference, onFilterReferenceChange,
      filterScore, onFilterScoreChange,
      filterCategoryValue, onFilterCategoryValueChange,
    ],
  );

  const renderActions = useMemo(
    () => (product: Product) => (
      <>
        <button
          className="action-btn calc-btn"
          onClick={() => onCalculateScore(product)}
          title="Calcular puntaje"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="2" width="16" height="20" rx="2" />
            <line x1="8" y1="6" x2="16" y2="6" />
            <line x1="8" y1="10" x2="10" y2="10" />
            <line x1="14" y1="10" x2="16" y2="10" />
            <line x1="8" y1="14" x2="10" y2="14" />
            <line x1="14" y1="14" x2="16" y2="14" />
            <line x1="8" y1="18" x2="10" y2="18" />
            <line x1="14" y1="18" x2="16" y2="18" />
          </svg>
        </button>
        <button
          className="action-btn price-btn"
          onClick={() => onShowPrices(product)}
          title="Consultar precios en los súper"
          style={{ fontWeight: 700, fontSize: 16, color: 'var(--color-primary-dark)' }}
        >
          $
        </button>
        <button
          className="action-btn edit-btn"
          onClick={() => onEdit(product)}
          title="Editar producto"
        >
          <IoPencilOutline aria-hidden />
        </button>
        <AdminOnly>
          <button
            className="action-btn delete-btn"
            onClick={() => onDelete(product.id)}
            title="Eliminar producto"
          >
            <IoTrashOutline aria-hidden />
          </button>
        </AdminOnly>
      </>
    ),
    [onCalculateScore, onShowPrices, onEdit, onDelete],
  );

  return (
    <DataTable<Product>
      actionsBone={{ icons: 4 }}
      columns={columns}
      data={products}
      loading={loading}
      loadingMessage="Cargando productos..."
      emptyMessage="Sin productos"
      keyExtractor={(product) => product.id}
      // 4 botones de acción: necesita más ancho que el resto de las tablas.
      actionsWidth="160px"
      fixedLayout
      sort={sort}
      onSortChange={onSortChange}
      renderActions={renderActions}
      className="product-table-container"
    />
  );
}
