import { useEffect, useRef, useState } from 'react';
import {
  agoText, Bone, Chip, count, Empty, fullDay, hourText, initials, LineBones, Loaded, localDay, longDay, nameOf, Paged, PagerBones, Skeleton, times, today,
  useMetric,
} from '../../../components/panel';
import { AppMetricsService, type PeopleFilters, type Person, type UserActivity } from '../../../services/appMetrics.service';
import { StatisticsService } from '../../../services/statistics.service';
import { whatDid } from './actions';
import { isTold, screenName } from './screens';
import { PERMISSION_TEXT, PUSH_STATUS, platformName } from './devices';

type Event = UserActivity['events'][number];

function describe(e: Event): { what: string; text?: string | null } {
  switch (e.kind) {
    case 'product': case 'action': if (e.detail === SCREEN) return { what: 'Miró', text: e.text };
      return { what: whatDid(e.detail), text: e.text };
    case 'scan': return { what: 'Escaneó', text: e.text };
    case 'search': return { what: 'Buscó', text: `“${e.text}” · ${e.found ? `encontró ${e.found}` : 'no estaba'}` };
    case 'miss': return { what: 'No encontró el código', text: e.text };
    case 'adminScan': return { what: 'Usó el escáner admin', text: `${e.text} · ${e.found ? 'mandó fotos' : 'sin fotos'}` };
    case 'push': return { what: 'Le mandamos un aviso', text: `${e.text} · ${e.detail && e.detail !== 'unknown' ? PUSH_STATUS[e.detail].toLowerCase() : 'no se sabe si lo tocó'}` };
    case 'open': return { what: 'Abrió la app' };
  }
}

const SCREEN = 'screen';
/** Las pantallas que miró seguidas van en un solo renglón, en el orden en que pasó por ellas. */
function joinScreens(events: Event[]): Event[] {
  const joined: Event[] = [];
  for (const event of events) {
    if (event.detail !== SCREEN) { joined.push(event); continue; }
    if (isTold(event.text ?? '')) continue;
    const name = screenName(event.text ?? '');
    const last = joined[joined.length - 1];
    if (last?.detail !== SCREEN || localDay(last.at) !== localDay(event.at)) joined.push({ ...event, text: name });
    // Vienen de la última a la primera.
    else if (last.text!.split(' → ')[0] !== name) joined[joined.length - 1] = { ...event, text: `${name} → ${last.text}` };
  }
  return joined;
}

interface Step { event: Event; times: number }
const same = (a: Event, b: Event) => a.kind === b.kind && a.text === b.text && a.detail === b.detail && localDay(a.at) === localDay(b.at);

/** La última vez que entró se sabe siempre, aunque no haya hecho nada: sin esto la lista decía "Ayer" y acá no había nada. */
function withLastOpen(events: Event[], last: string | null, period: PeopleFilters['period']): Event[] {
  if (!last) return events;
  const day = localDay(last);
  if (day < period.from || day > period.to || events.some((e) => localDay(e.at) === day)) return events;
  const open: Event = { kind: 'open', at: last, text: null, detail: 'last', found: null };
  return [...events, open].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** Lo mismo varias veces seguidas (los avisos de una tanda de validaciones, por ejemplo) va en una sola línea. */
function joinRepeated(events: Event[]) {
  const steps: Step[] = [];
  for (const event of events) {
    const last = steps[steps.length - 1];
    if (last && same(last.event, event)) last.times += 1;
    else steps.push({ event, times: 1 });
  }
  return steps;
}

function byDay(steps: Step[]) {
  const days = new Map<string, Step[]>();
  for (const step of steps) {
    const day = localDay(step.event.at);
    days.set(day, [...(days.get(day) ?? []), step]);
  }
  return [...days];
}

async function findPerson(id: string, filters: PeopleFilters): Promise<Person> {
  const { user, stats } = await StatisticsService.getUser(id, filters.period);
  return { ...user, scans: stats.scans };
}

/** asked: la persona con la que se llega desde otra pantalla. Puede no estar en la lista. */
export function PersonPanel({ filters, version, asked }: { filters: PeopleFilters; version: number; asked: string | null }) {
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState(asked);
  const detail = useRef<HTMLElement>(null);

  useEffect(() => {
    const term = text.trim();
    const timer = setTimeout(() => setSearch(term.length >= 2 ? term : ''), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const people = useMetric(JSON.stringify([filters, search, version]), () => AppMetricsService.getPeople(filters, search), 'No se pudieron cargar las personas. Probá de nuevo en unos segundos.');
  const listed = people.data?.find((p) => p.id === chosen);
  const outside = useMetric(people.data && chosen && !listed ? `${chosen}|${JSON.stringify(filters.period)}` : null, () => findPerson(chosen!, filters), 'No se pudo cargar esta persona. Probá de nuevo en unos segundos.');
  // Sin elegir a nadie se muestra el primero.
  const selected = chosen ? listed ?? (outside.data?.id === chosen ? outside.data : undefined) : people.data?.[0];
  const choose = (id: string) => {
    setChosen(id);
    // En una columna el detalle queda abajo de la lista.
    if (window.innerWidth <= 900) detail.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="vk-grid people">
      <section className="vk-card">
        <input className="vk-input" type="search" placeholder="Nombre o email" aria-label="Buscar persona" value={text} onChange={(e) => setText(e.target.value)} />
        <p className="vk-sub vk-list-title">{search ? 'Todas las cuentas' : filters.period.to === today() ? 'Últimos que usaron la app' : 'Usaron la app en estas fechas'}</p>
        <Loaded metric={people} skeleton={<div className="vk-shine">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <PersonBones key={i} i={i} />)}<PagerBones /></div>}>
          {(list) => (list.length === 0 ? <Empty title={search ? 'No hay nadie con ese nombre o email' : 'Nadie usó la app en estas fechas'} /> : (
            <Paged key={search} items={list}>
              {(page) => page.map((p) => <PersonRow key={p.id} person={p} selected={p.id === selected?.id} onClick={() => choose(p.id)} />)}
            </Paged>
          ))}
        </Loaded>
      </section>
      <section className="vk-card vk-person" ref={detail}>
        {selected ? <Detail key={selected.id} person={selected} filters={filters} /> : chosen ? <Loaded metric={outside} skeleton={<DetailBones />}>{() => null}</Loaded>
          : people.loading ? <Skeleton><DetailBones /></Skeleton> : <Empty title="Elegí a una persona">Vas a ver qué hizo en la app, por fecha.</Empty>}
      </section>
    </div>
  );
}

function PersonBones({ i }: { i: number }) {
  return <div className="vk-person-row"><span className="vk-avatar vk-block" /><LineBones i={i} /><span className="vk-sub"><Bone width="40px" /></span></div>;
}

function DetailBones() {
  return (
    <div className="vk-shine">
      <div className="vk-person-head"><span className="vk-avatar big vk-block" /><div className="vk-grow"><h2><Bone width="170px" /></h2><p className="vk-sub"><Bone width="210px" /></p></div></div>
      <ActivityBones />
    </div>
  );
}

/** Qué hizo la persona. El nombre ya se sabe por la lista. */
function ActivityBones() {
  return (
    <>
      <div className="vk-facts"><span><Bone width="70px" /></span><span><Bone width="170px" /></span></div>
      <h3><Bone width="130px" /></h3>
      <ul className="vk-timeline">
        {[0, 1, 2, 3, 4].map((i) => <li key={i}><span className="vk-sub"><Bone width="34px" /></span><i className="vk-block" /><LineBones i={i} /></li>)}
      </ul>
    </>
  );
}

function PersonRow({ person, selected, onClick }: { person: Person; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" className="vk-person-row" aria-pressed={selected} onClick={onClick}>
      <span className={`vk-avatar${person.isTeam ? ' team' : ''}`} aria-hidden>{initials(nameOf(person))}</span>
      <span className="vk-grow"><b>{nameOf(person)}</b><span className="vk-sub">{person.isTeam && 'Socio · '}{count(person.scans, 'escaneo', 'escaneos')}</span></span>
      <span className="vk-sub">{person.last ? agoText(person.last) : 'Nunca'}</span>
    </button>
  );
}

function Detail({ person, filters }: { person: Person; filters: PeopleFilters }) {
  const { period } = filters;
  const activity = useMetric(`${person.id}|${period.from}|${period.to}`, () => AppMetricsService.getUserActivity(person.id, period), 'No se pudo cargar la actividad de esta persona.');
  return (
    <>
      <div className="vk-person-head">
        <span className={`vk-avatar big${person.isTeam ? ' team' : ''}`} aria-hidden>{initials(nameOf(person))}</span>
        <div><h2>{nameOf(person)}</h2><p className="vk-sub">{person.email}</p></div>
        {person.isTeam && <Chip tone="warn">Socio</Chip>}
      </div>
      <Loaded metric={activity} skeleton={<div className="vk-shine"><ActivityBones /></div>}>
        {({ user, phones, events: saved, linked }) => {
          const events = withLastOpen(saved, user.lastAccess, period);
          return (
          <>
            <div className="vk-facts">
              <span>{count(person.scans, 'escaneo', 'escaneos')}</span>
              <span>Se registró el {fullDay(localDay(user.createdAt))}</span>
              {phones.map((p, i) => (
                <span key={i}>
                  {p.deviceModel || platformName(p.platform)}{p.appVersion && ` · versión ${p.appVersion}`} · Cámara: {(PERMISSION_TEXT[p.camera ?? ''] ?? 'no se sabe').toLowerCase()} · Notificaciones: {(PERMISSION_TEXT[p.notifications ?? ''] ?? 'no se sabe').toLowerCase()}
                </span>
              ))}
            </div>
            {!linked && <p className="vk-notice">Todavía no aceptó la Política de Privacidad nueva. La app no deja usarla sin aceptar: si entró, no pasó de ese cartel.</p>}
            {events.length === 0 ? <Empty title="No hizo nada en estas fechas" /> : (
              <Paged items={joinRepeated(joinScreens(events))} size={15}>
                {(page) => byDay(page).map(([day, list]) => (
                  <div key={day}>
                    <h3>{day === today() ? 'Hoy' : longDay(day)}</h3>
                    <ul className="vk-timeline">
                      {list.map(({ event: e, times: n }, i) => {
                        const { what, text } = describe(e);
                        // De las aperturas se guarda solo el día, salvo la última.
                        return (
                          <li key={i} className={e.kind === 'miss' ? 'bad' : e.kind === 'adminScan' ? 'team' : undefined}>
                            <span className="vk-sub">{e.kind === 'open' && !e.detail ? '' : hourText(e.at)}</span><i /><span><b>{what}{n > 1 && ` ${times(n)}`}</b>{text && <span className="vk-sub">{text}</span>}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </Paged>
            )}
            {saved.length >= 2000 && <p className="vk-sub">Se muestran los últimos 2000 movimientos.</p>}
          </>
          );
        }}
      </Loaded>
    </>
  );
}
