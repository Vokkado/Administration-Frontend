import {
  addDays, BarBones, Bars, Bone, ChartBones, Card, Chip, count, dayMonth, Empty, LineChart, Loaded, longDay, today, useMetric,
} from '../../../components/panel';
import type { Period } from '../../../services/appMetrics.service';
import { StatisticsService, type AiCostReport } from '../../../services/statistics.service';

/** Desde este día los pedidos a la IA dejan registro de lo que costaron. */
const FIRST_COST = '2026-11-20';
const TOP = 5;
const dollars = (n: number) => `US$ ${n.toFixed(2).replace('.', ',')}`;

export function AiCosts({ period }: { period: Period }) {
  const report = useMetric(`${period.from}|${period.to}`, () => StatisticsService.getAiCosts(period), 'No se pudo leer el gasto en IA. Probá de nuevo en unos segundos.');
  return (
    <Card className="vk-below" title="Gasto en IA" note="Solo lo ven los administradores" side={<Chip>Se mide desde el {dayMonth(FIRST_COST)}</Chip>}>
      <Loaded metric={report} skeleton={(
        <div className="vk-map-grid vk-shine">
          <div><p className="vk-big"><Bone width="4.2ch" /></p><p className="vk-sub"><Bone width="180px" /></p><ChartBones small /></div>
          <div><BarBones names={TOP + 1} /></div>
        </div>
      )}>
        {(data) => (data.calls === 0 ? <Empty title="Sin gasto en estas fechas" /> : (
          <div className="vk-map-grid">
            <div>
              <p className="vk-big">{dollars(data.totalUsd)}</p>
              <p className="vk-sub">{count(data.calls, 'pedido', 'pedidos')} en estas fechas</p>
              <LineChart small name="Gasto por día, en dólares" live={period.to === today()} points={byDay(data, period)} />
            </div>
            <div><Bars format={dollars} items={byPart(data)} /></div>
          </div>
        ))}
      </Loaded>
    </Card>
  );
}

function byDay({ byDay: days }: AiCostReport, period: Period) {
  const spent = new Map(days.map((d) => [d.day, d.usd]));
  const last = period.to < today() ? period.to : today();
  const points = [];
  for (let day = period.from > FIRST_COST ? period.from : FIRST_COST; day <= last; day = addDays(day, 1)) {
    const usd = spent.get(day) ?? 0;
    points.push({ key: day, label: dayMonth(day), value: usd, tip: <><span>{longDay(day)}</span><b>{dollars(usd)}</b></> });
  }
  return points;
}

function byPart({ byCaller }: AiCostReport) {
  const rest = byCaller.slice(TOP).reduce((n, c) => n + c.usd, 0);
  return [...byCaller.slice(0, TOP).map((c) => ({ label: c.caller, value: c.usd })), ...(rest > 0 ? [{ label: 'Lo demás', value: rest, idle: true }] : [])];
}
