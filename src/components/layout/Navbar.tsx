/**
 * Navbar Component - Barra de navegación reutilizable
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../contexts/AuthContext';
import { Button } from '../ui';
import { ROLE_LABELS } from '../../modules/auth/types';
import vokkadoIcon from '../../../assets/images/icon.png';
import './Navbar.css';

interface NavbarProps {
  /** Contenido de la página a la derecha de "Vokkado" (en celular, en una segunda fila). */
  center?: React.ReactNode;
}

/**
 * Por debajo de este ancho el email, el rol y los botones van al menú de la hamburguesa. Con contenido
 * de la página en el header (las pestañas del dashboard) hace falta más lugar para tenerlos a la vista.
 */
const COMPACT_BELOW_PX = 1024;
const COMPACT_BELOW_WITH_CENTER_PX = 1440;

function useMatchesMedia(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}

export function Navbar({ center }: NavbarProps) {
  const { user, signOut } = useAuthContext();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const compact = useMatchesMedia(`(max-width: ${(center ? COMPACT_BELOW_WITH_CENTER_PX : COMPACT_BELOW_PX) - 1}px)`);
  const rolesLabel = user?.roles?.length
    ? user.roles.map((role) => ROLE_LABELS[role] || role).join(', ')
    : 'Sin rol';

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    navigate('/login');
  };

  const handleBrandClick = () => {
    navigate('/dashboard');
  };

  return (
    <nav className={compact ? 'navbar navbar--compact' : 'navbar'}>
      <div className={center ? 'navbar-content navbar-content--with-center' : 'navbar-content'}>
        <div className="navbar-brand" onClick={handleBrandClick}>
          <img src={vokkadoIcon} alt="Vokkado" className="navbar-logo" />
          <h1>Vokkado</h1>
        </div>

        {center && <div className="navbar-center">{center}</div>}

        {/* Hamburguesa: solo en modo compacto */}
        <button
          className="navbar-hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menú"
          type="button"
        >
          <span className={`hamburger-line ${menuOpen ? 'open' : ''}`} />
          <span className={`hamburger-line ${menuOpen ? 'open' : ''}`} />
          <span className={`hamburger-line ${menuOpen ? 'open' : ''}`} />
        </button>

        {/* A la vista; en modo compacto, en el desplegable de la hamburguesa */}
        <div className={`navbar-user ${menuOpen ? 'navbar-user--open' : ''}`}>
          <div className="user-badge">
            <span className="user-email" title={user?.email}>{user?.email || 'Cargando...'}</span>
          </div>
          <div className="user-badge">
            <span className="user-email" title={'Rol: ' + rolesLabel}>Rol: {rolesLabel}</span>
          </div>
          <Button
            variant="outline"
            size="small"
            onClick={() => {
              setMenuOpen(false);
              navigate('/sessions');
            }}
          >
            Mis sesiones
          </Button>
          <Button variant="outline" size="small" onClick={handleSignOut}>
            Cerrar Sesión
          </Button>
        </div>
      </div>

      {/* Overlay to close menu on tap outside */}
      {menuOpen && (
        <div className="navbar-overlay" onClick={() => setMenuOpen(false)} />
      )}
    </nav>
  );
}
