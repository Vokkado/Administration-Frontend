import { useEffect, useRef, useState } from 'react';

export interface LinePoint { key: string; label: string; value: number; detail: string; team?: number }

const HEIGHT = 200;
const TOP = 22;
const GUTTER = 34;
const RIGHT = 12;

/** Tope del eje: el primer número redondo que deja lugar arriba, siempre par para que la mitad sea entera. */
function axisTop(max: number): number {
  if (max <= 2) return 2;
  const power = 10 ** Math.floor(Math.log10(max));
  const top = [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].map((n) => Math.ceil(n * power)).find((n) => n >= max) ?? max;
  return top % 2 ? top + 1 : top;
}

/**
 * Línea en el tiempo. Si algún punto trae `team`, son dos líneas: usuarios (verde) y socios (amarillo).
 * Al pasar por arriba, tocar o llegar con el teclado, el detalle aparece en la línea de arriba.
 */
export function MetricLine({ points, hint, ongoing = false, onlyTeam = false }: { points: LinePoint[]; hint: string; ongoing?: boolean; onlyTeam?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const split = !onlyTeam && points.some((p) => p.team !== undefined);
  const lines = onlyTeam
    ? [{ name: 'team', values: points.map((p) => p.value) }]
    : [
      ...(split ? [{ name: 'team', values: points.map((p) => p.team ?? 0) }] : []),
      { name: 'users', values: points.map((p) => p.value - (split ? p.team ?? 0 : 0)) },
    ];
  const top = axisTop(Math.max(0, ...lines.flatMap((l) => l.values)));
  const column = points.length ? Math.max(0, width - GUTTER - RIGHT) / points.length : 0;
  const x = (i: number) => GUTTER + column * (i + 0.5);
  const y = (n: number) => TOP + (HEIGHT - TOP) * (1 - n / top);

  // Las fechas que entran sin pisarse, contando desde la última.
  const labelWidth = Math.max(0, ...points.map((p) => p.label.length)) * 7 + 12;
  const every = column ? Math.max(1, Math.ceil(labelWidth / column)) : 1;
  const last = points.length - 1;
  const selected = points.findIndex((p) => p.key === current);

  return (
    <>
      <p className="activity-line-info" aria-live="polite">{selected >= 0 ? points[selected].detail : hint}</p>
      <div className="activity-line" ref={box} onMouseLeave={() => setCurrent(null)}>
        {width > 0 && (
          <>
            <svg width={width} height={HEIGHT + 1} aria-hidden="true">
              {[0, top / 2, top].map((n) => <line key={n} className="grid" x1={GUTTER} x2={width} y1={y(n)} y2={y(n)} />)}
              {selected >= 0 && <line className="cursor" x1={x(selected)} x2={x(selected)} y1={TOP} y2={HEIGHT} />}
              {lines.map((l) => {
                const at = l.values.map((n, i) => `${x(i)},${y(n)}`);
                return (
                  <g key={l.name} className={l.name}>
                    <polyline points={(ongoing ? at.slice(0, -1) : at).join(' ')} />
                    {ongoing && last > 0 && <polyline className="ongoing" points={at.slice(-2).join(' ')} />}
                    {l.values.map((n, i) => (
                      <circle key={points[i].key} cx={x(i)} cy={y(n)} r={i === selected ? 6 : 4} className={ongoing && i === last ? 'ongoing' : undefined} />
                    ))}
                  </g>
                );
              })}
            </svg>
            {[0, top / 2, top].map((n) => <span key={n} className="activity-line-axis" style={{ top: y(n) }}>{n.toLocaleString('es-UY')}</span>)}
            {lines.length === 1 && column >= 28 && lines[0].values.map((n, i) => n > 0 && (
              <span key={points[i].key} className="activity-line-value" style={{ left: x(i), top: y(n) }}>{n.toLocaleString('es-UY')}</span>
            ))}
            {points.map((p, i) => (last - i) % every === 0 && x(i) >= labelWidth / 2 && (
              <span key={p.key} className="activity-line-label" style={{ left: Math.min(x(i), width - labelWidth / 2 + 6), top: HEIGHT + 8 }}>{p.label}</span>
            ))}
            {points.map((p, i) => (
              <button key={p.key} type="button" aria-label={p.detail} style={{ left: GUTTER + column * i, width: column }}
                onMouseEnter={() => setCurrent(p.key)} onFocus={() => setCurrent(p.key)} onClick={() => setCurrent(p.key)}
                onBlur={() => setCurrent(null)} />
            ))}
          </>
        )}
      </div>
    </>
  );
}
