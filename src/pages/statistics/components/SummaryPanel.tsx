import { useState, type ReactNode } from 'react';
import { IoBarcodeOutline, IoNotificationsOutline, IoSearchOutline, IoWarningOutline } from 'react-icons/io5';
import {
  Bone, Card, type ChartPoint, Chip, Cohorts, comparable, count, dayMonth, defaultGroup, Difference, Empty, FIRST_DAY, HeroBones, initials, Kpi,
  LineChart, Loaded, monthName, number, percent, PlotFrame, previousOf, StepBones, Steps, today, Todo, TodoBones, useMetric, whenText,
} from '../../../components/panel';
import {
  AppMetricsService, type ActivityReport, type NotificationsReport, type PeopleFilters, type SeriesGroup,
} from '../../../services/appMetrics.service';
import type { ActivityTab } from '../ActivityPage';
import type { Pending } from './missing';
import { HealthBones, HealthCard } from './HealthCard';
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
const FUNNEL_STEPS = ['Se registraron', 'Miraron un producto', 'Contestaron sobre su salud', 'Volvieron otro día'];
const RETURN = { title: '¿Vuelven?', note: 'Por mes de registro' };
const RETURN_COLUMNS = ['Miraron un producto', 'Volvieron 1.ª semana', 'Volvieron días 8 a 30'];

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
            <Cohorts columns={RETURN_COLUMNS} />
          </Card>
        </div>
        <HealthBones />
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
            <Pendings pending={pending} waiting={waiting} reach={reach} errors={errors} onGo={onGo} />
            <Funnel data={data} />
            <Return data={data} filters={filters} />
          </div>
          {data.health && <HealthCard health={data.health} scanned={data.funnel.scanned} />}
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

function Pendings({ pending, waiting, reach, errors = 0, onGo }: Pick<Props, 'pending' | 'waiting' | 'reach' | 'errors' | 'onGo'>) {
  const codes = pending?.missing.length ?? 0;
  const searches = pending?.noMatch.length ?? 0;
  const quiet = reach ? reach.people - reach.on : 0;
  return (
    <Todo waiting={waiting} empty="No hay nada para atender en estas fechas." items={[
      { n: codes, icon: <IoBarcodeOutline />, tone: '', title: count(codes, 'código que no tenemos', 'códigos que no tenemos'), note: 'Los escanearon y no estaban', onOpen: () => onGo('faltan') },
      { n: searches, icon: <IoSearchOutline />, tone: 'warn', title: count(searches, 'búsqueda sin resultado', 'búsquedas sin resultado'), note: 'Lo que escribieron y no apareció', onOpen: () => onGo('faltan') },
      { n: quiet, icon: <IoNotificationsOutline />, tone: 'warn', title: `${count(quiet, 'persona', 'personas')} sin notificaciones`, note: `De ${number(reach?.people ?? 0)} que usaron la app`, onOpen: () => onGo('avisos') },
      { n: errors, icon: <IoWarningOutline />, tone: 'bad', title: count(errors, 'error del servidor', 'errores del servidor'), note: 'En estas fechas', onOpen: () => onGo('errores') },
    ]} />
  );
}

function Funnel({ data }: { data: ActivityReport }) {
  const { funnel: f, team } = data;
  // Contestar no hace falta para volver: los dos se comparan con los que miraron un producto.
  const steps = [
    { label: FUNNEL_STEPS[0], value: f.signups, team: team?.funnel.signups, of: f.signups, lost: '' },
    { label: FUNNEL_STEPS[1], value: f.scanned, team: team?.funnel.scanned, of: f.signups, lost: 'miraron ningún producto' },
    ...(f.answered === undefined ? [] : [{ label: FUNNEL_STEPS[2], value: f.answered, team: team?.funnel.answered, of: f.scanned, lost: 'contestaron sobre su salud' }]),
    { label: FUNNEL_STEPS[3], value: f.repeated, team: team?.funnel.repeated, of: f.scanned, lost: 'volvieron otro día' },
  ];
  const worst = steps.reduce((a, b) => (b.of - b.value > a.of - a.value ? b : a));
  return (
    <Card {...FUNNEL}>
      {f.signups === 0 ? <Empty title="Nadie se registró en estas fechas">Probá con un período más largo.</Empty> : (
        <>
          <Steps steps={steps} />
          {worst.of > worst.value && <p className="vk-drop">El corte más grande: <b>{number(worst.of - worst.value)} de {number(worst.of)}</b> no {worst.lost}.</p>}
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
      <Cohorts columns={RETURN_COLUMNS} rows={data.cohorts.map((c) => ({ month: c.month, signups: c.signups, values: [c.scanned, c.week1, c.month1] }))} />
    </Card>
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
