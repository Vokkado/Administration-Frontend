import { useState } from 'react';
import { IoNotificationsOutline, IoWarningOutline } from 'react-icons/io5';
import {
  agoText, Bone, Card, Chip, count, Empty, hourText, Loaded, type Metric, number, Paged, RowBones, StepBones, Steps, times, useMetric,
} from '../../../components/panel';
import { AppMetricsService, type DevicesReport, type NotificationsReport, type Period, type PermissionCount } from '../../../services/appMetrics.service';
import { PERMISSION_TEXT, PUSH_STATUS, platformName } from './devices';

/** Con menos teléfonos, los porcentajes engañan. */
const MIN_PHONES = 10;
const TYPES: Record<string, string> = { PRODUCT_APPROVED: 'Producto validado', BROADCAST: 'Mensaje a todos', FINISH_ONBOARDING: 'Terminá tu registro', COMPLETE_HEALTH: 'Completá tu perfil', FIRST_SCAN: 'Primer escaneo', SIGNUP_CODE: 'Falta poner el código' };
const REACH = { title: 'A quién le podemos avisar', note: 'De los que usaron la app desde que empiezan estas fechas' };
const SENT = { title: 'Persona por persona', note: 'Los últimos 200. El nombre aparece si aceptó la Política de Privacidad nueva.' };
const SIGNUP_STEPS = ['Abrieron la app', 'Vieron la bienvenida', 'Abrieron “Crear cuenta” con mail', 'Pidieron el código', 'Pusieron el código', 'Entraron con mail'];
const STATUSES = ['opened', 'ignored', 'unknown', 'noPhone', 'failed'];
const STEP_TEXT: Record<string, string> = {
  signup: 'Crear cuenta con mail', verify: 'Poner el código', resend: 'Reenviar el código', account: 'Crear la cuenta en Vokkado',
  login: 'Entrar con mail', google: 'Entrar con Google', apple: 'Entrar con Apple',
};
/** Los motivos más comunes, en palabras. El resto se muestra con el nombre técnico. */
const REASON_TEXT: Record<string, string> = {
  CodeMismatchException: 'Código equivocado', ExpiredCodeException: 'Código vencido', LimitExceededException: 'Demasiados intentos',
  TooManyRequestsException: 'Demasiados intentos', UsernameExistsException: 'El mail ya tenía cuenta',
  InvalidPasswordException: 'Contraseña que no cumple las reglas', NotAuthorizedException: 'Mail o contraseña incorrectos',
  UserNotFoundException: 'No hay cuenta con ese mail', UserNotConfirmedException: 'No confirmó el mail',
  UserNotConfirmed: 'No confirmó el mail', network: 'Sin conexión', cancelled: 'Lo canceló', createUser: 'Falló nuestro servidor',
  http409: 'El mail ya tiene cuenta con otro método', noIdToken: 'Google no devolvió la cuenta', '10': 'Error de configuración de Google',
};
const phonesText = (n: number) => count(n, 'teléfono', 'teléfonos');

export function ReachPanel({ notices, period, includeTeam, version }: {
  notices: Metric<NotificationsReport>; period: Period; includeTeam: boolean; version: number;
}) {
  const devices = useMetric(JSON.stringify([period, includeTeam, version]), () => AppMetricsService.getDevices(period, includeTeam), 'No se pudieron cargar los teléfonos. Probá de nuevo en unos segundos.');
  return (
    <>
      <Loaded metric={notices} skeleton={(
        <>
          <div className="vk-grid two">
            <Card {...REACH}>
              <p className="vk-big"><Bone width="1.6ch" /> <span><Bone width="130px" /></span></p>
              <div className="vk-track"><i className="vk-block" style={{ width: '35%' }} /></div>
              <RowBones rows={4} end="number" />
            </Card>
            <Card title="Avisos mandados"><RowBones rows={3} shape="icon" end="chip" /></Card>
          </div>
          <Card className="vk-below" {...SENT} side={<span className="vk-select vk-block" />}><RowBones end="chip" pager /></Card>
        </>
      )}>
        {(data) => <Notices data={data} />}
      </Loaded>
      <div className="vk-below">
        <Loaded metric={devices} skeleton={(
          <div className="vk-grid two">
            <Card title="Permisos del teléfono"><RowBones rows={4} end="number" /></Card>
            <Card title="Registro paso a paso"><StepBones labels={SIGNUP_STEPS.slice(0, 4)} /></Card>
          </div>
        )}>
          {(data) => <Phones data={data} />}
        </Loaded>
      </div>
    </>
  );
}

function Notices({ data }: { data: NotificationsReport }) {
  const { reach, types, people } = data;
  return (
    <>
      <div className="vk-grid two">
        <Card {...REACH}>
          <p className="vk-big">{number(reach.on)} <span>de {count(reach.people, 'persona', 'personas')}</span></p>
          <div className="vk-track"><i style={{ width: `${reach.people ? (reach.on / reach.people) * 100 : 0}%` }} /></div>
          <ul className="vk-rows">
            <Total title="Android" note="Con notificaciones activadas" value={reach.android} />
            <Total title="iPhone" note={reach.ios ? 'Con notificaciones activadas' : 'Falta configurarlo con Apple'} value={reach.ios} />
            {reach.off > 0 && <Total title="Apagadas" note="Las apagaron, o su teléfono dejó de recibirlas" value={reach.off} />}
            <Total title="Sin registrar" note="No dieron permiso, o tienen iPhone" value={reach.none} />
          </ul>
        </Card>
        <Card title="Avisos mandados">
          {types.length === 0 ? <Empty title="Ningún aviso en estas fechas">Se registran desde diciembre de 2026.</Empty> : (
            <>
              <ul className="vk-rows">
                {types.map((t) => (
                  <li key={t.type}>
                    <span className="vk-icon" aria-hidden><IoNotificationsOutline /></span>
                    <span className="vk-grow">
                      <b>{TYPES[t.type] ?? 'Otros avisos'}</b>
                      <span className="vk-sub">Llegó a {number(t.sent)}{t.noPhone > 0 && ` · ${number(t.noPhone)} sin notificaciones`}{t.failed > 0 && ` · ${number(t.failed)} fallaron`}</span>
                    </span>
                    <span className="vk-chips">
                      {t.opened > 0 && <Chip tone="up">{number(t.opened)} {t.opened === 1 ? 'entró' : 'entraron'}</Chip>}
                      {t.ignored > 0 && <Chip tone="warn">{number(t.ignored)} no {t.ignored === 1 ? 'entró' : 'entraron'}</Chip>}
                      {t.unknown > 0 && <Chip>{number(t.unknown)} no se sabe</Chip>}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="vk-sub">“No se sabe”: su versión de la app todavía no avisa si tocaron el aviso (lo hace desde la 1.0.8).</p>
            </>
          )}
        </Card>
      </div>
      {people.length > 0 && <Sent people={people} />}
    </>
  );
}

function Total({ title, note, value }: { title: string; note: string; value: number }) {
  return <li><span className="vk-grow"><b>{title}</b><span className="vk-sub">{note}</span></span><b>{number(value)}</b></li>;
}

function Sent({ people }: { people: NotificationsReport['people'] }) {
  const [status, setStatus] = useState('');
  const present = STATUSES.filter((s) => people.some((p) => p.status === s));
  return (
    <Card className="vk-below" {...SENT} side={(
      <select className="vk-select" aria-label="Mostrar" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">Todos</option>
        {present.map((s) => <option key={s} value={s}>{PUSH_STATUS[s]}</option>)}
      </select>
    )}>
      <Paged key={status} items={people.filter((p) => !status || p.status === status)}>
        {(page) => (
          <ul className="vk-rows">
            {page.map((p) => (
              <li key={p.id}>
                <span className="vk-grow"><b>{p.name || p.email || 'Sin identificar'}</b><span className="vk-sub">{TYPES[p.type] ?? 'Otro aviso'} · {agoText(p.at)}, {hourText(p.at)}</span></span>
                <Chip tone={p.status === 'opened' ? 'up' : p.status === 'failed' ? 'down' : p.status === 'ignored' ? 'warn' : 'flat'}>{PUSH_STATUS[p.status]}{p.openedAt && ` · ${agoText(p.openedAt)}, ${hourText(p.openedAt)}`}</Chip>
              </li>
            ))}
          </ul>
        )}
      </Paged>
    </Card>
  );
}

function Phones({ data }: { data: DevicesReport }) {
  const { permissions, versions, firstUse: f, signup: s, authFailures: failures = [], blocked } = data;
  const phones = permissions.reduce((n, p) => n + p.devices, 0);
  return (
    <>
      <div className="vk-grid two">
        <Card title="Permisos del teléfono" note={phones >= MIN_PHONES ? `${phonesText(phones)} usados desde que empiezan estas fechas` : undefined}>
          {phones < MIN_PHONES ? (
            <Empty title={phones === 0 ? 'Todavía no hay teléfonos con este dato' : `${phonesText(phones)} ${phones === 1 ? 'manda' : 'mandan'} este dato`}>Se completa a medida que instalen la 1.0.8.</Empty>
          ) : (
            <ul className="vk-rows">
              {permissions.flatMap((p) => [
                <Permission key={`${p.platform}-c`} title={`Cámara · ${platformName(p.platform)}`} of={p.devices} value={p.camera} />,
                <Permission key={`${p.platform}-n`} title={`Notificaciones · ${platformName(p.platform)}`} of={p.devices} value={p.notifications} />,
              ])}
              {versions.map((v) => <Total key={v.version} title={v.version === '?' ? 'Versión que no se sabe' : `Versión ${v.version}`} note="Teléfonos que la tienen" value={v.devices} />)}
            </ul>
          )}
        </Card>
        <Card title="Registro paso a paso" note={s && s.opened >= MIN_PHONES ? `${phonesText(s.opened)} que instalaron la app en estas fechas` : undefined}>
          {!s || s.opened < MIN_PHONES ? (
            <Empty title={s?.opened ? `${count(s.opened, 'instalación nueva', 'instalaciones nuevas')} en estas fechas` : 'Faltan instalaciones nuevas'}>Aparece a partir de {MIN_PHONES} teléfonos: con menos, los porcentajes engañan.</Empty>
          ) : (
            <>
              <Steps steps={[s.opened, s.welcome, s.emailForm, s.emailSent, s.emailConfirmed, s.emailSignedIn].map((value, i) => ({ label: SIGNUP_STEPS[i], value }))} />
              {s.stuckOnCode > 0 && <p className="vk-drop">{number(s.stuckOnCode)} pidieron el código y no lo pusieron: no tienen cuenta todavía.</p>}
            </>
          )}
        </Card>
        {s && s.opened >= MIN_PHONES && (
          <>
            <Card title="Cómo entraron" note="Por cualquier camino, y hasta dónde completaron">
              <Steps steps={[
                { label: 'Abrieron la app', value: s.opened }, { label: 'Tocaron Google o Apple', value: s.socialStarted },
                { label: 'Entraron con Google o Apple', value: s.socialSignedIn }, { label: 'Abrieron “Iniciar sesión”', value: s.loginScreen },
                { label: 'Entraron a su cuenta', value: s.signedIn }, { label: 'Completaron el perfil', value: s.profileDone },
                { label: 'Completaron perfil y restricciones', value: s.onboardingDone },
              ]} />
            </Card>
            <Card title="Primer uso" note="Cada paso cuenta a los que hicieron el anterior">
              <Steps steps={[
                { label: 'Abrieron la app', value: f.opened }, { label: 'Entraron a su cuenta', value: f.signedIn },
                { label: 'Vieron la cámara', value: f.cameraScreen }, { label: 'Dieron permiso de cámara', value: f.cameraGranted },
                { label: 'Leyeron un código', value: f.codeRead }, { label: 'Vieron el resultado', value: f.result },
              ]} />
            </Card>
          </>
        )}
      </div>
      {failures.length > 0 && (
        <Card className="vk-below" title="Fallas al registrarse o entrar" note="Cada error que vio la gente, en los teléfonos usados desde que empiezan estas fechas">
          <Paged items={failures}>
            {(page) => (
              <ul className="vk-rows">
                {page.map((x) => (
                  <li key={`${x.step}:${x.reason}`}>
                    <span className="vk-icon bad" aria-hidden><IoWarningOutline /></span>
                    <span className="vk-grow"><b>{REASON_TEXT[x.reason] ?? x.reason}</b><span className="vk-sub">{STEP_TEXT[x.step] ?? x.step} · {phonesText(x.devices)}</span></span>
                    <b>{times(x.times)}</b>
                  </li>
                ))}
              </ul>
            )}
          </Paged>
        </Card>
      )}
      {blocked.length > 0 && (
        <Card className="vk-below" title="Quiénes tienen algo sin activar" note="Primero los que negaron la cámara: no pueden escanear">
          <Paged items={blocked}>
            {(page) => (
              <ul className="vk-rows">
                {page.map((b, i) => (
                  <li key={`${b.id}-${i}`}>
                    <span className="vk-grow"><b>{b.name || b.email || 'Sin nombre'}</b><span className="vk-sub">{platformName(b.platform)}{b.appVersion && ` · ${b.appVersion}`} · {agoText(b.last)}</span></span>
                    <span className="vk-chips">
                      {b.camera !== 'granted' && <Chip tone="down">Cámara: {(PERMISSION_TEXT[b.camera ?? ''] ?? 'no se sabe').toLowerCase()}</Chip>}
                      {b.notifications !== 'granted' && <Chip tone="warn">Notificaciones: {(PERMISSION_TEXT[b.notifications ?? ''] ?? 'no se sabe').toLowerCase()}</Chip>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Paged>
        </Card>
      )}
    </>
  );
}

function Permission({ title, of, value }: { title: string; of: number; value: PermissionCount }) {
  return (
    <li>
      <span className="vk-grow"><b>{title}</b><span className="vk-sub">{number(value.denied)} lo negaron · {number(value.undetermined)} no contestaron</span></span>
      <b>{number(value.granted)} de {number(of)}</b>
    </li>
  );
}
