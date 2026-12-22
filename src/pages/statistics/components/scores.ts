import { SCORE_COLORS } from '../../../constants/scoreColors';
import type { ProductsReport, Verdicts } from '../../../services/statistics.service';

export const scoreParts = (s: ProductsReport['scores']) => [
  { label: 'Muy alto', value: s.veryHigh, color: SCORE_COLORS.veryHigh },
  { label: 'Alto', value: s.high, color: SCORE_COLORS.high },
  { label: 'Medio', value: s.medium, color: SCORE_COLORS.medium },
  { label: 'Bajo', value: s.low, color: SCORE_COLORS.low },
  { label: 'Muy bajo', value: s.veryLow, color: SCORE_COLORS.veryLow },
  ...(s.none > 0 ? [{ label: 'Sin puntaje', value: s.none, color: SCORE_COLORS.none }] : []),
];

/** Los mismos colores que en la app. */
export const verdictParts = (v: Verdicts) => [
  { label: 'Recomendado', value: v.recommended, color: SCORE_COLORS.veryHigh },
  { label: 'Apto', value: v.suitable, color: SCORE_COLORS.high },
  { label: 'Precaución', value: v.caution, color: SCORE_COLORS.medium },
  { label: 'No apto', value: v.unsuitable, color: SCORE_COLORS.veryLow },
];
