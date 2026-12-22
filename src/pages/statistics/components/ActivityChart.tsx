import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { number } from './text';

/** value en null: ese día todavía no se medía. */
export interface ChartPoint { key: string; label: string; value: number | null; team?: number; previous?: number; tip: ReactNode }

const LEFT = 34;
const RIGHT = 14;
const TOP = 14;
const BOTTOM = 30;
const LABEL_WIDTH = 74;

type Dot = [number, number];

/** Tope del eje y cada cuánto va una línea, siempre en números enteros. */
function axis(max: number): [number, number] {
  if (max <= 4) return [Math.max(max, 1), 1];
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= raw && Number.isInteger(n)) ?? Math.ceil(raw);
  return [Math.ceil(max / step) * step, step];
}

/** Curva que pasa por todos los puntos sin inventar picos ni bajar de cero (interpolación monótona). */
function curve(dots: Dot[]): string[] {
  const slope = dots.slice(1).map((d, i) => (d[1] - dots[i][1]) / (d[0] - dots[i][0]));
  const tangent = dots.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === dots.length - 1) return slope[i - 1];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return dots.slice(1).map(([x, y], i) => {
    const [px, py] = dots[i];
    const h = (x - px) / 3;
    return `C${px + h} ${py + tangent[i] * h} ${x - h} ${y - tangent[i + 1] * h} ${x} ${y}`;
  });
}

function Line({ dots, name, live = false }: { dots: Dot[]; name: 'users' | 'team' | 'previous'; live?: boolean }) {
  if (dots.length === 0) return null;
  const start = `M${dots[0].join(' ')}`;
  const parts = dots.length > 1 ? curve(dots) : [];
  // El último tramo va punteado: todavía está en curso.
  const open = live && dots.length > 2;
  return (
    <g className={name}>
      <path d={start + (open ? parts.slice(0, -1) : parts).join('')} />
      {open && <path className="ongoing" d={`M${dots[dots.length - 2].join(' ')}${parts[parts.length - 1]}`} />}
      {name !== 'previous' && dots.length <= 16 && dots.map(([x, y], i) => (
        <circle key={x} cx={x} cy={y} r={4.5} className={open && i === dots.length - 1 ? 'ongoing' : undefined} />
      ))}
    </g>
  );
}

/** Línea en el tiempo. Con `team` son dos: usuarios y socios. El detalle sale al pasar el mouse, tocar o con las flechas. */
export function ActivityChart({ points, name, live = false, small = false }: { points: ChartPoint[]; name: string; live?: boolean; small?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [current, setCurrent] = useState<number | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const { width, height } = size;
  const last = points.length - 1;
  const [top, step] = axis(Math.max(1, ...points.flatMap((p) => [p.value ?? 0, p.team ?? 0, p.previous ?? 0])));
  const x = (i: number) => (last < 1 ? (LEFT + width - RIGHT) / 2 : LEFT + 8 + (i * (width - LEFT - RIGHT - 16)) / last);
  const y = (n: number) => TOP + (height - TOP - BOTTOM) * (1 - n / top);
  const dots = (get: (p: ChartPoint) => number | null | undefined) => points.flatMap((p, i): Dot[] => {
    const n = get(p);
    return n === null || n === undefined ? [] : [[x(i), y(n)]];
  });
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor((width - LEFT) / LABEL_WIDTH))));
  const split = points.some((p) => p.team !== undefined);
  const selected = current === null ? undefined : points[current];

  const nearest = (e: PointerEvent) => {
    const at = e.clientX - box.current!.getBoundingClientRect().left;
    setCurrent(points.reduce((best, _, i) => (Math.abs(x(i) - at) < Math.abs(x(best) - at) ? i : best), 0));
  };
  const arrows = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setCurrent((i) => Math.min(last, Math.max(0, (i ?? last + 1) + (e.key === 'ArrowLeft' ? -1 : 1))));
  };

  return (
    <div ref={box} className={`act-chart${small ? ' small' : ''}`} tabIndex={0} role="group" aria-label={`${name}. Con las flechas se recorren las fechas.`}
      onPointerMove={nearest} onPointerDown={nearest} onPointerLeave={() => setCurrent(null)} onKeyDown={arrows} onBlur={() => setCurrent(null)}>
      {width > 0 && points.length > 0 && (
        <svg width={width} height={height} aria-hidden="true">
          {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map((n) => (
            <g key={n}>
              <line className={n ? 'grid' : 'grid base'} x1={LEFT} x2={width - RIGHT} y1={y(n)} y2={y(n)} />
              <text x={LEFT - 10} y={y(n) + 4} textAnchor="end">{number(n)}</text>
            </g>
          ))}
          {points.map((p, i) => (last - i) % every === 0 && (
            <text key={p.key} x={Math.min(x(i), width - RIGHT - 14)} y={height - 6} textAnchor="middle">{p.label}</text>
          ))}
          <Line name="previous" dots={dots((p) => p.previous)} />
          {split && <Line name="team" dots={dots((p) => p.team)} live={live} />}
          <Line name="users" dots={dots((p) => p.value)} live={live} />
          {selected && current !== null && (
            <g>
              <line className="cursor" x1={x(current)} x2={x(current)} y1={TOP} y2={y(0)} />
              {selected.team !== undefined && <g className="team"><circle cx={x(current)} cy={y(selected.team)} r={6.5} /></g>}
              {selected.value !== null && <g className="users"><circle cx={x(current)} cy={y(selected.value)} r={6.5} /></g>}
            </g>
          )}
        </svg>
      )}
      <div className="act-tip" aria-live="polite" style={selected && current !== null ? {
        opacity: 1, top: Math.max(0, Math.min(y(selected.value ?? 0) - 34, height - BOTTOM - 70)),
        ...(x(current) > width / 2 ? { right: width - x(current) + 14 } : { left: x(current) + 14 }),
      } : undefined}>{selected?.tip}</div>
    </div>
  );
}
