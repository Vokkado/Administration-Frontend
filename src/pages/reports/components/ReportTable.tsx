/**
 * Tabla de Reportes (Admin)
 */

import { DataTable, Button } from '../../../components/ui';
import type { DataTableColumn } from '../../../components/ui';
import type { AdminReportListItem } from '../types';
import { REPORT_STATUS_LABELS, REPORT_TYPE_LABELS } from '../types';

interface ReportTableProps {
  items: AdminReportListItem[];
  loading: boolean;
  onView: (id: string) => void;
}

const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case 'NEW':
      return 'badge-pending';
    case 'PENDING':
      return 'badge-pending';
    case 'IN_REVIEW':
      return 'badge-pending';
    case 'APPROVED':
      return '';
    case 'REJECTED':
      return 'tone-red';
    default:
      return '';
  }
};

const columns: DataTableColumn<AdminReportListItem>[] = [
  {
    key: 'createdAt',
    header: 'Fecha',
    bone: '16 ago 2026, 11:50',
    render: (r) => <span className="td-nowrap">{formatDateTime(r.createdAt)}</span>,
  },
  {
    key: 'type',
    header: 'Tipo',
    bone: 'Producto desactualizado',
    render: (r) => REPORT_TYPE_LABELS[r.type],
  },
  {
    key: 'status',
    header: 'Estado',
    bone: { badge: 'Pendiente' },
    render: (r) => (
      <span className={`badge td-nowrap ${getStatusBadgeClass(r.status)}`}>
        {REPORT_STATUS_LABELS[r.status]}
      </span>
    ),
  },
  {
    key: 'userEmail',
    header: 'Usuario',
    bone: 'correo@ejemplo.com',
    hideOnMobile: true,
    render: (r) => (
      <span className={r.userEmail ? '' : 'text-muted'}>
        {r.userEmail || '—'}
      </span>
    ),
  },
  {
    key: 'description',
    header: 'Resumen',
    bone: 'Al escanear un producto, a veces queda en blanco la pantalla',
    hideOnMobile: true,
    render: (r) => <span className="td-long">{r.type === 'OUTDATED_PRODUCT' || r.type === 'WRONG_ANALYSIS' ? `Producto: ${r.productName || r.productId || '—'} — ${r.description}` : r.description}</span>,
  },
];

export function ReportTable({ items, loading, onView }: ReportTableProps) {
  return (
    <DataTable<AdminReportListItem>
      actionsBone={{ buttons: ['Ver'] }}
      columns={columns}
      data={items}
      loading={loading}
      loadingMessage="Cargando reportes..."
      emptyMessage="No se encontraron reportes"
      keyExtractor={(r) => r.id}
      actionsHeader=""
      renderActions={(r) => (
        <Button variant="outline" size="small" onClick={() => onView(r.id)}>
          Ver
        </Button>
      )}
    />
  );
}
