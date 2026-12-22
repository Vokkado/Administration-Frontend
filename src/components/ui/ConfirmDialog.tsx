/** Cartel de confirmación de las pantallas de gestión: mismo aspecto que Confirm (components/panel). */
import { useEffect, useRef } from 'react';
import { IoAlertCircleOutline, IoHelpCircleOutline } from 'react-icons/io5';
import '../panel/panel.css';

interface ConfirmDialogProps {
  show: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary' | 'secondary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ show, ...props }: ConfirmDialogProps) {
  return show ? <Dialog {...props} /> : null;
}

function Dialog({ title, message, confirmText = 'Confirmar', cancelText = 'Cancelar', variant = 'danger', loading = false, onConfirm, onCancel }: Omit<ConfirmDialogProps, 'show'>) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const danger = variant === 'danger';
  const cancel = () => { if (!loading) onCancel(); };
  return (
    <dialog ref={ref} className="vk-confirm" aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); cancel(); }}
      onClick={(e) => { if (e.target === ref.current) cancel(); }}>
      <div className="vk-confirm-body">
        <div className={danger ? 'vk-confirm-icon' : 'vk-confirm-icon calm'}>{danger ? <IoAlertCircleOutline aria-hidden /> : <IoHelpCircleOutline aria-hidden />}</div>
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className="vk-confirm-buttons">
          <button type="button" onClick={cancel} disabled={loading}>{cancelText}</button>
          <button type="button" className={danger ? 'danger' : 'main'} onClick={onConfirm} disabled={loading}>{loading ? 'Un momento…' : confirmText}</button>
        </div>
      </div>
    </dialog>
  );
}
