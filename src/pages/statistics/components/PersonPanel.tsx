import { useEffect, useState } from 'react';
import { LoadingSpinner, NotificationBanner, SearchInput } from '../../../components/ui';
import { AppMetricsService, type TeamAccount, type UserActivity } from '../../../services/appMetrics.service';
import { Segmented } from './MetricControls';
import { PERMISSION_TEXT, PUSH_STATUS, platformName } from './devices';

const PERIODS = [{ value: '30', label: '30 días' }, { value: '60', label: '60 días' }, { value: '90', label: '90 días' }];
const ZONE = 'America/Montevideo';
const date = (iso: string) => new Date(iso).toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONE });
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('es-UY', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: ZONE });
const hour = (iso: string) => new Date(iso).toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONE });

type Event = UserActivity['events'][number];

function describe(e: Event): { what: string; text: string; note?: string } {
  if (e.kind === 'scan') return { what: 'Escaneó', text: e.text ?? '', note: e.detail ?? undefined };
  if (e.kind === 'search') return { what: 'Buscó', text: `“${e.text}”`, note: e.found ? `Encontró ${e.found}` : 'No estaba' };
  if (e.kind === 'miss') return { what: 'No encontró el código', text: e.text ?? '' };
  if (e.kind === 'adminScan') return { what: 'Escaneó con el escáner admin', text: e.text ?? '', note: `${e.detail} · ${e.found ? 'Mandó fotos' : 'Sin fotos'}` };
  if (e.kind === 'push') return { what: 'Le mandamos un aviso', text: e.text ?? '', note: PUSH_STATUS[e.detail ?? 'unknown'] };
  return { what: 'Abrió la app', text: '' };
}

/** Los eventos ya vienen del más nuevo al más viejo: se cortan por día. La apertura no tiene hora: va en el título. */
function byDay(events: Event[]) {
  const days: { label: string; opened: boolean; events: Event[] }[] = [];
  for (const e of events) {
    const label = date(e.at);
    let current = days[days.length - 1];
    if (current?.label !== label) days.push(current = { label, opened: false, events: [] });
    if (e.kind === 'open') current.opened = true;
    else current.events.push(e);
  }
  return days;
}

export function PersonPanel() {
  const [search, setSearch] = useState('');
  const [accounts, setAccounts] = useState<TeamAccount[] | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [days, setDays] = useState('30');
  const [data, setData] = useState<UserActivity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const term = search.trim();

  useEffect(() => {
    if (userId || term.length < 2) return;
    let alive = true;
    const timer = setTimeout(() => {
      AppMetricsService.getTeamAccounts(term)
        .then((list) => { if (alive) { setAccounts(list); setError(null); } })
        .catch(() => { if (alive) setError('No se pudieron buscar las cuentas.'); });
    }, 300);
    return () => { alive = false; clearTimeout(timer); };
  }, [term, userId]);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    AppMetricsService.getUserActivity(userId, days)
      .then((d) => { if (alive) { setData(d); setError(null); } })
      .catch(() => { if (alive) { setData(null); setError('No se pudo cargar la actividad de esta persona.'); } });
    return () => { alive = false; };
  }, [userId, days]);

  const choose = (id: string | null) => { setUserId(id); setData(null); setError(null); };

  if (!userId) {
    return (
      <section className="activity-card">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setAccounts(null); }} placeholder="Buscar por nombre o email..." />
        {error && <NotificationBanner type="error" message={error} />}
        {term.length < 2 && <p className="activity-muted activity-person-hint">Buscá a una persona para ver qué hizo.</p>}
        {term.length >= 2 && !accounts && !error && <LoadingSpinner />}
        {term.length >= 2 && accounts?.length === 0 && <p className="activity-muted activity-person-hint">No hay cuentas con ese nombre o email.</p>}
        {term.length >= 2 && accounts?.map((a) => (
          <button key={a.id} type="button" className="activity-account" onClick={() => choose(a.id)}>
            <span><strong>{a.name || 'Sin nombre'}</strong><small>{a.email}</small></span>
            <small>{a.scans} {a.scans === 1 ? 'escaneo' : 'escaneos'}</small>
          </button>
        ))}
      </section>
    );
  }

  return (
    <>
      <div className="activity-toolbar">
        <Segmented label="Período" value={days} options={PERIODS} onChange={(v) => { setDays(v); setData(null); }} />
        <button type="button" className="activity-link" onClick={() => choose(null)}>Buscar otra persona</button>
      </div>
      {error && <NotificationBanner type="error" message={error} />}
      {!data && !error && <LoadingSpinner />}
      {data && (
        <>
          <section className="activity-card">
            <h3>{data.user.name || 'Sin nombre'}</h3>
            <p className="activity-muted activity-person-mail">{data.user.email}</p>
            <p className="activity-muted">
              Se registró el {shortDate(data.user.createdAt)}. {data.user.lastAccess ? `Último uso: ${shortDate(data.user.lastAccess)}.` : 'Nunca entró a la app.'}
            </p>
            {data.phones.map((p, i) => (
              <p key={i} className="activity-muted">
                {p.deviceModel || platformName(p.platform)}{p.appVersion && `, versión ${p.appVersion}`}. Cámara: {(PERMISSION_TEXT[p.camera ?? ''] ?? 'no se sabe').toLowerCase()}.
                Notificaciones: {(PERMISSION_TEXT[p.notifications ?? ''] ?? 'no se sabe').toLowerCase()}.
              </p>
            ))}
            {!data.linked && (
              <p className="activity-muted">
                Todavía no aceptó la Política de Privacidad nueva: por ahora solo se ven los escaneos. Lo demás se registra desde que
                la acepte.
              </p>
            )}
          </section>
          {data.events.length === 0 && <section className="activity-card"><p className="activity-muted">No hay actividad en estos {data.days} días.</p></section>}
          {byDay(data.events).map((d) => (
            <section key={d.label} className="activity-card">
              <h3 className="activity-day">{d.label}</h3>
              {d.opened && <p className="activity-muted">Abrió la app</p>}
              {d.events.map((e, i) => {
                const { what, text, note } = describe(e);
                return (
                  <div key={i} className="activity-event">
                    <time>{hour(e.at)}</time>
                    <span><small>{what}</small>{text}{note && <small>{note}</small>}</span>
                  </div>
                );
              })}
            </section>
          ))}
          {data.events.length >= 500 && <p className="activity-muted">Se muestran los últimos 500.</p>}
        </>
      )}
    </>
  );
}
