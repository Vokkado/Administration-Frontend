/**
 * La palta del Workflow de validación, con los colores del logo. Decorativa (aria-hidden). Una franja de puntos finos la
 * recorre de arriba a abajo, como un escaneo: los puntos están quietos, en píxeles justos para que no se borroneen, y lo
 * que se mueve es la luz que los deja ver. Con "reducir movimiento" no se ven (CSS).
 */
import { useId } from 'react';

const SHAPE = 'M22 1.5C15.6 1.5 13 7 11.6 13.2C10 20.4 2.5 24.6 2.5 35.2C2.5 45.6 11 52.5 22 52.5C33 52.5 41.5 45.6 41.5 35.2C41.5 24.6 34 20.4 32.4 13.2C31 7 28.4 1.5 22 1.5Z';
const INSIDE = 'translate(22 28.5) scale(0.87) translate(-22 -28.5)';

export function Palta() {
  const id = useId().replace(/:/g, '');
  return (
    <svg aria-hidden="true" className="palta" width="44" height="54">
      <defs>
        <pattern id={`${id}-dots`} width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1.1" /></pattern>
        <linearGradient id={`${id}-light`} x2="0" y2="1"><stop stopColor="#000" /><stop offset="0.7" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
        <mask id={`${id}-band`} maskUnits="userSpaceOnUse" x="0" y="0" width="44" height="54"><rect className="palta-band" y="-26" width="44" height="26" fill={`url(#${id}-light)`} /></mask>
        <clipPath id={`${id}-in`}><path d={SHAPE} transform={INSIDE} /></clipPath>
      </defs>
      <path className="palta-skin" d={SHAPE} />
      <path className="palta-flesh" d={SHAPE} transform={INSIDE} />
      <g mask={`url(#${id}-band)`}><rect width="44" height="54" fill={`url(#${id}-dots)`} clipPath={`url(#${id}-in)`} /></g>
      <circle className="palta-pit" cx="22" cy="35" r="8.4" />
      <path className="palta-shine" d="M17.2 33.2A5.4 5.4 0 0 1 21 29.6" />
    </svg>
  );
}
