/** Lo que comparten las pestañas del Workflow de validación. */
import { useState } from 'react';
import { agoText, hourText } from '../../components/panel';
import type { Confidence } from '../../services/agentic.service';

export const usd = (n: number | null | undefined, digits = 2) =>
  n == null ? '–' : `US$ ${n.toLocaleString('es-UY', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const secs = (ms: number) => (ms < 60_000 ? `${Math.max(0, Math.round(ms / 1000))} s` : `${Math.floor(ms / 60_000)} min ${Math.floor((ms % 60_000) / 1000)} s`);
export const whenText = (at: string) => `${agoText(at)}, ${hourText(at)}`;

const LEVEL: Record<Confidence, string> = { alto: 'alta', medio: 'media', bajo: 'baja' };
export const levelText = (c: Confidence) => `Confianza ${LEVEL[c] ?? c}`;
/** Los agentes escriben "confianza bajo": acá se lee "confianza baja". */
export const plain = (text: string) => text.replace(/confianza (alto|medio|bajo)/g, (_, c: Confidence) => `confianza ${LEVEL[c]}`);

const STEPS: Record<string, string> = {
  fuentes: 'Fuentes', buscador: 'Buscador web', lector: 'Lector', segundo: 'Segunda lectura', cruce: 'Cruce', vinculador: 'Vinculador',
  juez: 'Juez', revisor: 'Revisor', corrector: 'Corrector', revisor2: 'Segunda mirada',
};
export const stepName = (step: string) => STEPS[step] ?? step;

/** Un botón que guarda algo: si está en eso y qué falló. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      const message = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message || 'No se pudo guardar. Probá de nuevo.');
    } finally { setBusy(false); }
  };
  return { busy, error, setError, run };
}
