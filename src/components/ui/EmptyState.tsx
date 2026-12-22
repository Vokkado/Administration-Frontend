/** Lista vacía: qué pasó y, si suma, qué hacer. */
import './EmptyState.css';

interface EmptyStateProps {
  title?: string;
  message?: string;
}

export function EmptyState({ title = 'No se encontraron resultados', message = 'Probá con otra búsqueda o cambiá los filtros.' }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <b>{title}</b>
      {message && <p>{message}</p>}
    </div>
  );
}
