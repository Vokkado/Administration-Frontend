/**
 * Seguridad (2026-12-23): quién entró al panel, quién quiso entrar sin permiso y qué ataques llegaron al servidor.
 * Solo administradores: muestra direcciones y mails.
 */
import { useState, type ReactNode } from 'react';
import { IoBan, IoBugOutline, IoChevronDown, IoEnterOutline, IoKeyOutline, IoWarningOutline } from 'react-icons/io5';
import {
  addDays, agoText, Card, ChartBones, type ChartPoint, Chip, count, dayMonth, daysIn, Empty, hourText, Kpi, LineChart, Loaded, localDay, longDay, monthName,
  nameOf, number, Paged, PanelPage, PanelTop, PeriodPicker, RowBones, times, today, useMetric,
} from '../../components/panel';
import { describeBrowser } from '../../modules/auth/services/sessions.service';
import type { Period } from '../../services/appMetrics.service';
import '../statistics/Statistics.css';
import { SecurityService, type SecurityEvent, type SecurityKind, type SecurityReport } from '../../services/security.service';

type GroupKey = 'entradas' | 'permiso' | 'fallidos' | 'raros' | 'bots';
interface Group { key: GroupKey; label: string; note: string; kinds: SecurityKind[]; icon: ReactNode; empty: string }

const GROUPS: Group[] = [
  { key: 'entradas', label: 'Entradas al panel', note: 'con permiso', kinds: ['panel_login'], icon: <IoEnterOutline />, empty: 'Nadie entró al panel en estas fechas' },
  { key: 'permiso', label: 'Sin permiso', note: 'quisieron entrar', kinds: ['panel_denied', 'forbidden'], icon: <IoBan />, empty: 'Nadie quiso entrar sin permiso' },
  { key: 'fallidos', label: 'Ingresos fallidos', note: 'contraseña o Google', kinds: ['password_fail', 'login_fail'], icon: <IoKeyOutline />, empty: 'Ningún ingreso fallido' },
  { key: 'raros', label: 'Pedidos sospechosos', note: 'sesiones falsas o copiar productos', kinds: ['catalog_copy', 'many_accounts', 'bad_token', 'closed_session', 'rate_limited'], icon: <IoWarningOutline />, empty: 'Ningún pedido sospechoso' },
  { key: 'bots', label: 'Bots', note: 'buscan archivos que no existen', kinds: ['probe'], icon: <IoBugOutline />, empty: 'Ningún bot en estas fechas' },
];

const WHAT: Record<SecurityKind, string> = {
  panel_login: 'Entró al panel',
  panel_denied: 'Quiso entrar al panel sin permiso',
  password_fail: 'Mail o contraseña mal',
  login_fail: 'Google rechazó el ingreso',
  bad_token: 'Usó una sesión falsa o alterada',
  forbidden: 'Pidió algo para lo que no tiene permiso',
  closed_session: 'Usó una sesión que ya estaba cerrada',
  catalog_copy: 'Llegó al tope de productos por día',
  many_accounts: 'Se crearon muchas cuentas en una hora',
  probe: 'Buscó archivos que no existen',
  rate_limited: 'Hizo demasiados pedidos y se lo frenó',
};
const ROLES: Record<string, string> = { admin: 'Administrador', admin_nutritionist: 'Editor de catálogo', nutritionist: 'Nutricionista' };

const lastMonth = (): Period => ({ from: addDays(today(), -29), to: today() });

/** Por día o, si el período es largo, por mes. En null lo anterior a que se empezara a registrar. */
function chartOf(report: SecurityReport, group: Group, period: Period): ChartPoint[] {
  const byMonth = daysIn(period) > 62;
  const sums = new Map<string, number>();
  for (let i = 0; i < daysIn(period); i++) {
    const day = addDays(period.from, i);
    sums.set(byMonth ? day.slice(0, 7) : day, 0);
  }
  for (const d of report.days) {
    const key = byMonth ? d.day.slice(0, 7) : d.day;
    if (group.kinds.includes(d.kind)) sums.set(key, (sums.get(key) ?? 0) + d.times);
  }
  const since = report.since ? localDay(report.since) : today();
  return [...sums].map(([key, n]) => {
    const unknown = key < (byMonth ? since.slice(0, 7) : since);
    const first = byMonth ? `${key}-01` : key;
    return {
      key, value: unknown ? null : n, label: byMonth ? monthName(first).slice(0, 3) : dayMonth(key),
      tip: <><span>{byMonth ? monthName(first) : longDay(key)}</span><b>{unknown ? 'Todavía no se registraba' : times(n)}</b></>,
    };
  });
}

function EventRow({ event: e, icon }: { event: SecurityEvent; icon: ReactNode }) {
  const who = e.name || e.email;
  return (
    <li>
      <details className="vk-details">
        <summary>
          <span className={`vk-icon${e.alerted ? ' bad' : ''}`} aria-hidden>{icon}</span>
          <span className="vk-grow">
            <b>{who ? nameOf(e) : WHAT[e.kind]}</b>
            <span className="vk-sub">{who ? `${WHAT[e.kind]} · ` : ''}{agoText(e.last)}, {hourText(e.last)}{e.kind === 'panel_login' ? '' : ` · ${times(e.times)}`}</span>
          </span>
          {e.alerted && <Chip tone="down">Revisar</Chip>}<IoChevronDown aria-hidden className="vk-caret" />
        </summary>
        <p className="vk-sub">
          {e.email && <>{e.email}<br /></>}
          {e.ip === 'varias direcciones' ? 'Desde muchas direcciones a la vez' : `Dirección: ${e.ip}`}
          {e.userAgent && <><br />{describeBrowser(e.userAgent).deviceName}</>}
        </p>
        {e.paths.length > 0 && e.kind !== 'panel_login' && e.kind !== 'panel_denied' && <pre className="vk-code">{e.paths.join('\n')}</pre>}
      </details>
    </li>
  );
}

export function SecurityPage() {
  const [period, setPeriod] = useState(lastMonth);
  const [chosen, setChosen] = useState<GroupKey>('entradas');
  const group = GROUPS.find((g) => g.key === chosen)!;
  const report = useMetric(`${period.from}|${period.to}|${chosen}`, () => SecurityService.getReport(period, group.kinds), 'No se pudo cargar el registro de seguridad. Probá de nuevo en unos segundos.');

  return (
    <PanelPage>
      <PanelTop title="Seguridad"><PeriodPicker value={period} onChange={setPeriod} /></PanelTop>
      <Loaded metric={report} skeleton={(
        <>
          <section className="vk-card vk-hero">
            <div className="vk-kpis">{GROUPS.map((g) => <Kpi key={g.key} label={g.label} value="–" note={g.note} active={g.key === chosen} onClick={() => setChosen(g.key)} />)}</div>
            <div className="vk-plot"><ChartBones /></div>
          </section>
          <div className="vk-grid two top vk-below">
            <Card title={group.label}><RowBones rows={6} shape="icon" /></Card>
            <Card title="Cambios de permisos"><RowBones rows={4} /></Card>
          </div>
        </>
      )}>
        {(data) => {
          const sum = (g: Group) => data.totals.filter((t) => g.kinds.includes(t.kind));
          return (
            <>
              <section className="vk-card vk-hero">
                <div className="vk-kpis" role="group" aria-label="Qué ver">
                  {GROUPS.map((g) => {
                    const alerts = sum(g).reduce((n, t) => n + t.alerts, 0);
                    return (
                      <Kpi key={g.key} label={g.label} value={number(sum(g).reduce((n, t) => n + t.times, 0))} active={g.key === chosen} onClick={() => setChosen(g.key)}
                        note={alerts ? <Chip tone="down">{count(alerts, 'aviso', 'avisos')}</Chip> : g.note} />
                    );
                  })}
                </div>
                <div className="vk-plot"><LineChart points={chartOf(data, group, period)} name={group.label} live={period.to === today()} /></div>
              </section>
              <div className="vk-grid two top vk-below">
                <Card title={group.label} note={data.since ? `Se registra desde el ${dayMonth(localDay(data.since))}. Se guarda 90 días.` : 'Se guarda 90 días.'}>
                  {data.events.length === 0 ? <Empty title={group.empty} /> : (
                    <Paged key={`${chosen}|${period.from}|${period.to}`} items={data.events} size={8}>
                      {(page) => <ul className="vk-rows">{page.map((e) => <EventRow key={e.id} event={e} icon={group.icon} />)}</ul>}
                    </Paged>
                  )}
                </Card>
                <Card title="Cambios de permisos" note="Quién dio o sacó un rol">
                  {data.roles.length === 0 ? <Empty title="Ningún cambio en estas fechas" /> : (
                    <Paged items={data.roles} size={8}>
                      {(page) => (
                        <ul className="vk-rows">
                          {page.map((r) => (
                            <li key={r.id}>
                              <span className="vk-grow"><b>{r.target ?? 'Cuenta borrada'}</b><span className="vk-sub">{r.by ? `Lo hizo ${r.by}` : 'Lo hizo el sistema'} · {agoText(r.at)}, {hourText(r.at)}</span></span>
                              <Chip tone={r.role === 'admin' && r.action === 'grant' ? 'warn' : 'flat'}>{r.action === 'grant' ? '+' : '−'} {ROLES[r.role] ?? r.role}</Chip>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Paged>
                  )}
                </Card>
              </div>
            </>
          );
        }}
      </Loaded>
    </PanelPage>
  );
}
