import { Skeleton, TextBone } from '../../../components/panel/Skeleton';
import { useEffect, useState } from 'react';
import { Modal } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiError';
import type { BillingPlan, PlanChange } from '../types';

interface PlanHistoryModalProps {
  plan: BillingPlan | null;
  fetchChanges: (code: string) => Promise<PlanChange[]>;
  onClose: () => void;
}

const LABELS: Record<string, string> = {
  name: 'Nombre',
  description: 'Descripción',
  maxPatients: 'Pacientes activos',
  priceAmount: 'Precio',
  compareAtAmount: 'Precio anterior',
  currency: 'Moneda',
  // Ya no existe (un plan solo define el límite de pacientes); queda para leer cambios viejos.
  features: 'Características',
  isPublic: 'Contratable',
  isActive: 'Activo',
  sortOrder: 'Orden',
};

function show(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) return value.length ? value.join(' · ') : '—';
  return String(value);
}

/** Solo los campos que cambiaron, con el valor anterior y el nuevo. */
function diff(change: PlanChange): { field: string; before: string; after: string }[] {
  return Object.keys(LABELS)
    // Solo los campos que el cambio registró (los viejos traen "features"; los nuevos no).
    .filter((key) => key in change.after || (change.before !== null && key in change.before))
    .filter((key) => change.action === 'create' || JSON.stringify(change.before?.[key]) !== JSON.stringify(change.after[key]))
    .map((key) => ({ field: LABELS[key], before: show(change.before?.[key]), after: show(change.after[key]) }));
}

export function PlanHistoryModal({ plan, fetchChanges, onClose }: PlanHistoryModalProps) {
  const [changes, setChanges] = useState<PlanChange[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!plan) return;
    // Abrir el historial de otro plan antes de que llegue la respuesta: la vieja no pisa la nueva.
    let current = true;
    setLoading(true);
    setError('');
    setChanges([]);
    fetchChanges(plan.code)
      .then((list) => {
        if (current) setChanges(list);
      })
      .catch((err) => {
        if (current) setError(getApiMessage(err, 'No se pudo cargar el historial'));
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [plan, fetchChanges]);

  return (
    <Modal show={plan !== null} title={plan ? `Historial: ${plan.name}` : ''} onClose={onClose} error={error}>
      <div className="plan-history">
        {loading && (
          <Skeleton>
            {[0, 1, 2].map((i) => (
              <article key={i} className="plan-history-item">
                <header><strong><TextBone like="Editado" /></strong><span><TextBone like="22/12/2026, 11:20 · correo@ejemplo.com" /></span></header>
                <ul><li><TextBone like="Precio: $ 590,00 → $ 990,00" /></li></ul>
              </article>
            ))}
          </Skeleton>
        )}
        {!loading && changes.length === 0 && !error && (
          <p className="plan-history-empty">Sin cambios registrados desde el panel. Los planes iniciales vienen de la migración.</p>
        )}
        {!loading &&
          changes.map((change) => (
            <article key={change.id} className="plan-history-item">
              <header>
                <strong>{change.action === 'create' ? 'Creado' : 'Editado'}</strong>
                <span>
                  {new Date(change.createdAt).toLocaleString('es-UY')} · {change.changedByEmail ?? 'desconocido'}
                </span>
              </header>
              <ul>
                {diff(change).map((d) => (
                  <li key={d.field}>
                    <span className="plan-history-field">{d.field}:</span>{' '}
                    {change.action === 'create' ? d.after : `${d.before} → ${d.after}`}
                  </li>
                ))}
              </ul>
            </article>
          ))}
      </div>
    </Modal>
  );
}
