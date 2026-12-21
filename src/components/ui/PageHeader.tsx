/**
 * Componente PageHeader
 * Header reutilizable para todas las páginas CRUD con breadcrumb,
 * título, descripción, contador y acciones
 */

import { useNavigate } from 'react-router-dom';
import { usePanelNavigation } from '../../hooks/usePanelNavigation';
import { sectionHref } from '../../config/panelSections';
import './PageHeader.css';

export interface BreadcrumbItem {
  label: string;
  /** Ruta a la que navega. */
  to?: string;
  /** Alternativa a `to` para niveles que no son una ruta (por ejemplo, volver a una pestaña). */
  onClick?: () => void;
  // Sin `to` ni `onClick` es texto: el último es la página actual; uno del medio, un nivel sin pantalla propia (el grupo).
}

export interface CountBadge {
  value: number;
  label: string;
  labelSingular?: string;
  className?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  count?: number;
  countLabel?: string;
  countLabelSingular?: string;
  extraCounts?: CountBadge[];
  actions?: React.ReactNode;
  /** Contenido entre el breadcrumb y el título (por ejemplo, las pestañas de la página). */
  aboveTitle?: React.ReactNode;
  /** Destino del primer item del breadcrumb si la pantalla no está en las secciones del panel. */
  backTo?: string;
  /**
   * Ruta completa a mostrar. Por defecto: pestaña / grupo / {title} (General / Catálogo / Productos), según
   * config/panelSections.ts. Si el primer item va a /dashboard, se reemplaza por pestaña / grupo.
   */
  breadcrumb?: BreadcrumbItem[];
}

export function PageHeader({
  title,
  description,
  count,
  countLabel = 'registros',
  countLabelSingular,
  extraCounts,
  actions,
  aboveTitle,
  backTo = '/dashboard',
  breadcrumb,
}: PageHeaderProps) {
  const navigate = useNavigate();
  const { location } = usePanelNavigation();
  const singular = countLabelSingular || countLabel.replace(/s$/, '');

  // Dónde está la pantalla en el panel (2026-12-18): la pestaña lleva al inicio en esa pestaña; el grupo es solo texto.
  const start: BreadcrumbItem[] = location
    ? [{ label: location.section.label, to: sectionHref(location.section.key) }, { label: location.group.name }]
    : [{ label: 'Inicio', to: backTo }];
  const trail: BreadcrumbItem[] = breadcrumb
    ? breadcrumb[0]?.to === '/dashboard' ? [...start, ...breadcrumb.slice(1)] : breadcrumb
    : [...start, { label: title }];

  return (
    <div className="page-header">
      <div className="page-header-info">
        <nav className="page-breadcrumb" aria-label="Ruta de navegación">
          {trail.map((item, i) => (
            <span key={`${item.label}-${i}`} className="page-breadcrumb-item">
              {i > 0 && <span className="page-breadcrumb-sep" aria-hidden>/</span>}
              {item.to || item.onClick ? (
                <button
                  type="button"
                  className="page-breadcrumb-link"
                  onClick={() => (item.onClick ? item.onClick() : navigate(item.to!))}
                >
                  {item.label}
                </button>
              ) : i === trail.length - 1 ? (
                <span className="page-breadcrumb-current" aria-current="page">{item.label}</span>
              ) : (
                <span className="page-breadcrumb-text">{item.label}</span>
              )}
            </span>
          ))}
        </nav>
        {aboveTitle}
        <h2>{title}</h2>
        {(description || count !== undefined || extraCounts) && (
          <div className="page-header-row">
            {description && <p>{description}</p>}
            {count !== undefined && (
              <div className="header-count">
                <span className="count-number">{count}</span>
                <span className="count-label">
                  {count === 1 ? singular : countLabel}
                </span>
              </div>
            )}
            {extraCounts?.map((badge, i) => (
              <div key={i} className={`header-count ${badge.className || ''}`}>
                <span className="count-number">{badge.value}</span>
                <span className="count-label">
                  {badge.value === 1
                    ? (badge.labelSingular || badge.label.replace(/s$/, ''))
                    : badge.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}
