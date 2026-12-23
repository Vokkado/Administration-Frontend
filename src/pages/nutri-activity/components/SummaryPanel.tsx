import { useState } from 'react';
import { IoCardOutline, IoHourglassOutline, IoShieldCheckmarkOutline, IoWarningOutline } from 'react-icons/io5';
import { useNavigate } from 'react-router-dom';
import {
  BarBones, Bars, Bone, Card, Cohorts, count, dayMonth, defaultGroup, Empty, Hero, HeroSkeleton, Loaded, type Measure, number, Paged,
  Segmented, StepBones, Steps, Todo, TodoBones, useMetric,
} from '../../../components/panel';
import type { Period, SeriesGroup } from '../../../services/appMetrics.service';
import { NutriMetricsService, type NutriActivityReport, type NutriMeasure, type NutriUsageReport } from '../../../services/nutriMetrics.service';
import { DEVICES, ENOUGH, featureName, screenName } from '../labels';
import type { NutriTab } from '../NutriActivityPage';

const MEASURES: Measure<NutriMeasure>[] = [
  { key: 'working', label: 'Activos', note: 'Cargaron o cambiaron algo', one: 'nutricionista usó la web', many: 'nutricionistas usaron la web' },
  { key: 'closed', label: 'Consultas cerradas', note: 'Sin las importadas', one: 'consulta cerrada', many: 'consultas cerradas' },
  { key: 'appointments', label: 'Turnos', note: 'Los que ya pasaron, sin cancelados', one: 'turno', many: 'turnos' },
  { key: 'patients', label: 'Pacientes nuevos', note: 'En estas fechas', one: 'paciente nuevo', many: 'pacientes nuevos' },
  { key: 'signups', label: 'Cuentas nuevas', note: 'De nutricionistas', one: 'cuenta nueva', many: 'cuentas nuevas' },
];
const FUNNEL = { title: 'Hasta dónde llegan', note: 'De los que se registraron en estas fechas' };
const FUNNEL_STEPS = [
  { key: 'signups', label: 'Se registraron', lost: '' }, { key: 'patient', label: 'Agregaron un paciente', lost: 'agregaron un paciente' },
  { key: 'started', label: 'Empezaron una consulta', lost: 'empezaron una consulta' }, { key: 'closed', label: 'Cerraron una consulta', lost: 'cerraron una consulta' },
  { key: 'delivered', label: 'Entregaron un plan', lost: 'entregaron un plan' },
] as const;
const RETURN = { title: '¿Vuelven?', note: 'Por mes de registro' };
const RETURN_COLUMNS = ['Atendieron', 'Volvieron 1.ª semana', 'Volvieron días 8 a 30'];

interface Props { period: Period; includeTeam: boolean; errors?: number; onGo: (tab: NutriTab) => void }

export function SummaryPanel({ period, includeTeam, errors = 0, onGo }: Props) {
  const [group, setGroup] = useState<SeriesGroup>(() => defaultGroup(period));
  const navigate = useNavigate();
  const report = useMetric(JSON.stringify([period, includeTeam, group]), () => NutriMetricsService.getActivity(period, includeTeam, group),
    'No se pudo cargar la actividad. Probá de nuevo en unos segundos.');
  const usage = useMetric(JSON.stringify([period, includeTeam]), () => NutriMetricsService.getUsage(period, includeTeam),
    'No se pudo cargar qué usan de la web. Probá de nuevo en unos segundos.');
  const hero = { measures: MEASURES, period, includeTeam, group, onGroup: setGroup };
  return (
    <>
      <Loaded metric={report} skeleton={(
        <>
          <HeroSkeleton {...hero} />
          <div className="vk-grid three">
            <Card title="Para atender"><TodoBones /></Card>
            <Card {...FUNNEL}><StepBones labels={FUNNEL_STEPS.map((s) => s.label)} /><p className="vk-drop"><Bone width="70%" /></p></Card>
            <Card {...RETURN}><Cohorts columns={RETURN_COLUMNS} /></Card>
          </div>
        </>
      )}>
        {(data) => {
          const { verifications, stale, stalePeople, payments } = data.todo;
          return (
            <>
              <Hero report={data} {...hero} />
              <div className="vk-grid three">
                <Todo empty="No hay nada para atender." items={[
                  { n: verifications, icon: <IoShieldCheckmarkOutline />, tone: 'warn', title: count(verifications, 'matrícula sin revisar', 'matrículas sin revisar'), note: 'Esperan que las aprobemos', onOpen: () => navigate('/professional-verifications') },
                  { n: payments, icon: <IoCardOutline />, tone: 'bad', title: count(payments, 'cobro con problemas', 'cobros con problemas'), note: 'No se pudo cobrar o hay que revisarlo', onOpen: () => navigate('/billing-plans') },
                  { n: stale, icon: <IoHourglassOutline />, tone: '', title: count(stale, 'consulta sin cerrar', 'consultas sin cerrar'), note: `Hace más de una semana, de ${count(stalePeople, 'nutricionista', 'nutricionistas')}`, onOpen: () => onGo('consultas') },
                  { n: errors, icon: <IoWarningOutline />, tone: 'bad', title: count(errors, 'error', 'errores'), note: 'En estas fechas', onOpen: () => onGo('errores') },
                ]} />
                <Funnel data={data} includeTeam={includeTeam} />
                <Card {...RETURN}><Cohorts columns={RETURN_COLUMNS} rows={data.cohorts.map((c) => ({ month: c.month, signups: c.signups, values: [c.attended, c.week1, c.month1] }))} /></Card>
              </div>
            </>
          );
        }}
      </Loaded>
      <div className="vk-grid two top vk-below">
        <Usage metric={usage} />
        <Visits metric={usage} />
      </div>
    </>
  );
}

function Funnel({ data: { funnel, teamFunnel }, includeTeam }: { data: NutriActivityReport; includeTeam: boolean }) {
  const steps = FUNNEL_STEPS.map(({ key, label }) => ({ label, value: funnel[key], team: includeTeam ? teamFunnel[key] : undefined }));
  const drops = steps.map((s, i) => (i ? steps[i - 1].value - s.value : 0));
  const worst = drops.indexOf(Math.max(...drops));
  return (
    <Card {...FUNNEL}>
      {funnel.signups === 0 ? <Empty title="Nadie se registró en estas fechas">Probá con un período más largo.</Empty> : (
        <>
          <Steps steps={steps} />
          {drops[worst] > 0 && <p className="vk-drop">El corte más grande: <b>{number(drops[worst])} de {number(steps[worst - 1].value)}</b> no {FUNNEL_STEPS[worst].lost}.</p>}
          {funnel.daysToClose !== null && funnel.closed >= ENOUGH && <p className="vk-sub vk-after">{funnel.daysToClose < 1 ? 'De los que cerraron una consulta, la mitad lo hizo el mismo día.' : `De los que cerraron una consulta, la mitad lo hizo antes de los ${number(Math.ceil(funnel.daysToClose))} días.`}</p>}
        </>
      )}
    </Card>
  );
}

type UsageMetric = ReturnType<typeof useMetric<NutriUsageReport>>;

function Usage({ metric }: { metric: UsageMetric }) {
  const [show, setShow] = useState<'features' | 'screens'>('features');
  return (
    <Card title="Qué usan de la web" note={show === 'features' ? 'En cuántos días se usó cada cosa. Si alguien la usa diez veces en un día, cuenta una.' : 'En cuántas visitas se abrió cada pantalla.'} side={(
      <Segmented label="Qué ver" value={show} onChange={setShow} options={[{ value: 'features', label: 'Funciones' }, { value: 'screens', label: 'Pantallas' }]} />
    )}>
      <Loaded metric={metric} skeleton={<BarBones names={8} />}>
        {({ features, screens }) => {
          const items = show === 'screens' ? screens.map((s) => ({ label: screenName(s.screen), value: s.visits })) : features.map((f) => ({ label: featureName(f.feature), value: f.days }));
          if (items.length === 0) return <Empty title={show === 'screens' ? 'Todavía no hay pantallas' : 'Nadie usó la web en estas fechas'} />;
          return <Paged key={show} items={items} size={8}>{(page) => <Bars items={page} />}</Paged>;
        }}
      </Loaded>
    </Card>
  );
}

const SIGNUP_STEPS = [
  { key: 'register', label: 'Abrieron el registro' }, { key: 'code', label: 'Llegaron al código del email' }, { key: 'license', label: 'Llegaron a la matrícula' },
  { key: 'plan', label: 'Llegaron a elegir el plan' }, { key: 'inside', label: 'Entraron a la web' },
] as const;

/** Lo que mandan los navegadores: visitas, desde qué aparato y hasta dónde llega un registro. */
function Visits({ metric }: { metric: UsageMetric }) {
  return (
    <Card title="Visitas y registro" note={metric.data?.since ? `Se mide desde el ${dayMonth(metric.data.since)}` : 'Una visita termina al cerrar la pestaña'}>
      <Loaded metric={metric} skeleton={<><BarBones names={Object.values(DEVICES)} /><h3 className="vk-part">Dónde dejan el registro</h3><StepBones labels={SIGNUP_STEPS.map((s) => s.label)} /></>}>
        {({ visits, signup }) => (visits.total === 0 ? <Empty title="Todavía no hay visitas">Se registran desde la próxima versión de la web.</Empty> : (
          <>
            <p className="vk-big">{number(visits.total)} <span>{visits.total === 1 ? 'visita' : 'visitas'}</span></p>
            <Bars total={visits.total} items={(['computer', 'phone', 'tablet'] as const).map((d) => ({ label: DEVICES[d], value: visits[d] }))} />
            <h3 className="vk-part">Dónde dejan el registro</h3>
            {/* Con Google no se pide código: por eso un paso puede tener más visitas que el anterior. */}
            {signup.register === 0 ? <Empty title="Nadie abrió el registro en estas fechas" /> : <Bars items={SIGNUP_STEPS.map(({ key, label }) => ({ label, value: signup[key] }))} />}
            {signup.register > 0 && <p className="vk-sub vk-after">En visitas. Con Google no se pide código.</p>}
          </>
        ))}
      </Loaded>
    </Card>
  );
}
