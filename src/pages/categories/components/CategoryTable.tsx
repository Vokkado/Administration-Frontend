/**
 * Tabla de Categorías
 * Usa el componente genérico DataTable.
 */
import { IoPencilOutline, IoTrashOutline } from 'react-icons/io5';
import { DataTable } from '../../../components/ui';
import type { DataTableColumn } from '../../../components/ui';
import type { Category } from '../types';
import { AdminOnly } from '../../../components/routing/AdminOnly';

interface CategoryTableProps {
  loading?: boolean;
  categories: Category[];
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  getParentName: (parentId: string | null) => string;
  getProductsCount: (categoryId: string) => number;
}

export function CategoryTable({
  loading,
  categories,
  onEdit,
  onDelete,
  getParentName,
  getProductsCount
}: CategoryTableProps) {
  const columns: DataTableColumn<Category>[] = [
    {
      key: 'name',
      header: 'Nombre',
      bone: 'Azúcar y edulcorantes',
      render: (category) => (
        <>
          <strong>{category.name}</strong>
          {!category.isAssignable && (
            <span className="badge badge-secondary" style={{ marginLeft: '8px' }}>
              Solo agrupa
            </span>
          )}
        </>
      ),
    },
    {
      key: 'parent',
      header: 'Categoría Padre',
      bone: 'Condimentos y aderezos',
      hideOnMobile: true,
      render: (category) => getParentName(category.parentCategoryId),
    },
    {
      key: 'products',
      header: 'Productos',
      bone: { badge: '12' },
      render: (category) => (
        <span className="badge">{getProductsCount(category.id)}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Fecha de Creación',
      bone: '5/1/2026',
      hideOnMobile: true,
      render: (category) =>
        new Date(category.createdAt).toLocaleDateString('es-UY'),
    },
  ];

  return (
    <DataTable<Category>
      actionsBone={{ icons: 2 }}
      columns={columns}
      data={categories}
      loading={loading}
      emptyMessage="No hay categorías disponibles"
      keyExtractor={(category) => category.id}
      renderActions={(category) => (
        <>
          <button
            className="action-btn edit-btn"
            onClick={() => onEdit(category)}
            title="Editar categoría"
          >
            <IoPencilOutline aria-hidden />
          </button>
          <AdminOnly>
            <button
              className="action-btn delete-btn"
              onClick={() => onDelete(category)}
              title="Eliminar categoría"
            >
              <IoTrashOutline aria-hidden />
            </button>
          </AdminOnly>
        </>
      )}
    />
  );
}
