import { BarBones, Bars, Card, count, Empty, FigureBones, Figures, Loaded, number, StepBones, Steps, useMetric } from '../../../components/panel';
import type { Period } from '../../../services/appMetrics.service';
import { NutriMetricsService, type PracticeReport } from '../../../services/nutriMetrics.service';
import { ENOUGH, PHASES } from '../labels';

const CARDS = {
  consultations: { title: 'Consultas', note: 'Las que empezaron en estas fechas' },
  closing: { title: 'Cómo cierran la consulta', note: 'De las cerradas en estas fechas' },
  appointments: { title: 'Turnos', note: 'Con fecha dentro del período' },
  app: { title: 'Pacientes en la app', note: 'De los pacientes agregados en estas fechas' },
  forms: { title: 'Formularios', note: 'Los que respondieron los pacientes en estas fechas' },
};
const CONSULTATIONS = ['en total', 'primera consulta', 'siguen abiertas'];
const CLOSING = ['Cerradas', 'Con un plan alimentario', 'Con el plan entregado', 'Con próximo control'];
const APPOINTMENTS = ['Se hicieron', 'Pasaron y nadie los marcó', 'Todavía no llegaron', 'Cancelados', 'No vino el paciente'];
const APP = ['Agregados', 'Invitados a la app', 'Entraron a la app', 'Con productos recomendados'];
const FORMS = ['Respondidos', 'Leídos', 'Usados en una consulta'];

/** Qué pasa en el consultorio: solo cantidades, nunca de quién. */
export function PracticePanel({ period, includeTeam }: { period: Period; includeTeam: boolean }) {
  const report = useMetric(JSON.stringify([period, includeTeam]), () => NutriMetricsService.getPractice(period, includeTeam),
    'No se pudieron cargar las consultas y los turnos. Probá de nuevo en unos segundos.');
  return (
    <Loaded metric={report} skeleton={(
      <>
        <div className="vk-grid two top">
          <Card {...CARDS.consultations}><FigureBones names={CONSULTATIONS} /><h3 className="vk-part">En qué paso quedaron</h3><BarBones names={Object.values(PHASES)} /></Card>
          <Card {...CARDS.closing}><StepBones labels={CLOSING} /></Card>
        </div>
        <div className="vk-grid three even vk-below">
          <Card {...CARDS.appointments}><BarBones names={APPOINTMENTS} /></Card>
          <Card {...CARDS.app}><StepBones labels={APP} /></Card>
          <Card {...CARDS.forms}><StepBones labels={FORMS} /></Card>
        </div>
      </>
    )}>
      {(data) => (
        <>
          <div className="vk-grid two top">
            <Consultations data={data.consultations} />
            <Closing data={data.consultations} />
          </div>
          <div className="vk-grid three even vk-below">
            <Appointments data={data.appointments} />
            <Card {...CARDS.app}>
              {data.patients.total === 0 ? <Empty title="Nadie agregó pacientes en estas fechas" />
                : <Steps steps={[data.patients.total, data.patients.invited, data.patients.linked, data.patients.recommended].map((value, i) => ({ label: APP[i], value }))} />}
            </Card>
            <Card {...CARDS.forms}>
              {data.forms.answered === 0 ? <Empty title="Ningún formulario respondido en estas fechas" />
                : <Steps steps={[data.forms.answered, data.forms.read, data.forms.used].map((value, i) => ({ label: FORMS[i], value }))} />}
            </Card>
          </div>
        </>
      )}
    </Loaded>
  );
}

function Consultations({ data }: { data: PracticeReport['consultations'] }) {
  if (data.started === 0) return <Card {...CARDS.consultations}><Empty title="Nadie empezó una consulta en estas fechas">Probá con un período más largo.</Empty></Card>;
  return (
    <Card {...CARDS.consultations}>
      <Figures items={[[data.started, CONSULTATIONS[0]], [data.first, CONSULTATIONS[1]], [data.open, CONSULTATIONS[2]]]} />
      {data.open > 0 && (
        <>
          <h3 className="vk-part">En qué paso quedaron</h3>
          <Bars total={data.open} items={Object.entries(PHASES).map(([phase, label]) => ({ label, value: data.phases.find((p) => p.phase === phase)?.n ?? 0 }))} />
        </>
      )}
    </Card>
  );
}

function Closing({ data }: { data: PracticeReport['consultations'] }) {
  return (
    <Card {...CARDS.closing}>
      {data.closed === 0 ? <Empty title="Ninguna consulta cerrada en estas fechas" /> : (
        <>
          <Steps steps={[data.closed, data.withPlan, data.delivered, data.withControl].map((value, i) => ({ label: CLOSING[i], value }))} />
          {/* Más de cuatro horas abierta no es lo que duró: es que se cerró después. */}
          {data.minutes !== null && data.sameDay >= ENOUGH && <p className="vk-sub vk-after">Lo normal es que dure {count(data.minutes, 'minuto', 'minutos')}, mirando {data.sameDay === data.closed ? 'todas' : `las ${number(data.sameDay)} que se cerraron en menos de 4 horas`}.</p>}
        </>
      )}
    </Card>
  );
}

function Appointments({ data }: { data: PracticeReport['appointments'] }) {
  const values = [data.completed, data.unmarked, data.ahead, data.cancelled, data.noShow];
  return (
    <Card {...CARDS.appointments}>
      {data.total === 0 ? <Empty title="No hay turnos en estas fechas" /> : (
        <>
          <p className="vk-big">{number(data.total)} <span>{data.total === 1 ? 'turno' : 'turnos'}</span></p>
          <Bars total={data.total} items={values.map((value, i) => ({ label: APPOINTMENTS[i], value, idle: i > 2 }))} />
          <p className="vk-sub vk-after">
            {number(data.fromApp)} {data.fromApp === 1 ? 'lo reservó' : 'los reservó'} el paciente desde la app · {number(data.virtual)} por videollamada
            {data.waitlist > 0 && ` · ${count(data.waitlist, 'anotado', 'anotados')} en lista de espera, ${number(data.waitlistBooked)} con turno`}
          </p>
        </>
      )}
    </Card>
  );
}
