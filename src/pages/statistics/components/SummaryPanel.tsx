import { useState, type ReactNode } from 'react';
import { IoBarcodeOutline, IoChevronForward, IoNotificationsOutline, IoSearchOutline, IoWarningOutline } from 'react-icons/io5';
import {
  Bone, Card, type ChartPoint, Chip, comparable, count, dayMonth, defaultGroup, Difference, Empty, FIRST_DAY, HeroBones, initials, Kpi,
  LineChart, LineBones, Loaded, monthName, number, percent, PlotFrame, previousOf, StepBones, Steps, today, useMetric, whenText,
} from '../../../components/panel';
import {
  AppMetricsService, type ActivityReport, type NotificationsReport, type PeopleFilters, type SeriesGroup,
} from '../../../services/appMetrics.service';
import type { ActivityTab } from '../ActivityPage';
import type { Pending } from './missing';
import { UsageCard } from './UsageCard';

type Measure = 'active' | 'scans' | 'opened' | 'signups' | 'uploads';
const MEASURES: { key: Measure; label: string; note?: string; one: string; many: string }[] = [
  { key: 'active', label: 'Usuarios activos', note: 'Miraron algún producto', one: 'persona miró algún producto', many: 'personas miraron algún producto' },
  { key: 'scans', label: 'Escaneos', note: 'Contando repetidos', one: 'escaneo', many: 'escaneos' },
  { key: 'opened', label: 'Abrieron la app', one: 'persona abrió la app', many: 'personas abrieron la app' },
  { key: 'signups', label: 'Cuentas nuevas', note: 'En estas fechas', one: 'cuenta nueva', many: 'cuentas nuevas' },
  { key: 'uploads', label: 'Productos cargados', note: 'Desde la app', one: 'producto cargado', many: 'productos cargados' },
];
const FUNNEL = { title: 'Hasta dónde llegan', note: 'De los que se registraron en estas fechas' };
const FUNNEL_STEPS = ['Se registraron', 'Completaron el perfil', 'Miraron un producto', 'Volvieron otro día'];
const RETURN = { title: '¿Vuelven?', note: 'Por mes de registro' };
/** Qué no hicieron los que se quedaron en cada paso. */
const LOST = ['', 'completaron el perfil', 'miraron ningún producto', 'volvieron otro día'];

interface Props {
  filters: PeopleFilters;
  version: number;
  pending: Pending | null;
  /** Todavía falta alguno de los datos de "Para atender". */
  waiting: boolean;
  reach?: NotificationsReport['reach'];
  errors?: number;
  onGo: (tab: ActivityTab) => void;
}

export function SummaryPanel({ filters, version, pending, waiting, reach, errors, onGo }: Props) {
  const [measure, setMeasure] = useState<Measure>('active');
  const [group, setGroup] = useState<SeriesGroup>(() => defaultGroup(filters.period));
  const report = useMetric(JSON.stringify([filters, group, version]), () => AppMetricsService.getActivity(filters, group),
    'No se pudieron cargar las métricas. Probá de nuevo en unos segundos.');

  return (
    <Loaded metric={report} skeleton={(
      <>
        <HeroBones chosen={MEASURES.findIndex((m) => m.key === measure)} period={filters.period} team={filters.includeTeam} group={group} onGroup={setGroup}
          before={!filters.includeTeam && measure !== 'opened' && comparable(filters.period) ? previousOf(filters.period) : null}
          items={MEASURES.map(({ label, note }) => ({ label, note: filters.includeTeam ? undefined : note }))} />
        <div className="vk-grid three">
          <Card title="Para atender"><TodoBones /></Card>
          <Card {...FUNNEL}><StepBones labels={FUNNEL_STEPS} /><p className="vk-drop"><Bone width="70%" /></p></Card>
          <Card {...RETURN}>
            <table className="vk-heat">
              <ReturnHead />
              <tbody>{[0, 1, 2, 3, 4, 5].map((i) => <tr key={i}><th scope="row"><Bone width="84%" /></th><td className="vk-block" /><td className="vk-block" /><td className="vk-block" /></tr>)}</tbody>
            </table>
          </Card>
        </div>
      </>
    )}>
      {(data) => (
        <>
          <section className="vk-card vk-hero">
            <div className="vk-kpis" role="group" aria-label="Qué ver en el gráfico">
              {MEASURES.map((m) => <ActivityKpi key={m.key} measure={m} data={data} filters={filters} active={measure === m.key} onClick={() => setMeasure(m.key)} />)}
            </div>
            <Plot data={data} filters={filters} measure={measure} group={group} onGroup={setGroup} />
          </section>
          <div className="vk-grid three">
            <Todo pending={pending} waiting={waiting} reach={reach} errors={errors} onGo={onGo} />
            <Funnel data={data} />
            <Return data={data} filters={filters} />
          </div>
          <UsageCard filters={filters} version={version} />
          {data.adminScanner && <AdminScanner data={data.adminScanner} />}
        </>
      )}
    </Loaded>
  );
}

function ActivityKpi({ measure, data, filters, active, onClick }: {
  measure: (typeof MEASURES)[number]; data: ActivityReport; filters: PeopleFilters; active: boolean; onClick: () => void;
}) {
  const { key, label } = measure;
  const change = !data.team && key !== 'opened' && comparable(filters.period) && <Difference {...data[key]} />;
  const value = key === 'opened' ? data.opens.value : data[key].value;
  let note: ReactNode;
  if (value === null) note = data.opens.since ? `Se mide desde el ${dayMonth(data.opens.since)}` : 'Todavía no se mide';
  else if (data.team) note = <Chip tone="warn">{number(data.team[key])} de socios</Chip>;
  else if (key === 'opened') note = `${number(data.opens.noScan)} no miraron nada`;
  else note = measure.note;
  return <Kpi label={label} value={value === null ? '–' : number(value)} change={change} note={note} active={active} onClick={onClick} />;
}

function Plot({ data, filters, measure, group, onGroup }: {
  data: ActivityReport; filters: PeopleFilters; measure: Measure; group: SeriesGroup; onGroup: (g: SeriesGroup) => void;
}) {
  const { one, many, label } = MEASURES.find((m) => m.key === measure)!;
  // Las aperturas se guardan hace poco: no hay período anterior para comparar.
  const compare = !data.team && measure !== 'opened' && comparable(filters.period);
  const points = data.series.map((p): ChartPoint => {
    // Antes del primer día no se guardaban los escaneos: no es que fueran cero.
    const unknown = (measure === 'active' || measure === 'scans') && p.end < FIRST_DAY;
    const total = unknown ? null : p[measure];
    const team = total === null ? undefined : p.team?.[measure];
    const before = compare ? p.previous[measure] : undefined;
    return {
      key: p.start,
      label: data.group === 'month' ? monthName(p.start).slice(0, 3) : dayMonth(p.start),
      value: total === null ? null : total - (team ?? 0),
      team,
      previous: before,
      tip: (
        <>
          <span>{whenText(p)}</span>
          <b>{total === null ? 'Todavía no se medía' : team !== undefined ? `${number(total - team)} de usuarios · ${number(team)} de socios` : count(total, one, many)}</b>
          {before !== undefined && <span>Antes: {number(before)}</span>}
        </>
      ),
    };
  });

  return (
    <PlotFrame period={filters.period} before={compare ? previousOf(filters.period) : null} team={!!data.team} group={group} onGroup={onGroup}>
      <LineChart points={points} name={`${label} por fecha`} live={filters.period.to === today()} />
      {measure === 'opened' && <p className="vk-sub">Puede faltar gente: no se guarda la apertura de quien no aceptó la política de privacidad nueva.</p>}
      {measure === 'uploads' && <p className="vk-sub">Los que cargó una persona y no se rechazaron. No incluye los importados de los súper.</p>}
    </PlotFrame>
  );
}

function TodoBones() {
  return (
    <ul className="vk-todo">
      {[0, 1, 2].map((i) => <li key={i}><button type="button" disabled><span className="vk-icon vk-block" /><LineBones i={i} /></button></li>)}
    </ul>
  );
}

function Todo({ pending, waiting, reach, errors = 0, onGo }: Pick<Props, 'pending' | 'waiting' | 'reach' | 'errors' | 'onGo'>) {
  const codes = pending?.missing.length ?? 0;
  const searches = pending?.noMatch.length ?? 0;
  const items: { n: number; icon: ReactNode; tone: string; title: string; note: string; tab: ActivityTab }[] = [
    { n: codes, icon: <IoBarcodeOutline />, tone: '', title: count(codes, 'código que no tenemos', 'códigos que no tenemos'), note: 'Los escanearon y no estaban', tab: 'faltan' },
    { n: searches, icon: <IoSearchOutline />, tone: 'warn', title: count(searches, 'búsqueda sin resultado', 'búsquedas sin resultado'), note: 'Lo que escribieron y no apareció', tab: 'faltan' },
    { n: reach ? reach.people - reach.on : 0, icon: <IoNotificationsOutline />, tone: 'warn', title: `${count(reach ? reach.people - reach.on : 0, 'persona', 'personas')} sin notificaciones`, note: `De ${number(reach?.people ?? 0)} que usaron la app`, tab: 'avisos' },
    { n: errors, icon: <IoWarningOutline />, tone: 'bad', title: count(errors, 'error del servidor', 'errores del servidor'), note: 'En estas fechas', tab: 'errores' },
  ];
  const open = items.filter((i) => i.n > 0);
  return (
    <Card title="Para atender">
      {waiting ? <div className="vk-shine"><TodoBones /></div> : open.length === 0 ? <Empty title="Nada pendiente">No hay nada para atender en estas fechas.</Empty> : (
        <ul className="vk-todo">
          {open.map((i) => (
            <li key={i.title}>
              <button type="button" onClick={() => onGo(i.tab)}>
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

function Funnel({ data }: { data: ActivityReport }) {
  const { funnel: f, team } = data;
  const steps = [
    { label: FUNNEL_STEPS[0], value: f.signups, team: team?.funnel.signups },
    { label: FUNNEL_STEPS[1], value: f.profiled, team: team?.funnel.profiled },
    { label: FUNNEL_STEPS[2], value: f.scanned, team: team?.funnel.scanned },
    { label: FUNNEL_STEPS[3], value: f.repeated, team: team?.funnel.repeated },
  ];
  const drops = steps.map((s, i) => (i ? steps[i - 1].value - s.value : 0));
  const worst = drops.indexOf(Math.max(...drops));
  return (
    <Card {...FUNNEL}>
      {f.signups === 0 ? <Empty title="Nadie se registró en estas fechas">Probá con un período más largo.</Empty> : (
        <>
          <Steps steps={steps} />
          {drops[worst] > 0 && <p className="vk-drop">El corte más grande: <b>{number(drops[worst])} de {number(steps[worst - 1].value)}</b> no {LOST[worst]}.</p>}
        </>
      )}
    </Card>
  );
}

function Return({ data, filters }: { data: ActivityReport; filters: PeopleFilters }) {
  const { before, lost } = data.churn;
  return (
    <Card {...RETURN} side={comparable(filters.period) && before > 0 && (
      <Chip tone={lost / before > 0.5 ? 'down' : 'flat'} title={`${lost} de los ${before} activos del período anterior no volvieron`}>{percent(lost, before)} no volvió</Chip>
    )}>
      <table className="vk-heat">
        <ReturnHead />
        <tbody>
          {data.cohorts.map((c) => (
            <tr key={c.month}>
              <th scope="row">{monthName(`${c.month}-01`)}<small>{count(c.signups, 'cuenta', 'cuentas')}</small></th>
              <Heat value={c.scanned} of={c.signups} /><Heat value={c.week1} of={c.signups} /><Heat value={c.month1} of={c.signups} />
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function ReturnHead() {
  return <thead><tr><th>Mes</th><th>Miraron un producto</th><th>Volvieron 1.ª semana</th><th>Volvieron días 8 a 30</th></tr></thead>;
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

function AdminScanner({ data }: { data: NonNullable<ActivityReport['adminScanner']> }) {
  return (
    <Card className="vk-below" title="Escáner admin" note="El del botón naranja de la app. No suma en los escaneos." side={<Chip tone="warn">{count(data.scans, 'escaneo', 'escaneos')}</Chip>}>
      {data.people.length === 0 ? <Empty title="Nadie lo usó en estas fechas" /> : (
        <ul className="vk-rows">
          {data.people.map((p) => (
            <li key={p.id}>
              <span className="vk-avatar team" aria-hidden>{initials(p.name || '?')}</span>
              <span className="vk-grow"><b>{p.name || 'Sin nombre'}</b><span className="vk-sub">{count(p.products, 'producto', 'productos')} · {number(p.withPhotos)} con fotos mandadas</span></span>
              <b>{count(p.scans, 'escaneo', 'escaneos')}</b>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
