import { useRef, useState } from 'react';
import {
  agoText, Bone, Chip, count, Empty, Figures, fullDay, hourText, initials, LineBones, Loaded, localDay, longDay, nameOf, Paged, PagerBones, Skeleton,
  times, today, useMetric,
} from '../../../components/panel';
import type { Period } from '../../../services/appMetrics.service';
import { NutriMetricsService, type NutriEvent, type NutriPerson } from '../../../services/nutriMetrics.service';
import { LICENSE, screenName, whatDid } from '../labels';

const plainText = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Cada nutricionista con lo que hizo. Los que hace más que no entran quedan al final: son los que hay que ir a buscar. */
export function PeoplePanel({ period, includeTeam }: { period: Period; includeTeam: boolean }) {
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const detail = useRef<HTMLElement>(null);
  const people = useMetric(JSON.stringify([period, includeTeam]), () => NutriMetricsService.getPeople(period, includeTeam), 'No se pudieron cargar los nutricionistas. Probá de nuevo en unos segundos.');
  const term = plainText(text.trim());
  const listed = (people.data ?? []).filter((p) => plainText(`${p.name ?? ''} ${p.email ?? ''}`).includes(term));
  const selected = listed.find((p) => p.id === chosen) ?? listed[0];
  const choose = (id: string) => {
    setChosen(id);
    // En una columna el detalle queda abajo de la lista.
    if (window.innerWidth <= 900) detail.current?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <div className="vk-grid people">
      <section className="vk-card">
        <input className="vk-input" type="search" placeholder="Nombre o email" aria-label="Buscar nutricionista" value={text} onChange={(e) => setText(e.target.value)} />
        <p className="vk-sub vk-list-title">Todas las cuentas, desde la última que trabajó</p>
        <Loaded metric={people} skeleton={<>{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="vk-person-row"><span className="vk-avatar vk-block" /><LineBones i={i} /><span className="vk-sub"><Bone width="40px" /></span></div>)}<PagerBones /></>}>
          {() => (listed.length === 0 ? <Empty title={term ? 'No hay nadie con ese nombre o email' : 'Todavía no hay nutricionistas'} /> : (
            <Paged key={term} items={listed}>
              {(page) => page.map((p) => (
                <button key={p.id} type="button" className="vk-person-row" aria-pressed={p.id === selected?.id} onClick={() => choose(p.id)}>
                  <span className={`vk-avatar${p.isTeam ? ' team' : ''}`} aria-hidden>{initials(nameOf(p))}</span>
                  <span className="vk-grow"><b>{nameOf(p)}</b><span className="vk-sub">{p.isTeam && 'Socio · '}{p.plan?.name ?? 'Sin plan'} · {count(p.patients, 'paciente', 'pacientes')}</span></span>
                  <span className="vk-sub">{p.last ? agoText(p.last) : 'Nunca'}</span>
                </button>
              ))}
            </Paged>
          ))}
        </Loaded>
      </section>
      <section className="vk-card vk-person" ref={detail}>
        {selected ? <Detail key={selected.id} person={selected} period={period} /> : people.loading ? <Skeleton><HeadBones /><TimelineBones /></Skeleton> : <Empty title="Elegí a un nutricionista">Vas a ver qué hizo en la web, por fecha.</Empty>}
      </section>
    </div>
  );
}

function HeadBones() {
  return <div className="vk-person-head"><span className="vk-avatar big vk-block" /><div className="vk-grow"><h2><Bone width="170px" /></h2><p className="vk-sub"><Bone width="210px" /></p></div></div>;
}
function TimelineBones() {
  return (
    <>
      <h3><Bone width="130px" /></h3>
      <ul className="vk-timeline">{[0, 1, 2, 3, 4].map((i) => <li key={i}><span className="vk-sub"><Bone width="34px" /></span><i className="vk-block" /><LineBones i={i} /></li>)}</ul>
    </>
  );
}

function Detail({ person, period }: { person: NutriPerson; period: Period }) {
  const activity = useMetric(`${person.id}|${period.from}|${period.to}`, () => NutriMetricsService.getPerson(person.id, period), 'No se pudo cargar qué hizo. Probá de nuevo en unos segundos.');
  return (
    <>
      <div className="vk-person-head">
        <span className={`vk-avatar big${person.isTeam ? ' team' : ''}`} aria-hidden>{initials(nameOf(person))}</span>
        <div><h2>{nameOf(person)}</h2><p className="vk-sub">{person.email}</p></div>
        {person.isTeam && <Chip tone="warn">Socio</Chip>}
      </div>
      <div className="vk-facts">
        <span>Se registró el {fullDay(localDay(person.since))}</span>
        <span>{LICENSE[person.license ?? ''] ?? 'Sin matrícula cargada'}</span>
        <span>Plan {person.plan?.name ?? 'sin definir'}{person.plan?.source === 'grant' && ' (lo da Vokkado)'}</span>
        <span>{count(person.patients, 'paciente', 'pacientes')}</span>
      </div>
      <Figures items={[
        [person.days, person.days === 1 ? 'día de uso' : 'días de uso'], [person.started, 'consultas nuevas'], [person.closed, 'consultas cerradas'],
        [person.appointments, person.appointments === 1 ? 'turno' : 'turnos'], [person.deliveries, person.deliveries === 1 ? 'entrega' : 'entregas'], [person.linked, 'pacientes en la app'],
      ]} />
      <Loaded metric={activity} skeleton={<TimelineBones />}>
        {({ events }) => (events.length === 0 ? <Empty title="No hizo nada en estas fechas" /> : (
          <>
            <Paged items={inSteps(events)} size={15}>
              {(page) => byDay(page).map(([day, list]) => (
                <div key={day}>
                  <h3>{day === today() ? 'Hoy' : longDay(day)}</h3>
                  <ul className="vk-timeline">
                    {list.map((s) => <li key={`${s.at}${s.text}`}><span className="vk-sub">{hourText(s.at)}</span><i /><span><b>{s.text}{s.times > 1 && ` ${times(s.times)}`}</b>{s.note && <span className="vk-sub">{s.note}</span>}</span></li>)}
                  </ul>
                </div>
              ))}
            </Paged>
            {events.length >= 2000 && <p className="vk-sub">Se muestran los últimos 2000 movimientos.</p>}
          </>
        ))}
      </Loaded>
    </>
  );
}

interface Step { at: string; text: string; note?: string; times: number }
/** Lo mismo seguido va en un renglón, y las pantallas miradas una atrás de otra también, en orden. Vienen de la última a la primera. */
function inSteps(events: NutriEvent[]): Step[] {
  const steps: Step[] = [];
  for (const e of events) {
    const last = steps[steps.length - 1];
    const sameDay = last && localDay(last.at) === localDay(e.at);
    if (e.kind === 'screen') {
      const name = screenName(e.what);
      if (sameDay && last.note) {
        if (last.note.split(' → ')[0] !== name) last.note = `${name} → ${last.note}`;
        last.at = e.at;
      } else steps.push({ at: e.at, text: 'Miró', note: name, times: 1 });
      continue;
    }
    const text = whatDid(e.what, e.action);
    if (sameDay && last.text === text) last.times += 1;
    else steps.push({ at: e.at, text, times: 1 });
  }
  return steps;
}

function byDay(steps: Step[]) {
  const days = new Map<string, Step[]>();
  for (const s of steps) days.set(localDay(s.at), [...(days.get(localDay(s.at)) ?? []), s]);
  return [...days];
}
