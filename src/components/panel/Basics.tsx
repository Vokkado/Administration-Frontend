/** Piezas chicas que comparten las pestañas de Actividad. */
import { useState, type ReactNode } from 'react';
import { IoChevronBack, IoChevronForward } from 'react-icons/io5';
import { LoadingSpinner, NotificationBanner } from '../ui';
import type { Metric } from './useMetric';
import { Skeleton } from './Skeleton';
import { number, percent } from './text';

interface Option<K extends string> { value: K; label: string }

/** Dos o más opciones a la vista, una elegida. */
export function Segmented<K extends string>({ label, value, options, onChange }: {
  label: string; value: K; options: Option<K>[]; onChange: (value: K) => void;
}) {
  return (
    <div className="vk-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Card({ title, note, side, className = '', children }: {
  title: string; note?: ReactNode; side?: ReactNode; className?: string; children: ReactNode;
}) {
  return (
    <section className={`vk-card ${className}`}>
      <div className="vk-head">
        <div><h2>{title}</h2>{note && <p className="vk-sub">{note}</p>}</div>
        {side}
      </div>
      {children}
    </section>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <p className="vk-empty"><b>{title}</b>{children}</p>;
}

type Tone = 'up' | 'down' | 'flat' | 'warn';
export function Chip({ tone = 'flat', title, children }: { tone?: Tone; title?: string; children: ReactNode }) {
  return <span className={`vk-chip ${tone}`} title={title}>{children}</span>;
}

export function Difference({ value, previous }: { value: number; previous: number }) {
  const d = value - previous;
  return <Chip tone={d > 0 ? 'up' : d < 0 ? 'down' : 'flat'} title={`En el período anterior: ${number(previous)}`}>{d === 0 ? 'Igual' : `${d > 0 ? '▲' : '▼'} ${number(Math.abs(d))}`}</Chip>;
}

/** Los pasos de un recorrido, con su parte del total. team: cuántos son socios. */
export function Steps({ steps }: { steps: { label: string; value: number; team?: number }[] }) {
  const total = steps[0]?.value ?? 0;
  return steps.map(({ label, value, team = 0 }) => (
    <div key={label} className="vk-step">
      <div><span>{label}</span><b>{number(value)} · {percent(value, total)}</b></div>
      <div className="vk-track">
        <i style={{ width: `${total ? ((value - team) / total) * 100 : 0}%` }} />
        {team > 0 && <i className="team" title={`${team} de socios`} style={{ width: `${(team / total) * 100}%` }} />}
      </div>
    </div>
  ));
}

export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (page: number) => void }) {
  const last = Math.max(0, Math.ceil(total / size) - 1);
  if (last === 0) return null;
  const start = page * size;
  return (
    <div className="vk-pager">
      <span className="vk-sub">{number(start + 1)} a {number(Math.min(total, start + size))} de {number(total)}</span>
      <div>
        <button type="button" className="vk-square" aria-label="Anteriores" disabled={page === 0} onClick={() => onPage(page - 1)}><IoChevronBack aria-hidden /></button>
        <button type="button" className="vk-square" aria-label="Siguientes" disabled={page >= last} onClick={() => onPage(page + 1)}><IoChevronForward aria-hidden /></button>
      </div>
    </div>
  );
}

/** Una lista de a poco, con flechas. Para volver a la primera página al cambiar lo que se lista, cambiar su `key`. */
export function Paged<T>({ items, size = 8, children }: { items: T[]; size?: number; children: (page: T[]) => ReactNode }) {
  const [wanted, setPage] = useState(0);
  const page = Math.min(wanted, Math.max(0, Math.ceil(items.length / size) - 1));
  return (
    <>
      {children(items.slice(page * size, (page + 1) * size))}
      <Pager page={page} size={size} total={items.length} onPage={setPage} />
    </>
  );
}

/** Espera, falla o contenido de un informe. skeleton: la forma de lo que va a venir, con las piezas de Skeleton. */
export function Loaded<T>({ metric, skeleton, children }: { metric: Metric<T>; skeleton?: ReactNode; children: (data: T) => ReactNode }) {
  if (metric.error && !metric.loading) return <NotificationBanner type="error" message={metric.error} />;
  if (!metric.data) return skeleton ? <Skeleton>{skeleton}</Skeleton> : <LoadingSpinner />;
  return <div className={metric.loading ? 'vk-arrived vk-updating' : 'vk-arrived'} aria-busy={metric.loading}>{children(metric.data)}</div>;
}
