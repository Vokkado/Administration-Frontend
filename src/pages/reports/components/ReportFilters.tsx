/**
 * Filtros de Reportes (Admin)
 */

import type { AdminReportsFilters, ReportStatus } from '../types';
import { REPORT_STATUS_LABELS, REPORT_TYPE_LABELS } from '../types';
import { Button, FilterButtonGroup } from '../../../components/ui';

interface ReportFiltersProps {
  filters: AdminReportsFilters;
  onFiltersChange: (filters: AdminReportsFilters) => void;
}

export function ReportFilters({ filters, onFiltersChange }: ReportFiltersProps) {
  const typeOptions: Array<{ value: AdminReportsFilters['type']; label: string }> = [
    { value: 'ALL', label: 'Todos' },
    { value: 'BUG', label: REPORT_TYPE_LABELS.BUG },
    { value: 'MISSING_PRODUCT', label: REPORT_TYPE_LABELS.MISSING_PRODUCT },
    { value: 'OUTDATED_PRODUCT', label: REPORT_TYPE_LABELS.OUTDATED_PRODUCT },
    { value: 'WRONG_ANALYSIS', label: REPORT_TYPE_LABELS.WRONG_ANALYSIS },
    { value: 'DELETE_ACCOUNT', label: REPORT_TYPE_LABELS.DELETE_ACCOUNT },
    { value: 'SUGGESTION', label: REPORT_TYPE_LABELS.SUGGESTION },
  ];

  const statusOptions: Array<{ value: AdminReportsFilters['status']; label: string }> = [
    { value: 'ALL', label: 'Todos' },
    ...(['PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED'] as const).map((s) => ({
      value: s,
      label: REPORT_STATUS_LABELS[s as ReportStatus],
    })),
  ];

  return (
    <div className="filter-bar">
      <FilterButtonGroup label="Tipo" options={typeOptions} value={filters.type} onChange={(type) => onFiltersChange({ ...filters, type: type as AdminReportsFilters['type'] })} />
      <FilterButtonGroup label="Estado" options={statusOptions} value={filters.status} onChange={(status) => onFiltersChange({ ...filters, status: status as AdminReportsFilters['status'] })} />
      {(filters.type !== 'ALL' || filters.status !== 'ALL') && (
        <Button variant="neutral" onClick={() => onFiltersChange({ type: 'ALL', status: 'ALL' })}>Limpiar filtros</Button>
      )}
    </div>
  );
}
