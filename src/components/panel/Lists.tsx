import type { ReactNode } from 'react';
import { IoChevronForward } from 'react-icons/io5';
import { Card, Empty } from './Basics';
import { monthName } from './period';
import { Bone, LineBones } from './Skeleton';
import { count, percent } from './text';

export function TodoBones() {
  return (
    <ul className="vk-todo">
      {[0, 1, 2].map((i) => <li key={i}><button type="button" disabled><span className="vk-icon vk-block" /><LineBones i={i} /></button></li>)}
    </ul>
  );
}

export interface TodoItem { n: number; icon: ReactNode; tone: '' | 'warn' | 'bad'; title: string; note: string; onOpen: () => void }

/** Lo que alguien tiene que mirar. Lo que está en cero no aparece. */
export function Todo({ items, waiting = false, empty }: { items: TodoItem[]; waiting?: boolean; empty: string }) {
  const open = items.filter((i) => i.n > 0);
  return (
    <Card title="Para atender">
      {waiting ? <div className="vk-shine"><TodoBones /></div> : open.length === 0 ? <Empty title="Nada pendiente">{empty}</Empty> : (
        <ul className="vk-todo">
          {open.map((i) => (
            <li key={i.title}>
              <button type="button" onClick={i.onOpen}>
                <span className={`vk-icon ${i.tone}`} aria-hidden>{i.icon}</span>
                <span className="vk-grow"><b>{i.title}</b><span className="vk-sub">{i.note}</span></span>
                <IoChevronForward aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Por mes de registro, cuántos hicieron cada cosa. null: todavía no pasaron los días para saberlo. */
export function Cohorts({ columns, rows }: { columns: string[]; rows?: { month: string; signups: number; values: (number | null)[] }[] }) {
  return (
    <table className="vk-heat">
      <thead><tr><th>Mes</th>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>
        {rows ? rows.map(({ month, signups, values }) => (
          <tr key={month}>
            <th scope="row">{monthName(`${month}-01`)}<small>{count(signups, 'cuenta', 'cuentas')}</small></th>
            {values.map((value, i) => <Heat key={columns[i]} value={value} of={signups} />)}
          </tr>
        )) : [0, 1, 2, 3, 4, 5].map((i) => <tr key={i}><th scope="row"><Bone width="84%" /></th>{columns.map((c) => <td key={c} className="vk-block" />)}</tr>)}
      </tbody>
    </table>
  );
}

function Heat({ value, of }: { value: number | null; of: number }) {
  if (value === null) return <td className="ongoing">en curso</td>;
  const part = of ? value / of : 0;
  const strength = part ? Math.min(1, 0.06 + part / 0.6) : 0.04;
  return (
    <td title={`${value} de ${of}`} style={{ background: `color-mix(in srgb, var(--color-accent) ${Math.round(strength * 100)}%, transparent)`, color: strength > 0.74 ? 'var(--color-on-accent)' : strength > 0.38 ? '#111' : undefined }}>
      {percent(value, of)}
    </td>
  );
}
