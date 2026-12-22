/**
 * Componente de filtros para valores nutricionales
 */
import { SearchInput, FilterButtonGroup } from '../../../components/ui';

interface NutritionFactFiltersProps {
  searchTerm: string;
  filterInspected: string;
  onSearchChange: (value: string) => void;
  onFilterInspectedChange: (value: string) => void;
}

const VALIDATION_OPTIONS = [
  { value: 'ALL', label: 'Todos' },
  { value: 'VALIDATED', label: 'Validados' },
  { value: 'NOT_VALIDATED', label: 'Sin validar' },
];

export function NutritionFactFilters({
  searchTerm,
  filterInspected,
  onSearchChange,
  onFilterInspectedChange,
}: NutritionFactFiltersProps) {
  return (
    <div className="filter-bar">
      <SearchInput
        value={searchTerm}
        onChange={onSearchChange}
        placeholder="Buscar por nombre..."
      />
      <FilterButtonGroup
        label="Validación"
        options={VALIDATION_OPTIONS}
        value={filterInspected}
        onChange={onFilterInspectedChange}
      />
    </div>
  );
}
