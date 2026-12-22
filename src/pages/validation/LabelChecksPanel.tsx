/**
 * Controles de coherencia de la etiqueta (2026-11-29). Los calcula el backend sobre lo GUARDADO
 * (shared/domain/labelChecks.savedProductChecks): kJ cargados como kcal, azúcares mayores que los carbohidratos,
 * un nutriente que pesa más que la porción (coma perdida), "sin azúcar" con azúcar en la lista, etc. Solo avisan:
 * no frenan la validación. Se actualizan al guardar.
 */
import type { LabelCheck } from '../../services/validation.service';

/** Qué controles van en cada pestaña. */
export const TABLE_CHECKS = new Set([
  'energy_unit_kj', 'energy_kj_as_kcal', 'energy_mismatch', 'sugars_gt_carbs', 'saturated_gt_total_fat',
  'nutrient_gt_portion', 'sugars_zero_with_sugar', 'table_missing',
]);
export const LIST_CHECKS = new Set([
  'list_not_spanish', 'ingredients_missing', 'no_sugar_claim_with_sugar', 'name_food_missing', 'sugars_zero_with_sugar',
]);

const ICON: Record<LabelCheck['severity'], string> = { error: 'Error:', warning: 'Atención:', info: 'Dato:' };

export function LabelChecksPanel({ checks, only, okText }: { checks: LabelCheck[] | undefined; only?: Set<string>; okText?: string }) {
  const list = (checks ?? []).filter((c) => !only || only.has(c.code));
  if (list.length === 0) {
    return okText ? <div className="nova-panel nova-ok"><strong>Coherencia de la etiqueta:</strong> <span>{okText}</span></div> : null;
  }
  const worst = list.some((c) => c.severity === 'error') ? 'warn' : list.some((c) => c.severity === 'warning') ? 'warn' : 'info';
  return (
    <div className={`nova-panel nova-${worst}`} role="note" style={{ display: 'block' }}>
      <strong>Coherencia de la etiqueta</strong> <span className="form-hint">(solo avisa; se actualiza al guardar)</span>
      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
        {list.map((c) => <li key={c.code + c.message}><b>{ICON[c.severity]}</b> {c.message}</li>)}
      </ul>
    </div>
  );
}
