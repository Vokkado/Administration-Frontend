/**
 * Componente de Tabla de Restricciones
 */
import { IoPencilOutline, IoTrashOutline } from 'react-icons/io5';
import type { Restriction } from '../types';
import type { DataTableColumn } from '../../../components/ui';
import { DataTable } from '../../../components/ui';
import { RESTRICTION_TYPE_LABELS, MODE_LABELS, INGREDIENT_CATEGORY_LABELS } from '../types';
import type { IngredientCategory } from '../types';
import { AdminOnly } from '../../../components/routing/AdminOnly';

interface RestrictionTableProps {
  restrictions: Restriction[];
  loading: boolean;
  onEdit: (restriction: Restriction) => void;
  onDelete: (id: string) => void;
  onToggleActive: (id: string, currentActive: boolean) => void;
}

export function RestrictionTable({
  restrictions,
  loading,
  onEdit,
  onDelete,
  onToggleActive
}: RestrictionTableProps) {
  const columns: DataTableColumn<Restriction>[] = [
    {
      key: 'name',
      header: 'Nombre',
      bone: 'Alergia a la proteína de leche',
      // Sin ancho: Nombre y Descripción se reparten el sobrante.
      render: (restriction) => <span className="td-name">{restriction.name}</span>,
    },
    {
      key: 'description',
      header: 'Descripción',
      bone: 'Evita leche de vaca y todos los productos derivados.',
      hideOnMobile: true,
      render: (restriction) => (
        <span className="td-description">{restriction.description || '-'}</span>
      ),
    },
    {
      key: 'type',
      header: 'Tipo',
      bone: { badge: 'Alergia' },
      width: '110px',
      render: (restriction) => (
        <span className={`badge badge-${restriction.type.toLowerCase()}`}>
          {RESTRICTION_TYPE_LABELS[restriction.type]}
        </span>
      ),
    },
    {
      key: 'mode',
      header: 'Modo',
      bone: { badge: 'Evitar' },
      width: '100px',
      render: (restriction) => (
        <span className={`badge badge-mode-${restriction.mode.toLowerCase()}`}>
          {MODE_LABELS[restriction.mode]}
        </span>
      ),
    },
    {
      key: 'category',
      header: 'Categoría',
      bone: 'Lácteos',
      width: '130px',
      hideOnMobile: true,
      render: (restriction) =>
        restriction.category
          ? INGREDIENT_CATEGORY_LABELS[restriction.category as IngredientCategory] || restriction.category
          : '-',
    },
    {
      key: 'isAbsolute',
      header: 'Absoluta',
      bone: { badge: 'No' },
      width: '96px',
      hideOnMobile: true,
      render: (restriction) =>
        restriction.isAbsolute ? (
          <span className="badge">Sí</span>
        ) : (
          <span className="badge tone-none">No</span>
        ),
    },
    {
      key: 'active',
      header: 'Estado',
      bone: { badge: 'Activo' },
      width: '80px',
      render: (restriction) => restriction.isSystem ? (
        <span className="form-hint" title="Restricción del sistema: la suma el análisis según el perfil (ej. embarazo). No se puede desactivar.">Sistema</span>
      ) : (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={restriction.active}
            onChange={() => onToggleActive(restriction.id, restriction.active)}
          />
          <span className="toggle-slider"></span>
        </label>
      ),
    },
  ];

  return (
    <DataTable<Restriction>
      actionsBone={{ icons: 2 }}
      columns={columns}
      data={restrictions}
      className="restriction-table-container"
      loading={loading}
      loadingMessage="Cargando restricciones..."
      emptyMessage="No se encontraron restricciones"
      keyExtractor={(restriction) => restriction.id}
      rowClassName={(restriction) => (!restriction.active ? 'row-inactive' : '')}
      fixedLayout
      actionsWidth="90px"
      renderActions={(restriction) => (
        <>
          <button
            className="action-btn edit-btn"
            onClick={() => onEdit(restriction)}
            title="Editar"
          >
            <IoPencilOutline aria-hidden />
          </button>
          {!restriction.isSystem && <AdminOnly>
            <button
              className="action-btn delete-btn"
              onClick={() => onDelete(restriction.id)}
              title="Eliminar"
            >
              <IoTrashOutline aria-hidden />
            </button>
          </AdminOnly>}
        </>
      )}
    />
  );
}
