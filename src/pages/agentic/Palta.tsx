/**
 * La palta de puntitos del Workflow de validación: cáscara verde oscuro, pulpa verde claro, carozo marrón que late y una
 * franja que la "escanea". Decorativa (aria-hidden). Las animaciones se apagan con "reducir movimiento" (CSS).
 */
import { useId } from 'react';

const SHAPE = 'M100 10 C 70 10, 58 45, 52 80 C 46 112, 18 140, 18 180 C 18 228, 56 255, 100 255 C 144 255, 182 228, 182 180 C 182 140, 154 112, 148 80 C 142 45, 130 10, 100 10 Z';
const INNER = 'M100 32 C 80 32, 73 60, 68 90 C 62 122, 38 147, 38 182 C 38 218, 67 236, 100 236 C 133 236, 162 218, 162 182 C 162 147, 138 122, 132 90 C 127 60, 120 32, 100 32 Z';

export function Palta({ width = 160, background = '#FCFCFC', scanning = true, className }: { width?: number; background?: string; scanning?: boolean; className?: string }) {
  const uid = useId().replace(/:/g, '');
  const height = Math.round((width * 260) / 200);
  return (
    <svg aria-hidden="true" width={width} height={height} viewBox="0 0 200 260" className={className} style={{ overflow: 'visible' }}>
      <defs>
        {/* Puntos gruesos: se usa chica y con puntos finos se veía lavada. */}
        <pattern id={`skin-${uid}`} width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="7.5" cy="7.5" r="6.4" fill="var(--palta-skin)" /></pattern>
        <pattern id={`flesh-${uid}`} width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="7.5" cy="7.5" r="6" fill="var(--palta-flesh)" /></pattern>
        <pattern id={`pit-${uid}`} width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6.5" cy="6.5" r="5.8" fill="var(--palta-pit)" /></pattern>
        <clipPath id={`clip-${uid}`}><path d={SHAPE} /></clipPath>
      </defs>
      <path d={SHAPE} fill={`url(#skin-${uid})`} />
      <path d={INNER} fill={background} />
      <path d={INNER} fill={`url(#flesh-${uid})`} className="av-twinkle" />
      <circle cx="100" cy="180" r="40" fill={background} />
      <circle cx="100" cy="180" r="40" fill={`url(#pit-${uid})`} className="av-pit" />
      {scanning && (
        <g clipPath={`url(#clip-${uid})`}>
          <rect x="0" y="-44" width="200" height="44" fill="var(--palta-scan)" opacity="0.35" className="av-scan" />
        </g>
      )}
    </svg>
  );
}
