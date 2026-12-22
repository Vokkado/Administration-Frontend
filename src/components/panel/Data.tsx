/** Piezas que comparten Usuarios, Productos e Insignias. */
import { useState, type ReactNode } from 'react';
import { IoArrowDown, IoBarcodeOutline, IoSearchOutline } from 'react-icons/io5';
import type { MonthCount, Page, WhoReport } from '../../services/statistics.service';
import { LineChart } from './LineChart';
import { Empty, Loaded, Pager } from './Basics';
import { monthName } from './period';
import { Bone, PagerBones, TextBone } from './Skeleton';
import { count, number, percent } from './text';
import type { Metric } from './useMetric';

/** Barras acostadas. Con `total`, además del número va la parte. */
export function Bars({ items, total, format = number }: {
  items: { label: string; value: number; idle?: boolean }[]; total?: number; format?: (n: number) => string;
}) {
  const max = Math.max(...items.map((i) => i.value)) || 1;
  return items.map(({ label, value, idle }) => (
    <div key={label} className="vk-bar">
      <div><span>{label}</span><b>{format(value)}{total !== undefined && ` · ${percent(value, total)}`}</b></div>
      <div className="vk-track thin">{value > 0 && <i className={idle ? 'idle' : undefined} style={{ width: `${(value / max) * 100}%` }} />}</div>
    </div>
  ));
}

/** Una sola barra partida en colores, con sus números abajo. */
export function Stack({ items }: { items: { label: string; value: number; color: string }[] }) {
  const total = items.reduce((n, i) => n + i.value, 0);
  if (total === 0) return <Empty title="Sin escaneos en estas fechas" />;
  return (
    <>
      <div className="vk-stack" aria-hidden>
        {items.filter((i) => i.value > 0).map((i) => <i key={i.label} style={{ flex: i.value, background: i.color }} />)}
      </div>
      <ul className="vk-stack-list">
        {items.map((i) => <li key={i.label}><i style={{ background: i.color }} /><span>{i.label}</span><b>{number(i.value)} · {percent(i.value, total)}</b></li>)}
      </ul>
    </>
  );
}

const AGE_TEXT: Record<string, string> = { '<18': '< 18' };

/** Mujeres y hombres por edad. */
export function Pyramid({ data }: { data: WhoReport }) {
  const max = Math.max(1, ...data.ages.flatMap((a) => [a.female, a.male]));
  const width = (n: number) => ({ width: `${(n / max) * 78}%` });
  return (
    <>
      <table className="vk-pyramid">
        <thead><tr><th scope="col"><i />Mujeres</th><td /><th scope="col"><i className="idle" />Hombres</th></tr></thead>
        <tbody>
          {data.ages.map((a) => (
            <tr key={a.age}>
              <td><div><b>{number(a.female)}</b><i style={width(a.female)} /></div></td>
              <th scope="row">{AGE_TEXT[a.age] ?? a.age.replace('-', ' a ').replace('55+', '55 o más')}</th>
              <td><div><i className="idle" style={width(a.male)} /><b>{number(a.male)}</b></div></td>
            </tr>
          ))}
        </tbody>
      </table>
      {data.unknown > 0 && <p className="vk-sub vk-after">{data.unknown === 1 ? 'Otra persona no dijo su edad o género, o eligió otro.' : `Otras ${number(data.unknown)} personas no dijeron su edad o género, o eligieron otro.`}</p>}
    </>
  );
}

export function MonthChart({ months }: { months: MonthCount[] }) {
  return (
    <LineChart small live name="Escaneos por mes" points={months.map(({ month, n }) => ({
      key: month, label: monthName(month).slice(0, 3), value: n, tip: <><span>{monthName(month)}</span><b>{count(n, 'escaneo', 'escaneos')}</b></>,
    }))} />
  );
}

export function Figures({ items }: { items: [number, string][] }) {
  return <dl className="vk-figures">{items.map(([n, label]) => <div key={label}><dd>{number(n)}</dd><dt>{label}</dt></div>)}</dl>;
}

export function SearchBox({ placeholder, value, onChange }: { placeholder: string; value: string; onChange: (text: string) => void }) {
  return (
    <div className="vk-search">
      <IoSearchOutline aria-hidden />
      <input className="vk-input" type="search" placeholder={placeholder} aria-label={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function ProductPhoto({ src, big = false }: { src: string | null; big?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  const className = `vk-photo${big ? ' big' : ''}`;
  if (!src || failed === src) return <span className={className}><IoBarcodeOutline aria-hidden /></span>;
  return <img className={className} src={src} alt="" loading="lazy" onError={() => setFailed(src)} />;
}

interface Column<T, S extends string> {
  sort?: S; label: string; cell: (row: T) => ReactNode; zero?: (row: T) => boolean; className?: string;
  /** Lo que se ve mientras carga, si no es un número. */
  bone?: ReactNode;
}

/**
 * Tabla ordenada y paginada por el servidor. En el celular quedan la primera columna y la que ordena: las demás se ven al
 * tocar la fila.
 */
export function RankTable<T extends { id: string }, S extends string>({ metric, first, columns, sort, onSort, page, size, onPage, onOpen, empty }: {
  metric: Metric<Page<T>>; first: { label: string; cell: (row: T) => ReactNode; bone: ReactNode; like: [string, string] }; columns: Column<T, S>[]; sort: S; onSort: (s: S) => void;
  page: number; size: number; onPage: (page: number) => void; onOpen: (row: T) => void; empty: ReactNode;
}) {
  const hidden = (c: Column<T, S>) => `${c.className ?? ''}${c.sort === sort ? ' on' : ' extra'}`;
  const table = (rows: ReactNode) => (
    <table className="vk-table">
      <thead>
        <tr>
          <th scope="col">{first.label}</th>
          {columns.map((c) => (
            <th key={c.label} scope="col" className={hidden(c)} aria-sort={c.sort === sort ? 'descending' : undefined}>
              {c.sort ? <button type="button" onClick={() => onSort(c.sort!)}>{c.label}{c.sort === sort && <IoArrowDown aria-hidden />}</button> : c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{rows}</tbody>
    </table>
  );
  return (
    <Loaded metric={metric} skeleton={(
      <div className="vk-shine">
        {table(Array.from({ length: size }, (_, i) => (
          <tr key={i}>
            <td><span className="vk-who">{first.bone}<span className="vk-grow"><b><TextBone like={first.like[0]} /></b><span className="vk-sub"><TextBone like={first.like[1]} /></span></span></span></td>
            {columns.map((c) => <td key={c.label} className={hidden(c)}>{c.bone ?? <Bone width="26px" />}</td>)}
          </tr>
        )))}
        <PagerBones />
      </div>
    )}>
      {({ items, total }) => (items.length === 0 ? empty : (
        <>
          {table(items.map((row) => (
            <tr key={row.id} onClick={() => onOpen(row)}>
              <td><button type="button" className="vk-who">{first.cell(row)}</button></td>
              {columns.map((c) => <td key={c.label} className={`${hidden(c)}${c.zero?.(row) ? ' zero' : ''}`}>{c.cell(row)}</td>)}
            </tr>
          )))}
          <Pager page={page} size={size} total={total} onPage={onPage} />
        </>
      ))}
    </Loaded>
  );
}
