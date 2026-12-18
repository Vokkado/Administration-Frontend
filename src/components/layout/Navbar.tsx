/**
 * Header del panel (rediseño 2026-12-18): logo, las pestañas de secciones (en todas las pantallas, marcan dónde
 * estás) y un solo botón de cuenta que abre email, rol, Mis sesiones y Cerrar sesión.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IoChevronDown, IoDesktopOutline, IoLogOutOutline } from 'react-icons/io5';
import { useAuthContext } from '../../contexts/AuthContext';
import { usePanelNavigation } from '../../hooks/usePanelNavigation';
import { sectionHref } from '../../config/panelSections';
import { ROLE_LABELS } from '../../modules/auth/types';
import vokkadoIcon from '../../../assets/images/icon.png';
import './Navbar.css';

/** Dos letras para el avatar: de las primeras palabras del nombre o, si no hay nombre, del email. */
function initialsOf(name: string | null | undefined, email: string | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (email ?? '?').slice(0, 2).toUpperCase();
}

export function Navbar() {
  const { user, signOut } = useAuthContext();
  const navigate = useNavigate();
  const { sections, active, onDashboard } = usePanelNavigation();
  const [menuOpen, setMenuOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const rolesLabel = user?.roles?.length
    ? user.roles.map((role) => ROLE_LABELS[role] || role).join(', ')
    : 'Sin rol';

  // Con el menú abierto: se cierra al tocar afuera o con Escape (y el foco vuelve al botón).
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-content">
        <Link to="/dashboard" className="navbar-brand" aria-label="Vokkado, ir al inicio">
          <img src={vokkadoIcon} alt="" className="navbar-logo" />
          <span className="navbar-brand-name">Vokkado</span>
        </Link>

        {sections.length > 1 && (
          <nav className="navbar-tabs" aria-label="Secciones del panel">
            {sections.map((section) => {
              const isActive = active?.key === section.key;
              return (
                <Link
                  key={section.key}
                  to={sectionHref(section.key)}
                  // En el inicio cambiar de pestaña no suma pasos al "atrás" del navegador.
                  replace={onDashboard}
                  className={isActive ? 'navbar-tab navbar-tab--active' : 'navbar-tab'}
                  aria-current={isActive ? (onDashboard ? 'page' : 'location') : undefined}
                >
                  {section.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="navbar-account" ref={accountRef}>
          <button
            ref={buttonRef}
            type="button"
            className="navbar-account-button"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={`Cuenta: ${user?.email ?? ''}`}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="navbar-avatar" aria-hidden="true">{initialsOf(user?.name, user?.email)}</span>
            <span className="navbar-account-role">{rolesLabel}</span>
            <IoChevronDown className="navbar-account-chevron" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div id={menuId} className="navbar-menu">
              <div className="navbar-menu-header">
                <p className="navbar-menu-email">{user?.email ?? 'Cargando...'}</p>
                <p className="navbar-menu-role">{rolesLabel}</p>
              </div>
              <Link to="/sessions" className="navbar-menu-item" onClick={() => setMenuOpen(false)}>
                <IoDesktopOutline className="navbar-menu-icon" aria-hidden="true" />
                Mis sesiones
              </Link>
              <button type="button" className="navbar-menu-item" onClick={handleSignOut}>
                <IoLogOutOutline className="navbar-menu-icon navbar-menu-icon--exit" aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
