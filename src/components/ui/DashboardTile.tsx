/**
 * Mosaico del inicio (rediseño 2026-12-17): ícono, nombre y, opcional, un contador arriba a la derecha.
 * Al pasar el mouse el ícono pasa a su versión rellena y el nombre se engrosa, sin mover nada.
 * Todo el mosaico es el link. La descripción va como tooltip y para lectores de pantalla.
 */
import { Link } from 'react-router-dom';
import type { IconType } from 'react-icons';
import './DashboardTile.css';

export interface DashboardTileProps {
  title: string;
  description: string;
  to: string;
  icon: IconType;
  /** Versión rellena del ícono, para el hover (mismo tamaño: no mueve nada). */
  iconActive: IconType;
  /** Cosas pendientes (en verde): solicitudes, productos por validar… No se muestra si es 0. */
  pending?: number;
  /** Un total de referencia (en marrón): productos, usuarios… */
  total?: number;
}

export function DashboardTile({ title, description, to, icon: Icon, iconActive: IconActive, pending, total }: DashboardTileProps) {
  return (
    <Link to={to} className="dashboard-tile" title={description}>
      <span className="dashboard-tile-icon-box" aria-hidden="true">
        <Icon className="dashboard-tile-icon dashboard-tile-icon-outline" />
        <IconActive className="dashboard-tile-icon dashboard-tile-icon-filled" />
      </span>
      <span className="dashboard-tile-title">{title}</span>
      <span className="dashboard-tile-desc">{description}</span>
      {pending ? (
        <span className="dashboard-tile-pending" aria-label={`${pending} pendientes`}>
          {pending}
        </span>
      ) : total !== undefined ? (
        <span className="dashboard-tile-total">{total.toLocaleString('es-AR')}</span>
      ) : null}
    </Link>
  );
}
