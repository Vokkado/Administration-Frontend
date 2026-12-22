/** Tarjeta del inicio: ícono y nombre. Toda la tarjeta es el link; la descripción va como ayuda y para lectores de pantalla. */
import { Link } from 'react-router-dom';
import type { IconType } from 'react-icons';
import './DashboardTile.css';

export interface DashboardTileProps {
  title: string;
  description: string;
  to: string;
  icon: IconType;
  /** Versión rellena del ícono, para cuando se pasa el mouse. */
  iconActive: IconType;
}

export function DashboardTile({ title, description, to, icon: Icon, iconActive: IconActive }: DashboardTileProps) {
  return (
    <Link to={to} className="dashboard-tile" title={description}>
      <span className="vk-icon" aria-hidden="true"><Icon /><IconActive /></span>
      <span className="dashboard-tile-title">{title}</span>
      <span className="vk-hidden">{description}</span>
    </Link>
  );
}
