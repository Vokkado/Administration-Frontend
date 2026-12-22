import { useState, type ChangeEvent } from 'react';
import { IoChevronDown } from 'react-icons/io5';
import { Drawer, number } from '../../../components/panel';
import { StatisticsService, type Badge } from '../../../services/statistics.service';
import { Avocado } from './Avocado';
import { FAMILIES, LEVELS, levelOf, shortName } from './badges';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX = 4 * 1024 * 1024;

const readFile = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
  reader.readAsDataURL(file);
});
const messageOf = (e: unknown, fallback: string) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

/** Los niveles van de menos a más: cada uno pide más que el de abajo y menos que el de arriba. */
function thresholdError(text: string, badge: Badge, family: Badge[]) {
  const n = Number(text);
  if (!Number.isInteger(n) || n < 1) return 'Poné un número entero, de 1 para arriba.';
  const level = levelOf(badge.tier);
  const lower = family.filter((b) => levelOf(b.tier) < level).sort((a, b) => b.threshold - a.threshold)[0];
  const higher = family.filter((b) => levelOf(b.tier) > level).sort((a, b) => a.threshold - b.threshold)[0];
  if (lower && n <= lower.threshold) return `Tiene que ser más que ${shortName(lower)}, que pide ${number(lower.threshold)}.`;
  if (higher && n >= higher.threshold) return `Tiene que ser menos que ${shortName(higher)}, que pide ${number(higher.threshold)}.`;
  return null;
}

/** values: cuánto lleva cada persona en esta familia. */
export function BadgeDrawer({ badge, family, values, onClose, onSaved }: {
  badge: Badge; family: Badge[]; values: number[]; onClose: () => void; onSaved: () => void;
}) {
  const [name, setName] = useState(badge.name);
  const [threshold, setThreshold] = useState(String(badge.threshold));
  const [iconUrl, setIconUrl] = useState(badge.iconUrl);
  const [isActive, setIsActive] = useState(badge.isActive);
  const [busy, setBusy] = useState<'photo' | 'save' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { what, many } = FAMILIES[badge.metric];
  const invalid = thresholdError(threshold, badge, family);
  const reached = values.filter((v) => v >= Number(threshold)).length;

  const pickPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setError('La foto tiene que ser JPG, PNG o WEBP.');
    if (file.size > PHOTO_MAX) return setError('La foto pesa más de 4 MB.');
    setBusy('photo');
    setError(null);
    try {
      setIconUrl(await StatisticsService.uploadBadgeImage(await readFile(file), file.type));
    } catch (err) {
      setError(messageOf(err, 'No se pudo subir la foto. Probá de nuevo.'));
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    setBusy('save');
    setError(null);
    try {
      await StatisticsService.updateBadge(badge.id, { name: name.trim(), threshold: Number(threshold), iconUrl, isActive });
      onSaved();
    } catch (err) {
      setError(messageOf(err, 'No se pudo guardar la insignia. Probá de nuevo.'));
      setBusy(null);
    }
  };

  return (
    <Drawer label={badge.name} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <h2>{badge.name}</h2>
        <p className="vk-sub">{what} · nivel {levelOf(badge.tier) + 1} de {LEVELS.length}</p>
        <div className="vk-badge-big"><Avocado tier={badge.tier} size={104} photo={iconUrl} /></div>

        <div className="vk-fields">
          <label>Nombre<input className="vk-input" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></label>
          <label>Se gana con
            <span className="vk-unit">
              <input className="vk-input" type="number" min={1} inputMode="numeric" value={threshold} aria-invalid={!!invalid} onChange={(e) => setThreshold(e.target.value)} />
              <span>{many}</span>
            </span>
          </label>
        </div>
        <div aria-live="polite">
          {invalid ? <p className="vk-wrong">{invalid}</p> : (
            <p className="vk-effect"><b>{number(reached)}</b><span>{reached === 1 ? 'persona llega' : 'personas llegan'} hoy a esa cantidad</span></p>
          )}
        </div>

        <label className="vk-switch">
          <span><b>Visible en la app</b><span className="vk-sub">Si la apagás, quien ya la ganó no la pierde</span></span>
          <input type="checkbox" role="switch" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
        </label>

        <details className="vk-details vk-photo-option" open={!!badge.iconUrl}>
          <summary><b className="vk-grow">Usar una foto en vez de la palta</b><IoChevronDown className="vk-caret" aria-hidden /></summary>
          <p className="vk-sub">JPG, PNG o WEBP de hasta 4 MB. Sin foto se ve la palta del nivel.</p>
          <div className="vk-actions">
            <label className="vk-button">
              {busy === 'photo' ? 'Subiendo…' : iconUrl ? 'Cambiar foto' : 'Subir foto'}
              <input type="file" accept={PHOTO_TYPES.join(',')} disabled={busy !== null} onChange={(e) => void pickPhoto(e)} />
            </label>
            {iconUrl && <button type="button" className="vk-button" disabled={busy !== null} onClick={() => setIconUrl(null)}>Volver a la palta</button>}
          </div>
        </details>

        {error && <p className="vk-wrong" role="alert">{error}</p>}
        <div className="vk-actions">
          <button type="button" className="vk-button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="vk-button main" disabled={busy !== null || !!invalid || !name.trim()}>{busy === 'save' ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Drawer>
  );
}
