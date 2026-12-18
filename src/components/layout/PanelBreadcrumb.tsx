/**
 * Camino de vuelta en las pantallas internas (2026-12-18): pestaña > grupo > pantalla, por ejemplo
 * General > Catálogo > Productos. La pestaña lleva al inicio en esa pestaña. En una pantalla de adentro
 * (/reports/123), el nombre de la pantalla lleva a su listado. No aparece en el inicio ni en pantallas
 * que no están en las secciones (Mis sesiones).
 */
import { Link } from 'react-router-dom';
import { usePanelNavigation } from '../../hooks/usePanelNavigation';
import { sectionHref } from '../../config/panelSections';

export function PanelBreadcrumb() {
  const { location } = usePanelNavigation();
  if (!location) return null;
  const { section, group, card, exact } = location;

  return (
    <nav className="panel-breadcrumb" aria-label="Ubicación">
      <ol>
        <li>
          <Link to={sectionHref(section.key)}>{section.label}</Link>
        </li>
        <li>{group.name}</li>
        <li>
          {exact ? <span aria-current="page">{card.title}</span> : <Link to={card.path}>{card.title}</Link>}
        </li>
      </ol>
    </nav>
  );
}
