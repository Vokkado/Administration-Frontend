/**
 * Colores del puntaje: los MISMOS que la app (Frontend/src/theme/colors.ts), 2026-11-29. Antes el admin tenía dos
 * juegos propios distintos. Tramos 85/65/45/25 sobre el puntaje redondeado (como el backend, scoreV4Explain.tierOf).
 */
export const SCORE_COLORS = {
  veryHigh: '#00813E',
  high: '#4CAF50',
  medium: '#ECBF0A',
  low: '#EF8201',
  veryLow: '#E73B09',
  none: '#9E9E9E',
} as const;

export function scoreColor(score: number | null | undefined): string {
  if (score == null) return SCORE_COLORS.none;
  const s = Math.round(score);
  if (s >= 85) return SCORE_COLORS.veryHigh;
  if (s >= 65) return SCORE_COLORS.high;
  if (s >= 45) return SCORE_COLORS.medium;
  if (s >= 25) return SCORE_COLORS.low;
  return SCORE_COLORS.veryLow;
}
