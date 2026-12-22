import { IoMoonOutline, IoSunnyOutline } from 'react-icons/io5';
import { useTheme } from '../../theme/useTheme';
import './ThemeToggle.css';

/** Alterna entre modo claro y oscuro. Muestra a cuál se pasa. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const label = theme === 'dark' ? 'Pasar a modo claro' : 'Pasar a modo oscuro';
  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={label} title={label}>
      {theme === 'dark' ? <IoSunnyOutline aria-hidden="true" /> : <IoMoonOutline aria-hidden="true" />}
    </button>
  );
}
