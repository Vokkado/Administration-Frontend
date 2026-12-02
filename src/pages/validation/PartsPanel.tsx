/**
 * Productos con partes (ej. "Nachos y salsa dip", "Yogur con corn flakes"): cada parte es un
 * producto oculto con sus propios ingredientes, alérgenos y tabla, que se edita con este mismo
 * wizard. El producto principal se arma solo con las partes (unión de listas y, con "una tabla
 * por parte", la tabla de la mezcla calculada con los gramos de cada parte).
 *
 * Va arriba de la lista de ingredientes del producto principal.
 */
import { useState } from 'react';
import { Button, ConfirmDialog, useToast } from '../../components/ui';
import { ValidationService, type ValidationDetail, type ProductPart, type PartsNutrition, type PartUnit } from '../../services/validation.service';
import { scoreColor } from '../../constants/scoreColors';

/** Cómo sale el puntaje según la tabla de las partes (va debajo de "Tabla:"). */
const MODE_HINT: Record<PartsNutrition, string> = {
  each: 'Cada parte tiene su puntaje; el del producto sale de la mezcla, pesando cada tabla por sus gramos (si el envase no los dice, por la porción de cada tabla).',
  one: 'Un solo puntaje: el de la tabla impresa, que ya es la mezcla.',
};

/** "120", "12,5" → número; vacío → null; texto inválido → undefined. */
function parseGrams(raw: string): number | null | undefined {
  const t = raw.trim();
  if (t === '') return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const errorText = (e: unknown, fallback: string) => {
  const m = (e as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
  return typeof m === 'string' && m ? m : fallback;
};

export function PartsPanel({ productId, detail, busy, setBusy, onChanged, onOpen }: {
  productId: string;
  detail: ValidationDetail;
  busy: boolean;
  setBusy: (b: boolean) => void;
  /** Recarga el detalle del producto (la unión de las partes cambia). */
  onChanged: () => Promise<void> | void;
  /** Abre la parte en este mismo wizard. */
  onOpen: (partId: string) => void;
}) {
  const toast = useToast();
  const parts = [...(detail.parts ?? [])].sort((a, b) => a.position - b.position);
  const hasParts = parts.length > 0;
  const mode: PartsNutrition = detail.product.partsNutrition ?? 'each';
  // Formulario para agregar una parte (abierto al pasar a "partes" sin ninguna, o con "Agregar parte").
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newUnit, setNewUnit] = useState<PartUnit>('g');
  const [newMode, setNewMode] = useState<PartsNutrition>(mode);
  const [notes, setNotes] = useState<string[]>([]);
  const [toDelete, setToDelete] = useState<ProductPart | null>(null);
  const [confirmSingle, setConfirmSingle] = useState(false);

  /** Corre una acción, muestra los avisos del backend y recarga. */
  const run = async (fn: () => Promise<string[] | void>, fallback: string) => {
    setBusy(true);
    try {
      const n = await fn();
      if (n) setNotes(n);
      await onChanged();
    } catch (e) {
      toast.error('No se pudo guardar', errorText(e, fallback));
    } finally { setBusy(false); }
  };

  const onStructure = (v: string) => {
    if (v === 'parts') { if (!hasParts) { setNewMode(mode); setAdding(true); } return; }
    if (hasParts) setConfirmSingle(true);
    else setAdding(false);
  };

  const onAdd = async () => {
    const name = newName.trim();
    const amount = parseGrams(newAmount);
    if (!name || amount === undefined) return;
    await run(async () => {
      const r = await ValidationService.createPart(productId, {
        name, amount, unit: newUnit, ...(hasParts ? {} : { nutrition: newMode }),
      });
      setAdding(false); setNewName(''); setNewAmount('');
      return r.notes;
    }, 'Revisá tu conexión e intentá de nuevo.');
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= parts.length) return;
    const ids = parts.map((p) => p.id);
    const [m] = ids.splice(from, 1);
    ids.splice(to, 0, m);
    void run(() => ValidationService.reorderParts(productId, ids), 'No se pudo cambiar el orden.');
  };

  const onDelete = async () => {
    const part = toDelete;
    setToDelete(null);
    if (part) await run(async () => (await ValidationService.deletePart(part.id)).notes, 'No se pudo borrar la parte.');
  };

  // Volver a "una sola parte": se borran de la última a la primera; lo de la primera queda en el producto.
  const onBackToSingle = async () => {
    setConfirmSingle(false);
    await run(async () => {
      let last: string[] = [];
      for (const part of [...parts].reverse()) last = (await ValidationService.deletePart(part.id)).notes;
      setAdding(false);
      return last;
    }, 'No se pudieron borrar todas las partes. Revisá cuáles quedaron.');
  };

  const addValid = !!newName.trim() && parseGrams(newAmount) !== undefined;

  return (
    <section className="vp-section vw-parts">
      <div className="vw-parts-line">
        <label>
          Este producto tiene{' '}
          <select className="input vw-parts-select" value={hasParts || adding ? 'parts' : 'single'} disabled={busy}
            onChange={(e) => onStructure(e.target.value)} aria-label="Partes del producto">
            <option value="single">una sola parte</option>
            <option value="parts">partes</option>
          </select>
        </label>
        {hasParts && (
          <label>
            Tabla:{' '}
            <select className="input vw-parts-select" value={mode} disabled={busy} aria-label="Tabla nutricional de las partes"
              onChange={(e) => run(() => ValidationService.setPartsMode(productId, e.target.value as PartsNutrition), 'No se pudo cambiar la tabla.')}>
              <option value="each">una por parte</option>
              <option value="one">una para la mezcla</option>
            </select>
          </label>
        )}
        {hasParts && !adding && (
          <Button variant="outline" size="small" onClick={() => { setNewName(''); setNewAmount(''); setAdding(true); }} disabled={busy}>
            + Agregar parte
          </Button>
        )}
      </div>

      {(hasParts || adding) && (
        <div className="vw-parts-body">
          {!hasParts && (
            <p className="vp-order-hint">
              Cuando la etiqueta separa los componentes (ej. "Nachos: …  Salsa: …"). La primera parte se queda con lo que ya está cargado en el producto.
            </p>
          )}
          <p className="vp-order-hint">{MODE_HINT[hasParts ? mode : newMode]}</p>

          {parts.map((part, idx) => (
            <PartRow key={`${part.id}:${part.name}:${part.amount}:${part.unit}`} part={part} index={idx} count={parts.length} busy={busy}
              showScore={mode === 'each'}
              onMove={(to) => move(idx, to)}
              onSave={(data) => run(async () => (await ValidationService.updatePart(part.id, data)).notes, 'No se pudo guardar la parte.')}
              onOpen={() => onOpen(part.id)}
              onDelete={() => setToDelete(part)} />
          ))}

          {adding && (
            <div className="vw-part-row vw-part-new">
              <input className="input vw-part-name" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus
                placeholder={hasParts ? 'Salsa' : 'Nachos'} aria-label="Nombre de la parte"
                onKeyDown={(e) => { if (e.key === 'Enter') void onAdd(); if (e.key === 'Escape') setAdding(false); }} />
              <input className="input vw-part-amount" value={newAmount} inputMode="decimal" placeholder="150" aria-label="Cantidad de la parte"
                onChange={(e) => { if (/^\d*[.,]?\d*$/.test(e.target.value)) setNewAmount(e.target.value); }}
                onKeyDown={(e) => { if (e.key === 'Enter') void onAdd(); }} />
              <select className="input vw-part-unit" value={newUnit} onChange={(e) => setNewUnit(e.target.value as PartUnit)} aria-label="Unidad">
                <option value="g">g</option>
                <option value="ml">ml</option>
              </select>
              {!hasParts && (
                <label className="vw-part-mode">
                  Tabla:{' '}
                  <select className="input vw-parts-select" value={newMode} onChange={(e) => setNewMode(e.target.value as PartsNutrition)} aria-label="Tabla nutricional de las partes">
                    <option value="each">una por parte</option>
                    <option value="one">una para la mezcla</option>
                  </select>
                </label>
              )}
              <span className="vw-part-actions">
                <Button variant="primary" size="small" onClick={onAdd} disabled={busy || !addValid}>{hasParts ? 'Agregar' : 'Crear primera parte'}</Button>
                <Button variant="outline" size="small" onClick={() => setAdding(false)} disabled={busy}>Cancelar</Button>
              </span>
            </div>
          )}

          {notes.length > 0 && (
            <div className="vw-parts-notes" role="status">
              {notes.map((n) => <div key={n}>⚠️ {n}</div>)}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        show={!!toDelete}
        title="¿Borrar la parte?"
        message={`Se borra "${toDelete?.name ?? ''}" con todo lo que tiene cargado (ingredientes, alérgenos y tabla).${parts.length === 1 ? ' Es la única: el producto vuelve a ser uno normal.' : ''}`}
        confirmText="Borrar parte"
        cancelText="Cancelar"
        variant="danger"
        loading={busy}
        onConfirm={onDelete}
        onCancel={() => setToDelete(null)}
      />
      <ConfirmDialog
        show={confirmSingle}
        title="¿Volver a una sola parte?"
        message="Se borran las partes de la última a la primera. Lo de la primera parte queda en el producto; lo de las demás se pierde."
        confirmText="Borrar las partes"
        cancelText="Cancelar"
        variant="danger"
        loading={busy}
        onConfirm={onBackToSingle}
        onCancel={() => setConfirmSingle(false)}
      />
    </section>
  );
}

/** Una parte: orden, nombre y gramos editables en la fila, lo que tiene cargado, estado y acciones. */
function PartRow({ part, index, count, busy, showScore, onMove, onSave, onOpen, onDelete }: {
  part: ProductPart; index: number; count: number; busy: boolean;
  /** Con una tabla por parte, cada parte tiene su puntaje; con una sola tabla, el único es el del producto. */
  showScore: boolean;
  onMove: (to: number) => void;
  onSave: (data: { name?: string; amount?: number | null; unit?: PartUnit }) => void;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(part.name);
  const [amount, setAmount] = useState(part.amount != null ? String(part.amount).replace('.', ',') : '');
  const saveName = () => {
    const n = name.trim();
    if (!n) { setName(part.name); return; }
    if (n !== part.name) onSave({ name: n });
  };
  const saveAmount = () => {
    const a = parseGrams(amount);
    if (a === undefined) { setAmount(part.amount != null ? String(part.amount).replace('.', ',') : ''); return; }
    if (a !== part.amount) onSave({ amount: a });
  };
  const counts = [
    plural(part.ingredients, 'ingrediente', 'ingredientes'),
    plural(part.nutrition, 'fila', 'filas'),
    plural(part.allergens, 'alérgeno', 'alérgenos'),
  ].join(' · ');
  return (
    <div className="vw-part-row">
      <span className="vw-part-order">
        <button type="button" className="vw-part-arrow" onClick={() => onMove(index - 1)} disabled={busy || index === 0} aria-label={`Subir ${part.name}`} title="Subir">▲</button>
        <button type="button" className="vw-part-arrow" onClick={() => onMove(index + 1)} disabled={busy || index === count - 1} aria-label={`Bajar ${part.name}`} title="Bajar">▼</button>
      </span>
      <input className="input vw-part-name" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} aria-label="Nombre de la parte"
        onBlur={saveName} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
      <input className="input vw-part-amount" value={amount} inputMode="decimal" placeholder="g" disabled={busy} aria-label="Cantidad de la parte"
        title="Cuánto de esta parte trae el envase"
        onChange={(e) => { if (/^\d*[.,]?\d*$/.test(e.target.value)) setAmount(e.target.value); }}
        onBlur={saveAmount} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
      <select className="input vw-part-unit" value={part.unit ?? 'g'} disabled={busy} aria-label="Unidad"
        onChange={(e) => onSave({ unit: e.target.value as PartUnit })}>
        <option value="g">g</option>
        <option value="ml">ml</option>
        {part.unit && part.unit !== 'g' && part.unit !== 'ml' && <option value={part.unit}>{part.unit}</option>}
      </select>
      <span className="vw-part-counts">{counts}</span>
      {showScore && (
        <span className="vw-part-score" style={{ background: scoreColor(part.score) }}
          title={part.score == null ? 'Puntaje de la parte: todavía sin calcular' : part.scoreApproximate ? 'Puntaje de la parte, aproximado: le falta la tabla (sale del promedio de su familia)' : 'Puntaje de la parte'} aria-label="Puntaje de la parte">
          {part.score != null ? `${part.scoreApproximate ? '≈' : ''}${Math.round(part.score)}` : '—'}
        </span>
      )}
      <span className={`vw-status ${part.isInspected ? 'vw-status--ok' : 'vw-status--pending'}`}>{part.isInspected ? 'Validada' : 'Sin validar'}</span>
      <span className="vw-part-actions">
        <Button variant="outline" size="small" onClick={onOpen} disabled={busy}>Abrir</Button>
        <button type="button" className="vw-part-delete" onClick={onDelete} disabled={busy} aria-label={`Borrar ${part.name}`} title="Borrar parte">✕</button>
      </span>
    </div>
  );
}
