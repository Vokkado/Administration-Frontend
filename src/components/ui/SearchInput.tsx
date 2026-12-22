/** Buscador, con la lupa adentro. */
import { IoSearchOutline } from 'react-icons/io5';
import './SearchInput.css';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}

export function SearchInput({ value, onChange, placeholder = 'Buscar…', maxLength = 200 }: SearchInputProps) {
  return (
    <div className="search-input-wrapper">
      <IoSearchOutline aria-hidden />
      <input
        type="text"
        className="search-input"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
      />
    </div>
  );
}
