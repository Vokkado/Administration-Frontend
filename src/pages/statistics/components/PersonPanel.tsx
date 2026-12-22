import { useEffect, useRef, useState } from 'react';
import { AppMetricsService, type PeopleFilters, type Person, type UserActivity } from '../../../services/appMetrics.service';
import { Chip, Empty, Loaded, Paged } from './ActivityBits';
import { PERMISSION_TEXT, PUSH_STATUS, platformName } from './devices';
import { agoText, fullDay, hourText, localDay, longDay, today } from './period';
import { count, initials, times } from './text';
import { useMetric } from './useMetric';

type Event = UserActivity['events'][number];

function describe(e: Event): { what: string; text?: string | null } {
  switch (e.kind) {
    case 'scan': return { what: 'Escaneó', text: e.text };
    case 'search': return { what: 'Buscó', text: `“${e.text}” · ${e.found ? `encontró ${e.found}` : 'no estaba'}` };
    case 'miss': return { what: 'No encontró el código', text: e.text };
    case 'adminScan': return { what: 'Usó el escáner admin', text: `${e.text} · ${e.found ? 'mandó fotos' : 'sin fotos'}` };
    case 'push': return { what: 'Le mandamos un aviso', text: `${e.text} · ${e.detail && e.detail !== 'unknown' ? PUSH_STATUS[e.detail].toLowerCase() : 'no se sabe si lo tocó'}` };
    case 'open': return { what: 'Abrió la app' };
  }
}

interface Step { event: Event; times: number }
const same = (a: Event, b: Event) => a.kind === b.kind && a.text === b.text && a.detail === b.detail && localDay(a.at) === localDay(b.at);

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

export function PersonPanel({ filters, version }: { filters: PeopleFilters; version: number }) {
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const detail = useRef<HTMLElement>(null);

  useEffect(() => {
    const term = text.trim();
    const timer = setTimeout(() => setSearch(term.length >= 2 ? term : ''), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const people = useMetric(JSON.stringify([filters, search, version]), () => AppMetricsService.getPeople(filters, search), 'No se pudieron cargar las personas. Probá de nuevo en unos segundos.');
  // Sin elegir a nadie (o si ya no está en la lista) se muestra el primero.
  const selected = people.data?.find((p) => p.id === chosen) ?? people.data?.[0];
  const choose = (id: string) => {
    setChosen(id);
    // En una columna el detalle queda abajo de la lista.
    if (window.innerWidth <= 900) detail.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="act-grid people">
      <section className="act-card">
        <input className="act-input" type="search" placeholder="Nombre o email" aria-label="Buscar persona" value={text} onChange={(e) => setText(e.target.value)} />
        <p className="act-sub act-list-title">{search ? 'Todas las cuentas' : filters.period.to === today() ? 'Últimos que usaron la app' : 'Usaron la app en estas fechas'}</p>
        <Loaded metric={people}>
          {(list) => (list.length === 0 ? <Empty title={search ? 'No hay nadie con ese nombre o email' : 'Nadie usó la app en estas fechas'} /> : (
            <Paged key={search} items={list}>
              {(page) => page.map((p) => <PersonRow key={p.id} person={p} selected={p.id === selected?.id} onClick={() => choose(p.id)} />)}
            </Paged>
          ))}
        </Loaded>
      </section>
      <section className="act-card act-person" ref={detail}>
        {selected ? <Detail key={selected.id} person={selected} filters={filters} /> : <Empty title="Elegí a una persona">Vas a ver qué hizo en la app, por fecha.</Empty>}
      </section>
    </div>
  );
}

const nameOf = (p: { name: string | null; email: string | null }) => p.name || p.email || 'Sin nombre';

function PersonRow({ person, selected, onClick }: { person: Person; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" className="act-person-row" aria-pressed={selected} onClick={onClick}>
      <span className={`act-avatar${person.isTeam ? ' team' : ''}`} aria-hidden>{initials(nameOf(person))}</span>
      <span className="act-grow"><b>{nameOf(person)}</b><span className="act-sub">{person.isTeam && 'Socio · '}{count(person.scans, 'escaneo', 'escaneos')}</span></span>
      <span className="act-sub">{person.last ? agoText(person.last) : 'Nunca'}</span>
    </button>
  );
}

function Detail({ person, filters }: { person: Person; filters: PeopleFilters }) {
  const { period } = filters;
  const activity = useMetric(`${person.id}|${period.from}|${period.to}`, () => AppMetricsService.getUserActivity(person.id, period), 'No se pudo cargar la actividad de esta persona.');
  return (
    <>
      <div className="act-person-head">
        <span className={`act-avatar big${person.isTeam ? ' team' : ''}`} aria-hidden>{initials(nameOf(person))}</span>
        <div><h2>{nameOf(person)}</h2><p className="act-sub">{person.email}</p></div>
        {person.isTeam && <Chip tone="warn">Socio</Chip>}
      </div>
      <Loaded metric={activity}>
        {({ user, phones, events, linked }) => (
          <>
            <div className="act-facts">
              <span>{count(person.scans, 'escaneo', 'escaneos')}</span>
              <span>Se registró el {fullDay(localDay(user.createdAt))}</span>
              {phones.map((p, i) => (
                <span key={i}>
                  {p.deviceModel || platformName(p.platform)}{p.appVersion && ` · versión ${p.appVersion}`} · Cámara: {(PERMISSION_TEXT[p.camera ?? ''] ?? 'no se sabe').toLowerCase()} · Notificaciones: {(PERMISSION_TEXT[p.notifications ?? ''] ?? 'no se sabe').toLowerCase()}
                </span>
              ))}
            </div>
            {!linked && <p className="act-notice">Todavía no aceptó la Política de Privacidad nueva: por ahora solo se ven los escaneos.</p>}
            {events.length === 0 ? <Empty title="No hizo nada en estas fechas" /> : (
              <Paged items={joinRepeated(events)} size={15}>
                {(page) => byDay(page).map(([day, list]) => (
                  <div key={day}>
                    <h3>{day === today() ? 'Hoy' : longDay(day)}</h3>
                    <ul className="act-timeline">
                      {list.map(({ event: e, times: n }, i) => {
                        const { what, text } = describe(e);
                        // De la apertura se guarda solo el día.
                        return (
                          <li key={i} className={e.kind === 'miss' ? 'bad' : e.kind === 'adminScan' ? 'team' : undefined}>
                            <span className="act-sub">{e.kind === 'open' ? '' : hourText(e.at)}</span><i /><span><b>{what}{n > 1 && ` ${times(n)}`}</b>{text && <span className="act-sub">{text}</span>}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </Paged>
            )}
            {events.length >= 500 && <p className="act-sub">Se muestran los últimos 500 movimientos.</p>}
          </>
        )}
      </Loaded>
    </>
  );
}
