/** Mientras carga una lista: filas grises en su lugar. El mensaje es para lectores de pantalla. */
import './LoadingSpinner.css';

const WIDTHS = ['62%', '48%', '70%', '54%', '66%'];

export function LoadingSpinner({ message = 'Cargando…' }: { message?: string }) {
  return (
    <div className="loading-container vk-shine" role="status">
      <span className="vk-hidden">{message}</span>
      {WIDTHS.map((width) => <div key={width}><i className="vk-bone" style={{ width }} /><i className="vk-bone" /></div>)}
    </div>
  );
}
