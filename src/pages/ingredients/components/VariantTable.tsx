/**
 * Componente de Tabla de Variantes de Ingrediente
 * Usa el componente genérico DataTable para renderizar la tabla.
 */
import { IoPencilOutline, IoTrashOutline , IoCubeOutline } from 'react-icons/io5';
import { useMemo } from 'react';
import { DataTable, ColumnFilter, AttributeBadge } from '../../../components/ui';
import { ProductCountCell } from './ProductCountCell';
import { ValidationStatus, ValidatedBy } from './ValidationStatus';
import type { DataTableColumn, DataTableSort, ColumnFilterOption } from '../../../components/ui';
import type { IngredientVariant } from '../types';
import { AdminOnly } from '../../../components/routing/AdminOnly';
import { useGoalsAdminView } from '../../../hooks/useGoalsAdminView';

interface VariantTableProps {
  variants: IngredientVariant[];
  loading: boolean;
  getIngredientName: (id: string) => string;
  getAttributeName: (id: string) => string;
  /** ¿El atributo se asigna solo (Metas, Embarazo…)? Esos se muestran resaltados. */
  isAutoAttribute: (id: string) => boolean;
  onEdit: (variant: IngredientVariant) => void;
  onDelete: (id: string) => void;
  onValidationChange: (id: string, currentState: boolean) => void;
  onViewProducts: (variant: IngredientVariant) => void;
  validatingId: string | null;
  filterInspected: string;
  onFilterInspectedChange: (value: string) => void;
  filterAuto: string;
  onFilterAutoChange: (value: string) => void;
  sort: DataTableSort;
  onSortChange: (sort: DataTableSort) => void;
}

/** dd/mm/aaaa; el detalle con hora queda en el tooltip. */
const formatDate = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('es-UY');
};

const AUTO_OPTIONS: ColumnFilterOption[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'WITH', label: 'Con atributos de metas / embarazo' },
  { value: 'WITHOUT', label: 'Sin atributos de metas / embarazo' },
];

const INSPECTED_OPTIONS: ColumnFilterOption[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'VALIDATED', label: 'Validados' },
  { value: 'NOT_VALIDATED', label: 'Sin validar' },
];

export function VariantTable({
  variants,
  loading,
  getIngredientName,
  getAttributeName,
  isAutoAttribute,
  onEdit,
  onDelete,
  onValidationChange,
  onViewProducts,
  validatingId,
  filterInspected,
  onFilterInspectedChange,
  filterAuto,
  onFilterAutoChange,
  sort,
  onSortChange,
}: VariantTableProps) {
  const { describeAttribute, attributeUsedBy } = useGoalsAdminView();
  const columns = useMemo<DataTableColumn<IngredientVariant>[]>(
    () => [
      {
        key: 'name',
        header: 'Nombre',
        bone: 'Aromatizante natural',
        width: '23%',
        resizable: true,
        render: (variant) => (
          <span className="td-name-cell">
            <span className="td-name" title={variant.name}>{variant.name}</span>
            {variant.createdByAi && !variant.isInspected && !variant.inValidatedProduct && (
              <span className="badge-ai" title="La creó la IA al cargar un producto y nadie la aprobó todavía">IA</span>
            )}
            {variant.createdByAi && !variant.isInspected && variant.inValidatedProduct && (
              <span className="badge-ai is-approved" title="La creó la IA y está en un producto validado: aprobada por personas, falta validarla (atributos)">IA ✓</span>
            )}
          </span>
        ),
      },
      {
        key: 'ingredient',
        header: 'Ingrediente',
        bone: { badge: 'Aromatizante' },
        align: 'center',
        width: '160px',
        render: (variant) => (
          <span className="badge badge-type">
            {getIngredientName(variant.ingredientId)}
          </span>
        ),
      },
      {
        key: 'attributes',
        header: 'Atributos',
        bone: { badge: 'Función tecnológica' },
        hideOnMobile: true,
        align: 'center',
        width: '200px',
        headerAction: (
          <ColumnFilter
            value={filterAuto}
            options={AUTO_OPTIONS}
            onChange={onFilterAutoChange}
            title="Filtrar por atributos de metas / embarazo"
          />
        ),
        render: (variant) => {
          const attrs = variant.attributeIds || [];
          // Los de Metas / Embarazo van resaltados (se asignan solos o los usa una meta / el
          // embarazo); el resto, en la lista común (hasta 3).
          const isGoals = (id: string) => isAutoAttribute(id) || attributeUsedBy(id).length > 0;
          const auto = attrs.filter(isGoals);
          const others = attrs.filter((id) => !isGoals(id));
          return (
            <div className="variant-attributes">
              {auto.length > 0 && (
                <span className="attr-badge-row">
                  {auto.map((id) => (
                    <AttributeBadge key={id} label={getAttributeName(id)} size="small" hint={describeAttribute(id)} />
                  ))}
                </span>
              )}
              {attrs.length === 0 && <span className="no-attributes">Sin atributos</span>}
              {others.slice(0, 3).map((attrId) => (
                <span key={attrId} className="badge badge-attribute">
                  {getAttributeName(attrId)}
                </span>
              ))}
              {others.length > 3 && (
                <span className="badge badge-more">
                  +{others.length - 3} más
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'productCount',
        header: 'Productos',
        bone: { badge: '12' },
        sortable: true,
        align: 'center',
        width: '110px',
        render: (variant) => (
          <ProductCountCell count={variant.productCount} onClick={() => onViewProducts(variant)} />
        ),
      },
      {
        key: 'createdAt',
        header: 'Creado',
        bone: '10/2/2026',
        sortable: true,
        align: 'center',
        hideOnMobile: true,
        width: '115px',
        render: (variant) => (
          <span title={variant.createdAt ? new Date(variant.createdAt).toLocaleString('es-UY') : ''}>
            {formatDate(variant.createdAt)}
          </span>
        ),
      },
      {
        key: 'validated',
        header: 'Validado',
        bone: { badge: 'Sin validar' },
        align: 'left',
        width: '130px',
        headerAction: (
          <ColumnFilter
            value={filterInspected}
            options={INSPECTED_OPTIONS}
            onChange={onFilterInspectedChange}
            title="Filtrar por estado de validación"
          />
        ),
        render: (variant) => {
          const isValidated = variant.isInspected === true;
          return (
            <ValidationStatus
              isValidated={isValidated}
              loading={validatingId === variant.id}
              disabled={validatingId !== null}
              onClick={() => onValidationChange(variant.id, isValidated)}
            />
          );
        },
      },
      {
        key: 'validatedBy',
        header: 'Validado por',
        bone: 'nombre',
        align: 'left',
        hideOnMobile: true,
        width: '140px',
        render: (variant) => (
          <ValidatedBy isValidated={variant.isInspected === true} email={variant.validatedByEmail} at={variant.validatedAt} />
        ),
      },
    ],
    [
      getIngredientName,
      getAttributeName,
      isAutoAttribute,
      attributeUsedBy,
      describeAttribute,
      onValidationChange,
      onViewProducts,
      validatingId,
      filterInspected,
      onFilterInspectedChange,
      filterAuto,
      onFilterAutoChange,
    ],
  );

  const renderActions = useMemo(
    () => (variant: IngredientVariant) => (
      <>
        <button
          className="action-btn view-products-btn"
          onClick={() => onViewProducts(variant)}
          title="Ver productos con esta variante"
        >
          <IoCubeOutline aria-hidden />
        </button>
        <button
          className="action-btn edit-btn"
          onClick={() => onEdit(variant)}
          title="Editar variante"
        >
          <IoPencilOutline aria-hidden />
        </button>
        <AdminOnly>
          <button
            className="action-btn delete-btn"
            onClick={() => onDelete(variant.id)}
            title="Eliminar variante"
          >
            <IoTrashOutline aria-hidden />
          </button>
        </AdminOnly>
      </>
    ),
    [onViewProducts, onEdit, onDelete],
  );

  return (
    <DataTable<IngredientVariant>
      actionsBone={{ icons: 2 }}
      columns={columns}
      data={variants}
      loading={loading}
      loadingMessage="Cargando variantes..."
      emptyMessage="No se encontraron variantes de ingrediente"
      keyExtractor={(variant) => variant.id}
      actionsAlign="center"
      actionsWidth="155px"
      fixedLayout
      widthsStorageKey="ingredient-variants"
      sort={sort}
      onSortChange={onSortChange}
      renderActions={renderActions}
      className="ingredient-table-container"
    />
  );
}
