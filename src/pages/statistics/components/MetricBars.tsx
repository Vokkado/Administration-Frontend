import { useState } from 'react';

export interface Bar { key: string; label: string; value: number; detail: string; team?: number }

/** Barras. Con `team`, la parte de los socios va en amarillo arriba de la de los usuarios. Al pasar por arriba, tocar o llegar con el teclado, el detalle aparece en la línea de arriba. */
export function MetricBars({ bars, hint, ongoing = false }: { bars: Bar[]; hint: string; ongoing?: boolean }) {
  const [current, setCurrent] = useState<string | null>(null);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const selected = bars.find((b) => b.key === current);

  return (
    <>
      <p className="activity-bars-info" aria-live="polite">{selected ? selected.detail : hint}</p>
      <div className={`activity-bars${bars.length > 14 ? ' dense' : ''}`} onMouseLeave={() => setCurrent(null)}>
        {bars.map((b, i) => (
          <button key={b.key} type="button" aria-label={b.detail}
            className={`activity-bar${ongoing && i === bars.length - 1 ? ' ongoing' : ''}${current === b.key ? ' current' : ''}`}
            onMouseEnter={() => setCurrent(b.key)} onFocus={() => setCurrent(b.key)} onClick={() => setCurrent(b.key)}
            onBlur={() => setCurrent(null)}
          >
            <span className="activity-bar-plot">
              <span className="activity-bar-value">{b.value || ''}</span>
              {!!b.team && <span className="activity-bar-fill team" style={{ height: `${(b.team / max) * 100}%` }} />}
              {b.value > (b.team ?? 0) && <span className="activity-bar-fill" style={{ height: `${((b.value - (b.team ?? 0)) / max) * 100}%` }} />}
            </span>
            <span className="activity-bar-label">{b.label}</span>
          </button>
        ))}
      </div>
    </>
  );
}
