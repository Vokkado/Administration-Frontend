/**
 * Sellos de asociación del envase (ACELU, ADU, sin gluten…), 2026-11-29. El usuario los marca al cargar el producto
 * y saca una foto; acá se ven la foto y los sellos marcados para confirmarlos o corregirlos. Lo confirmado se guarda
 * con "Guardar" (sealIds) y queda validado al validar el producto.
 */
import { useEffect, useState } from 'react';
import { apiService } from '../../services/api.service';

export interface CatalogSeal { id: string; code: string; name: string; isActive?: boolean }

interface Props {
  /** Ids marcados ahora (lo guardado o lo que marcó el usuario). */
  value: string[];
  onChange: (ids: string[]) => void;
  /** Foto de los sellos que sacó el usuario (puede no existir). */
  photoUrl: string | null;
  /** Lo que marcó el usuario al cargar (para mostrarlo aunque se cambie). */
  userMarked: { name: string; source: string; isInspected: boolean }[];
}

export function AssociationSealsPanel({ value, onChange, photoUrl, userMarked }: Props) {
  const [catalog, setCatalog] = useState<CatalogSeal[]>([]);
  const [photoOk, setPhotoOk] = useState(true);

  useEffect(() => {
    apiService.get<any>('/seals/all')
      .then((res) => setCatalog((res.data ?? []).filter((s: CatalogSeal) => s.isActive !== false || value.includes(s.id))))
      .catch(() => setCatalog([]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const fromUser = userMarked.filter((s) => s.source === 'user');

  return (
    <div>
      {fromUser.length > 0 && (
        <p className="form-hint" style={{ marginTop: 0 }}>
          El usuario marcó: <strong>{fromUser.map((s) => s.name).join(', ')}</strong>. Confirmalos con la foto.
        </p>
      )}
      {photoUrl && photoOk && (
        <a href={photoUrl} target="_blank" rel="noreferrer" title="Abrir la foto de los sellos">
          <img
            src={photoUrl}
            alt="Foto de los sellos que sacó el usuario"
            onError={() => setPhotoOk(false)}
            style={{ maxWidth: 220, maxHeight: 220, borderRadius: 12, border: '1px solid var(--vk-line)', display: 'block', marginBottom: 10 }}
          />
        </a>
      )}
      {catalog.length === 0 ? (
        <div className="form-hint">No se pudo cargar el catálogo de sellos.</div>
      ) : (
        <div className="vw-checks" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {catalog.map((s) => (
            <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, border: '1px solid var(--vk-line)', borderRadius: 12, padding: '4px 10px', cursor: 'pointer', background: value.includes(s.id) ? 'var(--vk-idle)' : 'var(--color-surface)' }}>
              <input type="checkbox" checked={value.includes(s.id)} onChange={() => toggle(s.id)} />
              {s.name}
            </label>
          ))}
        </div>
      )}
      <div className="form-hint" style={{ marginTop: 6 }}>Solo los que se ven en el envase. Se guardan con "Guardar" y quedan validados al validar.</div>
    </div>
  );
}
