/** Tono de la etiqueta (.badge) de un puntaje de 1 a 10: neutro de 5 para arriba, ámbar de 3 a 4, rojo menos de 3; sin dato, sin fondo. */
export function scoreTone(score: number | null | undefined): string {
  if (!score) return 'tone-none';
  return score >= 5 ? '' : score >= 3 ? 'tone-amber' : 'tone-red';
}
