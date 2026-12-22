/**
 * Encabezado de las pantallas de gestión: volver, título con el total, descripción y acciones (buscador, botones).
 * Mismo aspecto que PanelTop, el de las pantallas hechas con components/panel.
 */
import { Link } from 'react-router-dom';
import { IoChevronBack } from 'react-icons/io5';
import { usePanelBack } from '../../hooks/usePanelNavigation';
import './PageHeader.css';

interface PageHeaderProps {
  title: string;
  description?: string;
  count?: number;
  countLabel?: string;
  countLabelSingular?: string;
  actions?: React.ReactNode;
  /** Pestañas de la pantalla: van debajo del título. */
  tabs?: React.ReactNode;
}

export function PageHeader({ title, description, count, countLabel = 'registros', countLabelSingular, actions, tabs }: PageHeaderProps) {
  const back = usePanelBack();
  return (
    <header className="page-header">
      <Link className="vk-back" to={back}><IoChevronBack aria-hidden />Volver</Link>
      <div className="page-header-main">
        <div className="page-header-info">
          <h1>{title}</h1>
          {count !== undefined && (
            <span className="header-count">{count.toLocaleString('es-UY')} {count === 1 ? countLabelSingular ?? countLabel.replace(/s$/, '') : countLabel}</span>
          )}
        </div>
        {actions && <div className="page-header-actions">{actions}</div>}
      </div>
      {description && <p>{description}</p>}
      {tabs}
    </header>
  );
}
