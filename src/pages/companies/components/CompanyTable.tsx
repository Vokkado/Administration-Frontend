/**
 * Componente de Tabla de Empresas
 */
import { IoPencilOutline, IoTrashOutline } from 'react-icons/io5';
import { DataTable } from '../../../components/ui';
import type { DataTableColumn } from '../../../components/ui';
import type { Company } from '../types';
import { getCountryName } from '../types';
import { AdminOnly } from '../../../components/routing/AdminOnly';

interface CompanyTableProps {
  companies: Company[];
  loading: boolean;
  onEdit: (company: Company) => void;
  onDelete: (id: string) => void;
  onValidationChange: (id: string, currentState: boolean) => void;
  validatingId: string | null;
}

export function CompanyTable({
  companies,
  loading,
  onEdit,
  onDelete,
  onValidationChange,
  validatingId,
}: CompanyTableProps) {
  const columns: DataTableColumn<Company>[] = [
    {
      key: 'name',
      header: 'Nombre',
      bone: 'ACEITERA GENERAL S.A.',
      render: (company) => <span className="td-name">{company.name}</span>,
    },
    {
      key: 'address',
      header: 'Dirección',
      bone: 'Camino de los Portugueses, Ruta 101',
      hideOnMobile: true,
      render: (company) =>
        company.address ? (
          <span className="text-truncate" title={company.address}>
            {company.address}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'country',
      header: 'País',
      bone: { badge: 'Argentina' },
      render: (company) =>
        company.countryCode ? (
          <span className="badge badge-country">
            {getCountryName(company.countryCode)}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'validated',
      header: 'Validado',
      bone: { badge: 'Sin validar' },
      render: (company) => {
        const isValidated = company.isInspected === true;

        return (
          <button
            className={`badge badge-clickable ${isValidated ? 'validated-yes' : 'validated-no'}`}
            onClick={() => onValidationChange(company.id, isValidated)}
            disabled={validatingId !== null}
            title={
              isValidated
                ? 'Click para marcar como sin validar'
                : 'Click para validar'
            }
          >
            {validatingId === company.id ? (
              <span className="badge-loading">…</span>
            ) : isValidated ? (
              'Validado'
            ) : (
              'Sin validar'
            )}
          </button>
        );
      },
    },
  ];

  return (
    <DataTable<Company>
      actionsBone={{ icons: 2 }}
      columns={columns}
      data={companies}
      loading={loading}
      loadingMessage="Cargando empresas..."
      emptyMessage="No se encontraron empresas"
      keyExtractor={(company) => company.id}
      className="company-table-container"
      renderActions={(company) => (
        <>
          <button
            className="action-btn edit-btn"
            onClick={() => onEdit(company)}
            title="Editar"
          >
            <IoPencilOutline aria-hidden />
          </button>
          <AdminOnly>
            <button
              className="action-btn delete-btn"
              onClick={() => onDelete(company.id)}
              title="Eliminar"
            >
              <IoTrashOutline aria-hidden />
            </button>
          </AdminOnly>
        </>
      )}
    />
  );
}
