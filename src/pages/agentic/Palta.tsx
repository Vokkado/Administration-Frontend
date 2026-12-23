/**
 * La palta de puntitos del Workflow de validación, dibujada punto por punto: # cáscara, + pulpa, o carozo.
 * Cada punto ocupa 2 píxeles justos y deja 1 libre: con menos, en una pantalla común se funden y parece un dibujo liso.
 * Decorativa (aria-hidden). Una luz la recorre de arriba a abajo; se apaga con "reducir movimiento" (CSS).
 */
const DOTS = `
......###......
.....#####.....
....##+++##....
....##+++##....
...##+++++##...
...##+++++##...
...##+++++##...
..##+++++++##..
..##+++++++##..
.##+++ooo+++##.
.##++ooooo++##.
##++ooooooo++##
##++ooooooo++##
##++ooooooo++##
##+++ooooo+++##
.##+++ooo+++##.
.###+++++++###.
..###########..
....#######....`.trim().split('\n');
const STEP = 3;
const PART: Record<string, string> = { '#': 'skin', '+': 'flesh', o: 'pit' };

export function Palta() {
  return (
    <svg aria-hidden="true" className="palta" width={DOTS[0].length * STEP - 1} height={DOTS.length * STEP - 1}>
      {DOTS.map((row, y) => (
        <g key={y} style={{ animationDelay: `${y * 90}ms` }}>
          {[...row].map((dot, x) => PART[dot] && <circle key={x} className={PART[dot]} cx={x * STEP + 1} cy={y * STEP + 1} r="1.12" />)}
        </g>
      ))}
    </svg>
  );
}
