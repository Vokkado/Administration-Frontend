/**
 * Ultraprocesado en el asistente (2026-11-28): lo deciden los ATRIBUTOS de los ingredientes ("Ultraprocesado (NOVA 4)" y
 * "Ultraprocesado leve (NOVA 4)", tipo "Procesamiento (NOVA)"), los mismos que usan el puntaje y la meta. El tilde del
 * producto es solo un RESPALDO: cuenta cuando la lista no muestra nada y tiene un ingrediente compuesto que puede esconder
 * aditivos ("pan rallado", "condimento preparado"). Para cambiar lo que dice la lista, se editan los atributos del ingrediente.
 */
import type { ValidationIngredient } from '../../services/validation.service';

export const NOVA_STRONG_ATTRIBUTE = 'Ultraprocesado (NOVA 4)';
export const NOVA_SOFT_ATTRIBUTE = 'Ultraprocesado leve (NOVA 4)';

interface Props {
  ingredients: ValidationIngredient[];
  value: boolean;
  onSet: (v: boolean) => void;
}

const has = (i: ValidationIngredient, name: string) => (i.autoAttributes ?? []).some((a) => a.attributeName === name);
const nameOf = (i: ValidationIngredient) => i.variantName || i.ingredientName || '';

// Copia de las reglas de backend scoreV4.novaVerdict (2026-11-29: le faltaban 3 y el panel podía decir "leve" donde el
// puntaje y la meta decían "ultra"). Si cambian allá, cambiarlas acá.
/** Un aroma o saborizante como ÚNICO marcador fuerte pesa como uno leve (atún "con aroma natural", té saborizado). */
const AROMA = /aromatizante|saborizante|\baromas?\b|esencia|vainillina|^sabor(es)?\b|^(natural|artificial) flavou?r|^aceite esencial|^quinina|^quassia|^extracto de nuez de cola|^oleorresina/i;
const isAroma = (n: string) => AROMA.test(n) && !/edulcorante|colorante/i.test(n);
/** Azúcar agregada (backend ADDED_SUGAR): 3 o más leves con azúcar = ultra. */
const ADDED_SUGAR = /(?<!sin )(?<!sin agregado de )\baz[uú]car(?!es agregados)|jarabe(?! de (maltitol|sorbitol|polidextrosa))|\bglucosa\b(?! oxidasa)|\bfructosa\b|\bsacarosa\b|\bmiel\b|\bdextrosa\b|\bjmaf\b|\bpanela\b|alm[ií]bar|dulce de leche|leche condensada|mermelada|melaza|chocolate(?! sin az[uú]car)|(?<!colorante )(?<!sabor )(?<!sabor a )\bcaramelo(?![^,]*ins 150)(?! (am[oó]nico|c[aá]u?stico|l[ií]quido - ins|iv\b))|(jugo|pulpa|mosto|zumo)(?![^,]*tomate)[^,]*concentrad|concentrado de (jugo|fruta|zumo)/i;
const short = (n: string) => n.replace(/\s*\(.*$/, '').replace(/\s+-\s+ins.*$/i, '').trim();
const list = (xs: ValidationIngredient[]) =>
  xs.slice(0, 4).map((i) => short(i.variantName || i.ingredientName)).join(', ') + (xs.length > 4 ? ` y ${xs.length - 4} más` : '');

export function NovaPanel({ ingredients, value, onSet }: Props) {
  const strongRaw = ingredients.filter((i) => has(i, NOVA_STRONG_ATTRIBUTE));
  const softRaw = ingredients.filter((i) => !has(i, NOVA_STRONG_ATTRIBUTE) && has(i, NOVA_SOFT_ATTRIBUTE));
  const aromaOnly = strongRaw.length === 1 && isAroma(nameOf(strongRaw[0]));
  const strong = aromaOnly ? [] : strongRaw;
  const soft = aromaOnly ? [...strongRaw, ...softRaw] : softRaw;
  // Con aditivos leves a la vista, el tilde suma uno leve más.
  const softCount = soft.length + (value && strong.length === 0 && soft.length > 0 ? 1 : 0);
  const ultraBySoft = strong.length === 0 && softCount >= 3 && ingredients.some((i) => ADDED_SUGAR.test(nameOf(i)));

  let tone: 'ok' | 'warn' | 'info' = 'ok';
  let text: string;
  let action: { label: string; v: boolean } | null = null;

  if (ingredients.length === 0) {
    tone = 'info';
    text = 'Sin ingredientes cargados: solo cuenta el tilde. Cargá los ingredientes para que lo decidan sus atributos.';
  } else if (strong.length) {
    text = `Ultraprocesado por sus ingredientes: ${list(strong)}. Lo deciden los atributos; el tilde no hace falta.`;
    if (value) { action = { label: 'Destildar (no hace falta)', v: false }; tone = 'info'; }
  } else if (ultraBySoft) {
    text = `Ultraprocesado: ${list(soft)} (3 o más aditivos de textura o aroma, con azúcar agregada). Lo deciden los atributos.`;
  } else if (soft.length) {
    tone = 'info';
    text = `Ultraprocesado leve: ${list(soft)} (aditivos de textura, conservación o color natural${aromaOnly ? '; un aroma solo cuenta como leve' : ''}). Resta poco en el puntaje y la meta da un aviso.`;
  } else if (value) {
    tone = 'warn';
    text = 'Ningún ingrediente tiene el atributo de ultraprocesado. El tilde solo cuenta como respaldo si la lista tiene un ingrediente compuesto que puede esconder aditivos (ej. "pan rallado", "condimento preparado"). Si la lista está completa y no hay nada, destildalo.';
    action = { label: 'Destildar', v: false };
  } else {
    text = 'Ningún ingrediente tiene el atributo de ultraprocesado. Si la etiqueta tiene un ingrediente compuesto que esconde aditivos, marcá el tilde como respaldo.';
  }

  return (
    <div className={`nova-panel nova-${tone}`}>
      <strong>Ultraprocesado (por atributos):</strong> <span>{text}</span>
      <div className="form-hint">Para corregirlo, editá el atributo del ingrediente (tipo "Procesamiento (NOVA)").</div>
      {action && (
        <button type="button" className="nova-btn" onClick={() => onSet(action!.v)}>{action.label}</button>
      )}
    </div>
  );
}
