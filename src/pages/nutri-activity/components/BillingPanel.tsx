import { BarBones, Bars, Bone, Card, count, Empty, FigureBones, Figures, Loaded, number, useMetric } from '../../../components/panel';
import type { Period } from '../../../services/appMetrics.service';
import { NutriMetricsService, type NutriBillingReport } from '../../../services/nutriMetrics.service';

const PLANS = { title: 'Qué plan tienen', note: 'Hoy, contando a todos' };
const MONEY = { title: 'Cobros', note: 'En estas fechas' };
const MOVES = { title: 'Suscripciones pagas', note: 'En estas fechas, sin los accesos que da Vokkado' };
const STATUS: [string, string][] = [['approved', 'Aprobados'], ['pending', 'Pendientes'], ['rejected', 'Rechazados']];
const MOVE_NAMES = ['altas', 'bajas', 'pagos sin terminar'];

export function BillingPanel({ period, includeTeam }: { period: Period; includeTeam: boolean }) {
  const report = useMetric(JSON.stringify([period, includeTeam]), () => NutriMetricsService.getBilling(period, includeTeam), 'No se pudieron cargar los planes y cobros. Probá de nuevo en unos segundos.');
  return (
    <Loaded metric={report} skeleton={(
      <div className="vk-grid three even">
        <Card {...PLANS}><BarBones names={3} /></Card>
        <Card {...MONEY}><p className="vk-big"><Bone width="4ch" /></p><BarBones names={3} /></Card>
        <Card {...MOVES}><FigureBones names={MOVE_NAMES} /></Card>
      </div>
    )}>
      {(data) => {
        const people = data.plans.reduce((n, p) => n + p.people, 0);
        return (
          <div className="vk-grid three even">
            <Card {...PLANS}>
              {people === 0 ? <Empty title="Todavía no hay nutricionistas" />
                : <Bars total={people} items={data.plans.map((p) => ({ label: `${p.name}${p.source === 'grant' ? ' (lo da Vokkado)' : ''}`, value: p.people }))} />}
            </Card>
            <Money data={data} />
            <Card {...MOVES}>
              <Figures items={[data.started, data.cancelled, data.unfinished].map((n, i) => [n, MOVE_NAMES[i]])} />
              <p className="vk-sub vk-after">{data.coupons === 0 ? 'Nadie usó un cupón.' : `${count(data.coupons, 'cupón usado', 'cupones usados')}.`}</p>
            </Card>
          </div>
        );
      }}
    </Loaded>
  );
}

const money = (amount: number, currency: string | null) => `${currency === 'USD' ? 'US$' : '$'} ${number(Math.round(amount))}`;

function Money({ data: { payments } }: { data: NutriBillingReport }) {
  const of = (status: string) => payments.filter((p) => p.status === status);
  const known = STATUS.map(([status, label]) => ({ label, value: of(status).reduce((n, p) => n + p.n, 0), idle: status !== 'approved' }));
  const total = payments.reduce((n, p) => n + p.n, 0);
  return (
    <Card {...MONEY}>
      {total === 0 ? <Empty title="Ningún cobro en estas fechas" /> : (
        <>
          <p className="vk-big">{of('approved').map((p) => money(p.amount, p.currency)).join(' + ') || '$ 0'}</p>
          <p className="vk-sub">cobrados, de {count(total, 'pago', 'pagos')}</p>
          <Bars total={total} items={known} />
        </>
      )}
    </Card>
  );
}
