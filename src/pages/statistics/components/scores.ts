import { SCORE_COLORS } from '../../../constants/scoreColors';
import type { ProductsReport, Verdicts } from '../../../services/statistics.service';

/** Los nombres solos, para mientras carga. */
export const SCORE_NAMES = ['Muy alto', 'Alto', 'Medio', 'Bajo', 'Muy bajo', 'Sin puntaje'];
export const VERDICT_NAMES = ['Recomendado', 'Apto', 'Precaución', 'No apto'];

export const scoreParts = (s: ProductsReport['scores']) => [
  { label: SCORE_NAMES[0], value: s.veryHigh, color: SCORE_COLORS.veryHigh },
  { label: SCORE_NAMES[1], value: s.high, color: SCORE_COLORS.high },
  { label: SCORE_NAMES[2], value: s.medium, color: SCORE_COLORS.medium },
  { label: SCORE_NAMES[3], value: s.low, color: SCORE_COLORS.low },
  { label: SCORE_NAMES[4], value: s.veryLow, color: SCORE_COLORS.veryLow },
  ...(s.none > 0 ? [{ label: SCORE_NAMES[5], value: s.none, color: SCORE_COLORS.none }] : []),
];

/** Los mismos colores que en la app. */
export const verdictParts = (v: Verdicts) => [
  { label: VERDICT_NAMES[0], value: v.recommended, color: SCORE_COLORS.veryHigh },
  { label: VERDICT_NAMES[1], value: v.suitable, color: SCORE_COLORS.high },
  { label: VERDICT_NAMES[2], value: v.caution, color: SCORE_COLORS.medium },
  { label: VERDICT_NAMES[3], value: v.unsuitable, color: SCORE_COLORS.veryLow },
  ...(v.pending ? [{ label: 'Sin veredicto', value: v.pending, color: SCORE_COLORS.none }] : []),
];
