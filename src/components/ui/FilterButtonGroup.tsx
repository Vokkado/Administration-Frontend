/**
 * Un filtro de los que van arriba de una lista: botones si son pocas opciones; si son muchas, una lista desplegable.
 */
import { useId } from 'react';
import './FilterButtonGroup.css';

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterButtonGroupProps {
  label?: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
}

const MAX_BUTTONS = 4;

export function FilterButtonGroup({ label, options, value, onChange }: FilterButtonGroupProps) {
  const id = useId();
  return (
    <div className="filter-button-group">
      {label && <label className="filter-group-label" htmlFor={options.length > MAX_BUTTONS ? id : undefined}>{label}</label>}
      {options.length > MAX_BUTTONS ? (
        <select id={id} className="filter-select" value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : (
        <div className="filter-buttons" role="group" aria-label={label}>
          {options.map((option) => (
            <button key={option.value} type="button" className={`filter-btn${value === option.value ? ' active' : ''}`} aria-pressed={value === option.value}
              onClick={() => onChange(option.value)}>
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
