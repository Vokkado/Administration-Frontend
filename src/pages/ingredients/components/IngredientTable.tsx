/**
 * Componente de Tabla de Ingredientes
 */
import { useMemo } from 'react';
import { DataTable, ColumnFilter } from '../../../components/ui';
import { ProductCountCell } from './ProductCountCell';
import { ValidationStatus, ValidatedBy } from './ValidationStatus';
import type { DataTableColumn, DataTableSort, ColumnFilterOption } from '../../../components/ui';
import type { Ingredient } from '../types';
import editIcon from '../../../../assets/icons/brownPencil.png';
import deleteIcon from '../../../../assets/icons/trashcan.png';
import { 
  RISK_LABELS, 
  RISK_COLORS,
} from '../types';
import { AdminOnly } from '../../../components/routing/AdminOnly';

interface IngredientTableProps {
  ingredients: Ingredient[];
  loading: boolean;
  onEdit: (ingredient: Ingredient) => void;
  onDelete: (id: string) => void;
  onValidationChange: (id: string, currentState: boolean) => void;
  validatingId: string | null;
  sort: DataTableSort;
  onSortChange: (sort: DataTableSort) => void;
  filterInspected: string;
  onFilterInspectedChange: (value: string) => void;
  filterRisk: string;
  onFilterRiskChange: (value: string) => void;
  filterReason: string;
  onFilterReasonChange: (value: string) => void;
  /** Ver los productos que usan el ingrediente (desde la columna Productos). */
  onViewProducts: (ingredient: Ingredient) => void;
}

const INSPECTED_OPTIONS: ColumnFilterOption[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'VALIDATED', label: 'Validados' },
  { value: 'NOT_VALIDATED', label: 'Sin validar' },
];

const REASON_OPTIONS: ColumnFilterOption[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'WITH_REASON', label: 'Con justificación' },
  { value: 'WITHOUT_REASON', label: 'Sin justificación' },
];

const RISK_OPTIONS: ColumnFilterOption[] = [
  { value: 'ALL', label: 'Todos' },
  ...Object.entries(RISK_LABELS).map(([value, label]) => ({ value, label })),
];

/** dd/mm/aaaa; el detalle con hora queda en el tooltip. */
const formatDate = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('es-UY');
};

export function IngredientTable({
  ingredients,
  loading,
  onEdit,
  onDelete,
  onValidationChange,
  validatingId,
  sort,
  onSortChange,
  filterInspected,
  onFilterInspectedChange,
  filterRisk,
  onFilterRiskChange,
  filterReason,
  onFilterReasonChange,
  onViewProducts,
}: IngredientTableProps) {
  const getScoreColor = (score: number | null | undefined): string => {
    if (score == null) return '#9E9E9E';
    if (score >= 8) return '#388E3C';
    if (score >= 5) return '#FBC02D';
    if (score >= 3) return '#F57C00';
    return '#D32F2F';
  };

  const columns = useMemo<DataTableColumn<Ingredient>[]>(() => [
    {
      key: 'name',
      header: 'Nombre',
      width: '23%',
      resizable: true,
      render: (ingredient) => (
        <span className="td-name-cell">
          <span className="td-name" title={ingredient.name}>{ingredient.name}</span>
          {ingredient.createdByAi && !ingredient.isInspected && !ingredient.inValidatedProduct && (
            <span className="badge-ai" title="Lo creó la IA al cargar un producto y nadie lo aprobó todavía">IA</span>
          )}
          {ingredient.createdByAi && !ingredient.isInspected && ingredient.inValidatedProduct && (
            <span className="badge-ai is-approved" title="Lo creó la IA y está en un producto validado: aprobado por personas, falta validarlo (restricciones y atributos)">IA ✓</span>
          )}
        </span>
      ),
    },
    {
      key: 'toxicityLevel',
      header: 'Nivel de Riesgo',
      align: 'center',
      width: '140px',
      headerAction: (
        <ColumnFilter
          value={filterRisk}
          options={RISK_OPTIONS}
          onChange={onFilterRiskChange}
          title="Filtrar por nivel de riesgo"
        />
      ),
      render: (ingredient) => {
        // Sin nivel cargado no es "Ninguno": se muestra aparte para que se note que falta.
        if (!ingredient.toxicityLevel) return <span className="badge badge-risk" style={{ color: '#9E9E9E', borderColor: '#9E9E9E' }}>Sin cargar</span>;
        const riskKey = ingredient.toxicityLevel as keyof typeof RISK_LABELS;
        return (
          <span 
            className={`badge badge-risk badge-risk-${riskKey}`}
            style={{ 
              backgroundColor: `${RISK_COLORS[riskKey] || '#999'}20`,
              color: RISK_COLORS[riskKey] || '#999',
              borderColor: RISK_COLORS[riskKey] || '#999'
            }}
          >
            {RISK_LABELS[riskKey] || ingredient.toxicityLevel || 'N/A'}
          </span>
        );
      },
    },
    {
      key: 'score',
      header: 'Puntuación',
      hideOnMobile: true,
      align: 'center',
      width: '140px',
      render: (ingredient) => (
        <span 
          className="score-badge"
          style={{ 
            backgroundColor: `${getScoreColor(ingredient.score)}20`,
            color: getScoreColor(ingredient.score),
            borderColor: getScoreColor(ingredient.score)
          }}
        >
          {ingredient.score == null ? 'Sin cargar' : ingredient.score === 0 ? 'No se evalúa' : `${ingredient.score}/10`}
        </span>
      ),
    },
    {
      key: 'isNutritive',
      header: 'Nutritivo',
      hideOnMobile: true,
      align: 'center',
      width: '125px',
      render: (ingredient) => (
        <span className={`badge ${ingredient.isNutritive ? 'validated-yes' : 'validated-no'}`}>
          {ingredient.isNutritive ? '✓ Sí' : '✗ No'}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Justificación',
      hideOnMobile: true,
      align: 'center',
      width: '185px',
      headerAction: (
        <ColumnFilter
          value={filterReason}
          options={REASON_OPTIONS}
          onChange={onFilterReasonChange}
          title="Filtrar por justificación"
        />
      ),
      render: (ingredient) => ingredient.reason ? (
        <span 
          className="score-badge" 
          title={ingredient.reason}
          style={{ 
            backgroundColor: '#C8E6C9',
            color: '#388E3C',
            borderColor: '#388E3C',
            cursor: 'help'
          }}
        >
          📝 Sí
        </span>
      ) : (
        <span 
          className="score-badge"
          title="Sin justificación"
          style={{ 
            backgroundColor: '#F5F5F5',
            color: '#9E9E9E',
            borderColor: '#BDBDBD',
            cursor: 'default'
          }}
        >
          —
        </span>
      ),
    },
    {
      key: 'productCount',
      header: 'Productos',
      sortable: true,
      align: 'center',
      width: '110px',
      render: (ingredient) => (
        <ProductCountCell count={ingredient.productCount} onClick={() => onViewProducts(ingredient)} />
      ),
    },
    {
      key: 'variantCount',
      header: 'Variantes',
      sortable: true,
      align: 'center',
      width: '110px',
      render: (ingredient) => ingredient.variantCount === undefined
        ? <span className="product-count is-empty">—</span>
        : (
          <span
            className={`product-count${ingredient.variantCount === 0 ? ' is-empty' : ''}`}
            title={ingredient.variantCount === 0 ? 'No tiene variantes' : `${ingredient.variantCount} forma${ingredient.variantCount === 1 ? '' : 's'} de escribirlo en las etiquetas`}
          >
            {ingredient.variantCount.toLocaleString('es-UY')}
          </span>
        ),
    },
    {
      key: 'createdAt',
      header: 'Creado',
      sortable: true,
      align: 'center',
      hideOnMobile: true,
      width: '115px',
      render: (ingredient) => (
        <span title={ingredient.createdAt ? new Date(ingredient.createdAt).toLocaleString('es-UY') : ''}>
          {formatDate(ingredient.createdAt)}
        </span>
      ),
    },
    {
      key: 'isInspected',
      header: 'Validado',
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
      render: (ingredient) => {
        const isValidated = ingredient.isInspected === true;
        return (
          <ValidationStatus
            isValidated={isValidated}
            loading={validatingId === ingredient.id}
            disabled={validatingId !== null}
            onClick={() => onValidationChange(ingredient.id, isValidated)}
          />
        );
      },
    },
    {
      key: 'validatedBy',
      header: 'Validado por',
      align: 'left',
      hideOnMobile: true,
      width: '140px',
      render: (ingredient) => (
        <ValidatedBy isValidated={ingredient.isInspected === true} email={ingredient.validatedByEmail} at={ingredient.validatedAt} />
      ),
    },
  ], [
    onValidationChange, validatingId, onViewProducts,
    filterInspected, onFilterInspectedChange,
    filterRisk, onFilterRiskChange,
    filterReason, onFilterReasonChange,
  ]);

  return (
    <DataTable<Ingredient>
      columns={columns}
      data={ingredients}
      loading={loading}
      loadingMessage="Cargando ingredientes..."
      emptyMessage="No se encontraron ingredientes"
      keyExtractor={(ingredient) => ingredient.id}
      actionsAlign="center"
      // 150px: con menos, el encabezado "ACCIONES" no entra y se recorta.
      actionsWidth="150px"
      fixedLayout
      widthsStorageKey="ingredients"
      sort={sort}
      onSortChange={onSortChange}
      renderActions={(ingredient) => (
        <>
          <button 
            className="action-btn edit-btn"
            onClick={() => onEdit(ingredient)}
            title="Editar"
          >
            <img src={editIcon} alt="Editar" className="icon-img" />
          </button>
          <AdminOnly>
            <button 
              className="action-btn delete-btn"
              onClick={() => onDelete(ingredient.id)}
              title="Eliminar"
            >
              <img src={deleteIcon} alt="Eliminar" className="icon-img" />
            </button>
          </AdminOnly>
        </>
      )}
    />
  );
}
