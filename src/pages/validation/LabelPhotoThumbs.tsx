/**
 * Columna "Fotos" de la cola: si el producto tiene cada foto de la etiqueta (portada, ingredientes,
 * tabla y sellos). Tilde verde = está; punteado naranja con + = falta; tachado = el envase no trae
 * esa parte; "?" = nunca se revisó. Los sellos sin foto van apagados: muchos envases no tienen.
 * No carga las fotos: solo muestra si están.
 */
import type { QueueLabelPhoto, QueueLabelPhotos } from '../../services/validation.service';
import { LABEL_PHOTO_PARTS } from './labelPhotoParts';
import './LabelPhotoThumbs.css';

function describe(label: string, photo: QueueLabelPhoto): string {
  switch (photo.state) {
    case 'ok': return photo.at ? `${label}: tiene, sacada el ${new Date(photo.at).toLocaleString('es-UY')}` : `${label}: tiene (imagen del producto)`;
    case 'missing': return `${label}: falta la foto`;
    case 'skipped': return `${label}: el envase no trae`;
    case 'none': return `${label}: no hay foto (no siempre hace falta)`;
    default: return `${label}: sin revisar todavía`;
  }
}

const ICON_PATH: Partial<Record<QueueLabelPhoto['state'], string>> = {
  ok: 'M5 12.5l4.5 4.5L19 7.5',
  missing: 'M12 5v14M5 12h14',
  skipped: 'M5 19L19 5',
};

export function LabelPhotoThumbs({ photos }: { photos?: QueueLabelPhotos }) {
  if (!photos) return <span className="lpt-empty">—</span>;
  return (
    <div className="lpt">
      {LABEL_PHOTO_PARTS.map(({ key, label, short }) => {
        const photo = photos[key];
        const text = describe(label, photo);
        const path = ICON_PATH[photo.state];
        return (
          <span key={key} className="lpt-item" title={text}>
            <span className={`lpt-thumb lpt-${photo.state}`} role="img" aria-label={text}>
              {path && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth={photo.state === 'missing' ? 2.4 : 2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={path} />
                </svg>
              )}
              {photo.state === 'unknown' && '?'}
            </span>
            <span className={`lpt-label${photo.state === 'none' ? ' lpt-label-muted' : ''}`}>{short}</span>
          </span>
        );
      })}
    </div>
  );
}
