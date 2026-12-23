import { Component, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { PanelPage } from '../panel/PanelPage';
import { Bone, Skeleton } from '../panel/Skeleton';
import { Button } from '../ui/Button';
import './PageFallback.css';

/** Mientras se baja una pantalla: solo el título en gris, porque todavía no se sabe qué forma tiene. */
export function PageLoading() {
  return (
    <PanelPage>
      <div className="page-loading"><Skeleton><h1><Bone width="min(240px, 60%)" /></h1></Skeleton></div>
    </PanelPage>
  );
}

class Boundary extends Component<{ path: string; children: ReactNode }, { failedAt: string | null }> {
  state = { failedAt: null as string | null };

  static getDerivedStateFromError() {
    return { failedAt: '' };
  }

  componentDidCatch() {
    this.setState({ failedAt: this.props.path });
  }

  componentDidUpdate() {
    // Al ir a otra pantalla (con la flecha de atrás, por ejemplo) se prueba de nuevo.
    if (this.state.failedAt && this.state.failedAt !== this.props.path) this.setState({ failedAt: null });
  }

  render() {
    if (this.state.failedAt === null) return this.props.children;
    return (
      <main className="page-error" role="alert">
        <h1>No se pudo cargar esta pantalla</h1>
        <p>Recargá la página. Si sigue igual, revisá la conexión y probá de nuevo en un rato.</p>
        <div>
          <Button onClick={() => window.location.reload()}>Recargar</Button>
          <Button variant="neutral" onClick={() => window.location.assign('/dashboard')}>Ir al inicio</Button>
        </div>
      </main>
    );
  }
}

/** Si una pantalla falla, lo dice y ofrece recargar. Sin esto React borra todo y queda en blanco. */
export function PageErrorBoundary({ children }: { children: ReactNode }) {
  return <Boundary path={useLocation().pathname}>{children}</Boundary>;
}
