/**
 * AdminLayout - Layout wrapper for all admin pages.
 * Provides consistent Navbar + main content structure; optionally the way back (PanelBreadcrumb).
 */
import { Navbar } from './Navbar';
import { PanelBreadcrumb } from './PanelBreadcrumb';
import './AdminLayout.css';

interface AdminLayoutProps {
  className?: string;
  /**
   * Muestra arriba el camino de vuelta (General > Catálogo > …). Para pantallas sin PageHeader: el PageHeader ya
   * lo trae en su breadcrumb.
   */
  breadcrumb?: boolean;
  children: React.ReactNode;
}

export function AdminLayout({ className, breadcrumb = false, children }: AdminLayoutProps) {
  return (
    <div className={className ? `admin-layout ${className}` : 'admin-layout'}>
      <Navbar />
      <main className="admin-main">
        {breadcrumb && <PanelBreadcrumb />}
        {children}
      </main>
    </div>
  );
}
