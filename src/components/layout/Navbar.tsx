/**
 * Header del panel: logo, las pestañas de secciones (en todas las pantallas, marcan dónde estás), el buscador y el botón de la
 * cuenta: con qué rol se ve el panel (si tiene más de uno), Mis sesiones y Cerrar sesión.
 */
import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IoCheckmark, IoChevronDown, IoDesktopOutline, IoLogOutOutline, IoOpenOutline } from 'react-icons/io5';
import { useAuthContext } from '../../contexts/AuthContext';
import { usePanelNavigation } from '../../hooks/usePanelNavigation';
import { sectionHref } from '../../config/panelSections';
import { NUTRI_URL, ROLE_LABELS, ROLES } from '../../modules/auth/types';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Confirm } from '../panel/Confirm';
import { PanelSearch } from './PanelSearch';
import { usePopover } from '../panel/usePopover';
import vokkadoIcon from '../../../assets/images/logo.png';
import './Navbar.css';

/** Dos letras para el avatar: de las primeras palabras del nombre o, si no hay nombre, del email. */
function initialsOf(name: string | null | undefined, email: string | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (email ?? '?').slice(0, 2).toUpperCase();
}

const labelOf = (role: string) => ROLE_LABELS[role] ?? role;

function AccountMenu() {
  const { user, view, views, setView, signOut } = useAuthContext();
  const navigate = useNavigate();
  const { open, setOpen, box, button } = usePopover();
  const [leaving, setLeaving] = useState(false);
  const menuId = useId();

  // La nutricionista trabaja en su propia web: acá no tiene pantallas para mostrar.
  const isNutritionist = user?.roles.includes(ROLES.NUTRITIONIST) ?? false;
  const canChoose = views.length + (isNutritionist ? 1 : 0) > 1;
  const avatar = <span className="navbar-avatar" aria-hidden="true">{initialsOf(user?.name, user?.email)}</span>;

  const leave = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="navbar-account" ref={box}>
      <button ref={button} type="button" className="navbar-account-button" aria-expanded={open} aria-controls={menuId}
        aria-label={`Cuenta: ${user?.email ?? ''}`} onClick={() => setOpen(!open)}>
        {avatar}
        <span className="navbar-account-role">{view ? labelOf(view) : 'Sin rol'}</span>
        <IoChevronDown className="navbar-account-chevron" aria-hidden="true" />
      </button>

      {open && (
        <div id={menuId} className="navbar-menu">
          <div className="navbar-menu-header">
            {avatar}
            <div>
              {user?.name && <b>{user.name}</b>}
              <span>{user?.email}</span>
            </div>
          </div>

          {canChoose && (
            <div className="navbar-menu-group" role="group" aria-label="Ver como">
              <p>Ver como</p>
              {views.map((role) => (
                <button key={role} type="button" className="navbar-menu-item" aria-pressed={role === view} onClick={() => { setView(role); setOpen(false); }}>
                  <span>{labelOf(role)}</span>
                  {role === view && <IoCheckmark className="navbar-menu-check" aria-hidden="true" />}
                </button>
              ))}
              {isNutritionist && (
                <a className="navbar-menu-item" href={NUTRI_URL} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
                  <span>{labelOf(ROLES.NUTRITIONIST)}<small>Abre Vokkado Nutri</small></span>
                  <IoOpenOutline aria-hidden="true" />
                </a>
              )}
            </div>
          )}

          <div className="navbar-menu-group">
            <Link to="/sessions" className="navbar-menu-item" onClick={() => setOpen(false)}>
              <IoDesktopOutline aria-hidden="true" />Mis sesiones
            </Link>
            <button type="button" className="navbar-menu-item danger" onClick={() => { setOpen(false); setLeaving(true); }}>
              <IoLogOutOutline aria-hidden="true" />Cerrar sesión
            </button>
          </div>
        </div>
      )}

      {leaving && (
        <Confirm icon={IoLogOutOutline} title="¿Querés cerrar sesión?" action="Cerrar sesión" onConfirm={leave} onClose={() => { setLeaving(false); button.current?.focus(); }}>
          Para volver a entrar vas a tener que iniciar sesión de nuevo.
        </Confirm>
      )}
    </div>
  );
}

export function Navbar() {
  const { sections, active, onDashboard } = usePanelNavigation();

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

        <div className="navbar-actions">
          <PanelSearch />
          <ThemeToggle />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
