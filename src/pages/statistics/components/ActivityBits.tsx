/** Piezas chicas que comparten las pestañas de Actividad. */
import { useState, type ReactNode } from 'react';
import { IoChevronBack, IoChevronForward } from 'react-icons/io5';
import { LoadingSpinner, NotificationBanner } from '../../../components/ui';
import type { Metric } from './useMetric';
import { number, percent } from './text';

interface Option<K extends string> { value: K; label: string }

/** Dos o más opciones a la vista, una elegida. */
export function Segmented<K extends string>({ label, value, options, onChange }: {
  label: string; value: K; options: Option<K>[]; onChange: (value: K) => void;
}) {
  return (
    <div className="act-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Card({ title, note, side, className = '', children }: {
  title: string; note?: string; side?: ReactNode; className?: string; children: ReactNode;
}) {
  return (
    <section className={`act-card ${className}`}>
      <div className="act-head">
        <div><h2>{title}</h2>{note && <p className="act-sub">{note}</p>}</div>
        {side}
      </div>
      {children}
    </section>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <p className="act-empty"><b>{title}</b>{children}</p>;
}

type Tone = 'up' | 'down' | 'flat' | 'warn';
export function Chip({ tone = 'flat', title, children }: { tone?: Tone; title?: string; children: ReactNode }) {
  return <span className={`act-chip ${tone}`} title={title}>{children}</span>;
}

/** Los pasos de un recorrido, con su parte del total. team: cuántos son socios. */
export function Steps({ steps }: { steps: { label: string; value: number; team?: number }[] }) {
  const total = steps[0]?.value ?? 0;
  return steps.map(({ label, value, team = 0 }) => (
    <div key={label} className="act-step">
      <div><span>{label}</span><b>{number(value)} · {percent(value, total)}</b></div>
      <div className="act-track">
        <i style={{ width: `${total ? ((value - team) / total) * 100 : 0}%` }} />
        {team > 0 && <i className="team" title={`${team} de socios`} style={{ width: `${(team / total) * 100}%` }} />}
      </div>
    </div>
  ));
}

/** Una lista de a poco, con flechas. Para volver a la primera página al cambiar lo que se lista, cambiar su `key`. */
export function Paged<T>({ items, size = 8, children }: { items: T[]; size?: number; children: (page: T[]) => ReactNode }) {
  const [wanted, setPage] = useState(0);
  const last = Math.max(0, Math.ceil(items.length / size) - 1);
  const page = Math.min(wanted, last);
  const start = page * size;
  return (
    <>
      {children(items.slice(start, start + size))}
      {last > 0 && (
        <div className="act-pager">
          <span className="act-sub">{number(start + 1)} a {number(Math.min(items.length, start + size))} de {number(items.length)}</span>
          <div>
            <button type="button" className="act-square" aria-label="Anteriores" disabled={page === 0} onClick={() => setPage(page - 1)}><IoChevronBack aria-hidden /></button>
            <button type="button" className="act-square" aria-label="Siguientes" disabled={page === last} onClick={() => setPage(page + 1)}><IoChevronForward aria-hidden /></button>
          </div>
        </div>
      )}
    </>
  );
}

/** Espera, falla o contenido de un informe. */
export function Loaded<T>({ metric, children }: { metric: Metric<T>; children: (data: T) => ReactNode }) {
  if (metric.error && !metric.loading) return <NotificationBanner type="error" message={metric.error} />;
  if (!metric.data) return <LoadingSpinner />;
  return <div className={metric.loading ? 'act-updating' : undefined} aria-busy={metric.loading}>{children(metric.data)}</div>;
}
