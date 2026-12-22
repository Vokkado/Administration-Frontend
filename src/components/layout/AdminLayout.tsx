/** Marco de todas las pantallas del panel: menú de arriba, fondo y estilos del diseño (components/panel/panel.css). */
import { Navbar } from './Navbar';
import '../panel/panel.css';
import './AdminLayout.css';

interface AdminLayoutProps {
  className?: string;
  children: React.ReactNode;
}

export function AdminLayout({ className, children }: AdminLayoutProps) {
  return (
    <div className={className ? `admin-layout vk-page ${className}` : 'admin-layout vk-page'}>
      <Navbar />
      <main className="admin-main">
        {children}
      </main>
    </div>
  );
}
