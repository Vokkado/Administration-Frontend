import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { IoClose } from 'react-icons/io5';
import { useBodyScrollLock } from '../ui/useBodyScrollLock';

/** Panel del costado (en el celular, desde abajo). Se cierra con la cruz, con Escape o tocando afuera. */
export function Drawer({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useBodyScrollLock(true);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close(); // devuelve el foco a donde estaba
  }, []);

  return (
    <dialog ref={dialog} className="vk-drawer" aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onPointerDown={(e) => { if (e.target === dialog.current) onClose(); }}>
      <div className="vk-drawer-body">
        <button type="button" className="vk-square vk-drawer-close" aria-label="Cerrar" onClick={onClose}><IoClose aria-hidden /></button>
        {children}
      </div>
    </dialog>
  );
}
