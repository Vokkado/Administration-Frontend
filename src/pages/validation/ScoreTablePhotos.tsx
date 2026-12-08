import { useState } from 'react';
import { Button, ImageLightbox } from '../../components/ui';
import { ScorePhotosService, type ScorePhotoLite, type ScorePhotoPart } from '../../services/score-photos.service';
import { getApiMessage } from '../../services/apiError';

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString('es-UY', { dateStyle: 'short', timeStyle: 'short' }) : '');

/** Nombre de cada foto ('score' = la de tabla por puntaje aproximado). */
const PART_LABEL: Record<ScorePhotoPart, string> = {
  score: 'Tabla nutricional',
  nutrition: 'Tabla nutricional',
  ingredients: 'Ingredientes',
  cover: 'Portada',
};
const partOf = (p: ScorePhotoLite): ScorePhotoPart => p.part ?? 'score';

/**
 * Fotos que mandó un usuario y esperan revisión:
 * - de la tabla nutricional, porque el puntaje de este producto quedó aproximado (le faltaba información);
 * - del envase (portada, ingredientes, tabla) que se pidieron con "falta información" a un producto YA VALIDADO:
 *   llegan sin tocar sus datos (no se leen con IA) y se comparan acá con lo cargado.
 * Se corrigen los datos acá mismo; al validar el producto quedan revisadas solas. Si el producto ya estaba validado y
 * solo se corrigió lo necesario (o estaba bien), se pueden marcar a mano.
 */
export function ScoreTablePhotos({ photos, onChanged }: { photos: ScorePhotoLite[]; onChanged: () => void }) {
  const [viewing, setViewing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = photos.filter((p) => !p.reviewedAt);
  const shown = pending.length ? pending : photos.slice(0, 1);
  const images = shown.filter((p) => p.imageUrl).map((p) => ({ src: p.imageUrl as string, alt: PART_LABEL[partOf(p)] }));
  // Fotos pedidas a un validado ("falta información"), no la de tabla del puntaje aproximado.
  const requested = shown.some((p) => partOf(p) !== 'score');

  const markAll = async () => {
    setBusy(true);
    setError('');
    try {
      await Promise.all(pending.map((p) => ScorePhotosService.markReviewed(p.id)));
      onChanged();
    } catch (e) {
      setError(getApiMessage(e, 'No se pudieron marcar las fotos'));
    } finally {
      setBusy(false);
    }
  };

  const title = requested
    ? (pending.length ? `Fotos nuevas que mandó un usuario${pending.length > 1 ? ` (${pending.length})` : ''}` : 'Fotos nuevas (ya revisadas)')
    : (pending.length ? `Foto de la tabla que mandó un usuario${pending.length > 1 ? ` (${pending.length})` : ''}` : 'Foto de la tabla (ya revisada)');
  const hint = !pending.length
    ? `Revisada el ${fmt(shown[0]?.reviewedAt ?? null)}`
    : requested
      ? 'Se pidieron con "Falta información" y no cambiaron nada del producto. Comparalas con lo cargado y corregí lo que no coincida: al validar, quedan revisadas.'
      : 'El puntaje quedó aproximado porque faltaban datos. Cargá la tabla y la porción desde la foto: al validar, queda revisada.';

  return (
    <div className={`vw-photo-panel vw-score-photos ${pending.length ? 'vw-score-photos--pending' : ''}`}>
      <div className="vw-score-photos-head">
        <strong>📷 {title}</strong>
        <span>{hint}</span>
      </div>
      <div className="vw-score-photos-grid">
        {shown.map((p, i) => (
          p.imageUrl
            ? (
              <button key={p.id} type="button" className="vw-score-photos-thumb" onClick={() => setViewing(i)} title="Ver la foto grande">
                <img src={p.imageUrl} alt={PART_LABEL[partOf(p)]} onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                <span>{requested ? `${PART_LABEL[partOf(p)]} · ` : ''}{fmt(p.createdAt)}</span>
              </button>
            )
            : <div key={p.id} className="vw-score-photos-thumb vw-score-photos-thumb--broken">El enlace venció: recargá el producto.</div>
        ))}
      </div>
      {pending.length > 0 && (
        <div className="vw-score-photos-actions">
          <Button variant="outline" size="small" onClick={markAll} disabled={busy}>
            {busy ? 'Marcando…' : requested ? 'Ya las revisé (sin validar de nuevo)' : 'Ya cargué los datos (sin validar de nuevo)'}
          </Button>
        </div>
      )}
      {error && <div className="vw-score-photos-error">{error}</div>}
      {viewing !== null && images.length > 0 && (
        <ImageLightbox images={images} index={Math.min(viewing, images.length - 1)} onIndexChange={setViewing} onClose={() => setViewing(null)} />
      )}
    </div>
  );
}
