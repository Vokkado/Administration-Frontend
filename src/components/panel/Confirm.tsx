import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { IconType } from 'react-icons';
import { useBodyScrollLock } from '../ui/useBodyScrollLock';
import './panel.css';

/**
 * Cartel para confirmar algo que no se deshace, igual al de la app: ícono rojo, título, aclaración y dos botones.
 * Mostrarlo solo cuando hace falta. Si `onConfirm` falla, se avisa ahí mismo con `failMessage` y se puede reintentar.
 */
export function Confirm({ icon: Icon, title, action, failMessage = 'No se pudo. Probá de nuevo.', onConfirm, onClose, children }: {
  icon: IconType; title: string; action: string; failMessage?: string; onConfirm: () => Promise<void>; onClose: () => void; children: ReactNode;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useBodyScrollLock(true);
  useEffect(() => { box.current?.showModal(); }, []);

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch {
      setError(failMessage);
      setBusy(false);
    }
  };

  return (
    <dialog ref={box} className="vk-confirm" aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); if (!busy) onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="vk-confirm-body">
        <span className="vk-confirm-icon"><Icon aria-hidden /></span>
        <h2 id={titleId}>{title}</h2>
        <p>{children}</p>
        {error && <p className="vk-wrong" role="alert">{error}</p>}
        <div className="vk-confirm-buttons">
          <button type="button" disabled={busy} onClick={onClose}>Cancelar</button>
          <button type="button" className="danger" disabled={busy} aria-busy={busy} onClick={confirm}>{busy ? 'Un momento…' : action}</button>
        </div>
      </div>
    </dialog>
  );
}
