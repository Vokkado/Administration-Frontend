import type { BadgeTier } from '../../../services/statistics.service';

const BODY = 'M392.4 445.1C391.5 447.7 392.6 455.8 387.3 461.1C382.0 466.4 370.1 472.7 360.7 476.8C351.3 480.9 341.1 483.3 331.0 485.5C320.9 487.7 310.4 489.1 300.0 489.8C289.6 490.5 278.9 490.6 268.4 489.5C257.9 488.4 247.2 486.3 237.0 483.1C226.8 479.9 216.7 475.6 207.5 470.2C198.3 464.8 189.4 458.3 181.7 451.0C174.0 443.7 167.3 435.1 161.2 426.5C155.1 417.9 149.8 408.7 145.4 399.3C141.0 389.9 137.6 379.9 134.8 370.1C132.0 360.3 129.6 350.3 128.4 340.3C127.2 330.3 126.7 319.9 127.8 310.0C128.9 300.1 131.7 290.1 135.0 280.9C138.3 271.6 142.5 262.6 147.5 254.5C152.5 246.4 158.7 238.8 165.1 232.1C171.5 225.4 179.0 219.8 186.2 214.5C193.4 209.3 201.0 205.0 208.2 200.6C215.4 196.2 222.4 192.3 229.5 187.9C236.6 183.5 243.4 179.2 250.7 174.4C258.0 169.6 265.2 164.9 273.4 159.1C281.6 153.3 289.9 146.7 300.0 139.8C310.1 132.9 321.8 122.5 333.9 117.5C346.0 112.5 360.2 109.3 372.9 109.6C385.6 109.9 398.6 114.2 410.0 119.5C421.4 124.8 432.6 132.6 441.4 141.5C450.2 150.4 458.7 161.2 463.0 173.2C467.3 185.2 468.1 200.3 467.4 213.4C466.7 226.6 461.5 240.5 459.0 252.1C456.5 263.7 454.5 273.5 452.6 283.1C450.7 292.8 449.3 301.3 447.8 310.0C446.3 318.7 444.7 326.8 443.5 335.3C442.3 343.8 441.9 352.3 440.5 361.1C439.1 369.9 437.8 379.1 435.3 388.1C432.8 397.1 429.1 408.3 425.4 415.3C421.7 422.3 415.0 427.7 412.9 430.2';
/** Fondo, borde y relleno de cada nivel. */
const COLORS: Record<BadgeTier | 'off', [string, string, string]> = {
  iron: ['#E4E7EA', '#59626B', '#B9C1C8'], bronze: ['#F8E3D3', '#A85F2A', '#E9B892'], silver: ['#E6EEF9', '#7C92AF', '#C3D3E8'],
  gold: ['#FFF0BF', '#C48F00', '#F7D25C'], diamond: ['#D8F3FB', '#1B93BD', '#9ADFF3'], titanium: ['#E9E1FC', '#6E49CC', '#C2AEF3'],
  green: ['#E2F0CC', '#22521D', '#A9CC5C'], off: ['#F0F0F0', '#C4C4C4', '#E4E4E4'],
};

/** La insignia: la palta de Vokkado con el color del nivel, o la foto que le hayan puesto. Sin nivel, gris. */
export function Avocado({ tier, size, photo }: { tier: BadgeTier | null; size: number; photo?: string | null }) {
  if (tier && photo) return <img className="vk-avocado" src={photo} alt="" width={size} height={size} />;
  const [background, stroke, fill] = COLORS[tier ?? 'off'];
  return (
    <svg className="vk-avocado" width={size} height={size} viewBox="0 0 600 600" aria-hidden="true">
      <circle cx="300" cy="300" r="300" fill={background} />
      <g transform="translate(300 300) scale(.9) translate(-303 -302)" stroke={stroke} strokeWidth="22" strokeLinecap="round" strokeLinejoin="round">
        <path d={BODY} fill={fill} />
        <circle cx="298" cy="333" r="76" fill={background} />
        <path d="M352 387L444 479" strokeWidth="34" />
      </g>
    </svg>
  );
}
