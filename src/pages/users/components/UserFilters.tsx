/**
 * Componente de Filtros de Usuarios
 */
import type { UserFilters as UserFiltersType } from '../types';
import { SearchInput, FilterButtonGroup, Button } from '../../../components/ui';

interface UserFiltersProps {
  filters: UserFiltersType;
  onFiltersChange: (filters: UserFiltersType) => void;
}

const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'true', label: 'Activos' },
  { value: 'false', label: 'Inactivos' },
];

export function UserFilters({ filters, onFiltersChange }: UserFiltersProps) {
  const handleSearchChange = (value: string) => {
    onFiltersChange({ ...filters, search: value });
  };

  const handleActiveChange = (value: string) => {
    const active = value === '' ? null : value === 'true';
    onFiltersChange({ ...filters, active });
  };

  const handleLastAccessFromChange = (value: string) => {
    onFiltersChange({ ...filters, lastAccessFrom: value || undefined });
  };

  const handleLastAccessToChange = (value: string) => {
    onFiltersChange({ ...filters, lastAccessTo: value || undefined });
  };

  const handleClearFilters = () => {
    onFiltersChange({
      search: '',
      active: null,
      lastAccessFrom: undefined,
      lastAccessTo: undefined,
    });
  };

  const currentStatusValue = filters.active === null ? '' : String(filters.active);

  return (
    <div className="filter-bar">
      <SearchInput
        value={filters.search}
        onChange={handleSearchChange}
        placeholder="Buscar por nombre o correo electrónico..."
      />

      <FilterButtonGroup
        label="Estado"
        options={STATUS_OPTIONS}
        value={currentStatusValue}
        onChange={handleActiveChange}
      />
      <div className="filter-button-group">
        <label className="filter-group-label" htmlFor="last-access-from">Último acceso desde</label>
        <input type="date" id="last-access-from" className="filter-select" value={filters.lastAccessFrom || ''} onChange={(e) => handleLastAccessFromChange(e.target.value)} />
      </div>
      <div className="filter-button-group">
        <label className="filter-group-label" htmlFor="last-access-to">Hasta</label>
        <input type="date" id="last-access-to" className="filter-select" value={filters.lastAccessTo || ''} onChange={(e) => handleLastAccessToChange(e.target.value)} />
      </div>

      {(filters.search || filters.active !== null || filters.lastAccessFrom || filters.lastAccessTo) && (
        <Button variant="neutral" onClick={handleClearFilters}>Limpiar filtros</Button>
      )}
    </div>
  );
}
