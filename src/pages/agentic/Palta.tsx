/**
 * La palta de puntitos de Agentic Validator: cáscara verde oscuro, pulpa verde claro, carozo marrón que late y una
 * franja que la "escanea". Decorativa (aria-hidden). Las animaciones se apagan con "reducir movimiento" (CSS).
 */
import { useId } from 'react';

const SHAPE = 'M100 10 C 70 10, 58 45, 52 80 C 46 112, 18 140, 18 180 C 18 228, 56 255, 100 255 C 144 255, 182 228, 182 180 C 182 140, 154 112, 148 80 C 142 45, 130 10, 100 10 Z';
const INNER = 'M100 26 C 76 26, 68 56, 63 86 C 57 118, 32 144, 32 182 C 32 222, 64 242, 100 242 C 136 242, 168 222, 168 182 C 168 144, 143 118, 137 86 C 132 56, 124 26, 100 26 Z';

export function Palta({ width = 160, background = '#FCFCFC', scanning = true, className }: { width?: number; background?: string; scanning?: boolean; className?: string }) {
  const uid = useId().replace(/:/g, '');
  const height = Math.round((width * 260) / 200);
  return (
    <svg aria-hidden="true" width={width} height={height} viewBox="0 0 200 260" className={className} style={{ overflow: 'visible' }}>
      <defs>
        <pattern id={`skin-${uid}`} width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.8" fill="#22521D" /></pattern>
        <pattern id={`flesh-${uid}`} width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="2" fill="#B8C445" /></pattern>
        <pattern id={`pit-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.1" fill="#885B02" /></pattern>
        <clipPath id={`clip-${uid}`}><path d={SHAPE} /></clipPath>
      </defs>
      <path d={SHAPE} fill={`url(#skin-${uid})`} />
      <path d={INNER} fill={background} />
      <path d={INNER} fill={`url(#flesh-${uid})`} className="av-twinkle" />
      <circle cx="100" cy="180" r="40" fill={background} />
      <circle cx="100" cy="180" r="40" fill={`url(#pit-${uid})`} className="av-pit" />
      {scanning && (
        <g clipPath={`url(#clip-${uid})`}>
          <rect x="0" y="-44" width="200" height="44" fill="#5B8806" opacity="0.18" className="av-scan" />
        </g>
      )}
    </svg>
  );
}
