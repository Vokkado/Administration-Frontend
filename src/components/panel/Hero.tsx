import { useState, type ReactNode } from 'react';
import type { Period, SeriesGroup } from '../../services/appMetrics.service';
import type { StatsReport } from '../../services/statistics.service';
import { LineChart, type ChartPoint } from './LineChart';
import { Bone, ChartBones } from './Skeleton';
import { Chip, Difference, Segmented } from './Basics';
import { comparable, dayMonth, FIRST_DAY, monthName, previousOf, rangeText, today, whenText } from './period';
import { count, number } from './text';

const GROUPS: { value: SeriesGroup; label: string }[] = [{ value: 'day', label: 'Día' }, { value: 'week', label: 'Semana' }, { value: 'month', label: 'Mes' }];

export interface Measure<K extends string> {
  key: K;
  label: string;
  one: string;
  many: string;
  /** Qué cuenta, en dos o tres palabras: va debajo del número. */
  note: string | ((now: Record<K, number>) => string);
  /** Sale de los escaneos, que se guardan desde FIRST_DAY: antes no es cero, no se sabe. */
  fromScans?: boolean;
}

/** Lo que va arriba del gráfico (de qué color es cada línea y cómo agrupar) y el gráfico. */
export function PlotFrame({ period, before, team, group, onGroup, children }: {
  period: Period; before: Period | null; team: boolean; group: SeriesGroup; onGroup: (g: SeriesGroup) => void; children: ReactNode;
}) {
  return (
    <div className="vk-plot">
      <div className="vk-head">
        <div className="vk-legend">
          {team ? <><span><i />Usuarios</span><span><i className="team" />Socios</span></> : (
            <><span><i />{rangeText(period)}</span>{before && <span><i className="previous" />Antes: {rangeText(before)}</span>}</>
          )}
        </div>
        <Segmented label="Agrupar por" value={group} options={GROUPS} onChange={onGroup} />
      </div>
      {children}
    </div>
  );
}

/** Un número de arriba. change: cuánto cambió contra el período anterior. */
export function Kpi({ label, value, change, note, active, onClick }: {
  label: string; value: string; change?: ReactNode; note: ReactNode; active: boolean; onClick: () => void;
}) {
  return (
    <button type="button" className="vk-kpi" aria-pressed={active} onClick={onClick}>
      <span>{label}</span><strong>{value}{change}</strong><small>{note}</small>
    </button>
  );
}

/** Los números de arriba y su gráfico, mientras cargan. note: lo que va debajo del número, si ya se sabe. */
export function HeroBones({ items, chosen = 0, period, before, team, group, onGroup }: {
  items: { label: string; note?: string }[]; chosen?: number; period: Period; before: Period | null; team: boolean; group: SeriesGroup; onGroup: (g: SeriesGroup) => void;
}) {
  return (
    <section className="vk-card vk-hero">
      <div className="vk-kpis">
        {items.map(({ label, note }, i) => (
          <div key={label} className={`vk-kpi${i === chosen ? ' on' : ''}`}><span>{label}</span><strong><Bone width="2.2ch" /></strong><small>{note ?? <Bone width="96px" />}</small></div>
        ))}
      </div>
      <PlotFrame period={period} before={before} team={team} group={group} onGroup={onGroup}><ChartBones /></PlotFrame>
    </section>
  );
}

/** Hero todavía sin datos. */
export function HeroSkeleton<K extends string>({ measures, period, includeTeam, group, onGroup }: {
  measures: Measure<K>[]; period: Period; includeTeam: boolean; group: SeriesGroup; onGroup: (g: SeriesGroup) => void;
}) {
  const compare = comparable(period);
  return (
    <HeroBones items={measures.map((m) => ({ label: m.label, note: includeTeam || typeof m.note !== 'string' ? undefined : m.note }))}
      period={period} before={!includeTeam && compare ? previousOf(period) : null} team={includeTeam} group={group} onGroup={onGroup} />
  );
}

/** Los números de arriba y su gráfico: al tocar un número, el gráfico muestra ese. */
export function Hero<K extends string>({ report, measures, period, includeTeam, group, onGroup }: {
  report: StatsReport<K>; measures: Measure<K>[]; period: Period; includeTeam: boolean; group: SeriesGroup; onGroup: (g: SeriesGroup) => void;
}) {
  const [chosen, setChosen] = useState<K>(measures[0].key);
  const { key, label, one, many, fromScans } = measures.find((m) => m.key === chosen)!;
  const compare = comparable(period);
  const points = report.series.map((p): ChartPoint => {
    const unknown = fromScans && p.end < FIRST_DAY;
    const total = p.now[key];
    const team = p.team[key];
    const split = includeTeam && !unknown;
    const before = !includeTeam && compare ? p.before[key] : undefined;
    return {
      key: p.start,
      label: report.group === 'month' ? monthName(p.start).slice(0, 3) : dayMonth(p.start),
      value: unknown ? null : split ? total - team : total,
      team: split ? team : undefined,
      previous: before,
      tip: (
        <>
          <span>{whenText(p)}</span>
          <b>{unknown ? 'Todavía no se medía' : split ? `${number(total - team)} de usuarios · ${number(team)} de socios` : count(total, one, many)}</b>
          {before !== undefined && <span>Antes: {number(before)}</span>}
        </>
      ),
    };
  });
  const start = report.series[0]?.start ?? period.from;

  return (
    <section className="vk-card vk-hero">
      <div className="vk-kpis" role="group" aria-label="Qué ver en el gráfico">
        {measures.map((m) => (
          <Kpi key={m.key} label={m.label} value={number(report.now[m.key])} active={m.key === chosen} onClick={() => setChosen(m.key)}
            change={!includeTeam && compare && <Difference value={report.now[m.key]} previous={report.before[m.key]} />}
            note={includeTeam ? <Chip tone="warn">{number(report.team[m.key])} de socios</Chip> : typeof m.note === 'string' ? m.note : m.note(report.now)} />
        ))}
      </div>
      <PlotFrame period={{ from: start, to: period.to }} before={compare ? previousOf(period) : null} team={includeTeam} group={group} onGroup={onGroup}>
        <LineChart points={points} name={`${label} por fecha`} live={period.to === today()} />
      </PlotFrame>
    </section>
  );
}
