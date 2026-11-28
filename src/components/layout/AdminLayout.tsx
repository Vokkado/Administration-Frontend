/**
 * AdminLayout - Layout wrapper for all admin pages.
 * Provides consistent Navbar + main content structure.
 */
import { Navbar } from './Navbar';
import './AdminLayout.css';

interface AdminLayoutProps {
  className?: string;
  /** Contenido de la página en la barra de arriba, entre el logo y el usuario (p. ej. las pestañas del dashboard). */
  headerContent?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminLayout({ className, headerContent, children }: AdminLayoutProps) {
  return (
    <div className={className ? `admin-layout ${className}` : 'admin-layout'}>
      <Navbar center={headerContent} />
      <main className="admin-main">{children}</main>
    </div>
  );
}
