/** Mis sesiones: dónde está abierta la cuenta (app, panel y web de nutricionistas). Se cierra una o todas. */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IconType } from 'react-icons';
import { IoDesktopOutline, IoLaptopOutline, IoLogOutOutline, IoPhonePortraitOutline } from 'react-icons/io5';
import { Bone, Card, Confirm, count, Empty, Loaded, Paged, PanelPage, PanelTop, RowBones, Segmented, useMetric, useRefresh } from '../../components/panel';
import { useAuthContext } from '../../contexts/AuthContext';
import { SessionsService, type DeviceSession } from '../../modules/auth/services/sessions.service';
import './SessionsPage.css';

type Client = DeviceSession['client'];
const CLIENTS: Record<Client, { label: string; short: string; icon: IconType }> = {
  APP: { label: 'App Vokkado', short: 'App', icon: IoPhonePortraitOutline },
  ADMIN: { label: 'Panel de administración', short: 'Panel', icon: IoDesktopOutline },
  NUTRITIONIST: { label: 'Vokkado Nutri', short: 'Nutri', icon: IoLaptopOutline },
};
const PER_PAGE = 6;
const clientOf = (s: DeviceSession) => CLIENTS[s.client] ?? CLIENTS.APP;
const deviceOf = (s: DeviceSession) => s.deviceName || clientOf(s).label;

function lastUse(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 2) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} minutos`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${count(hours, 'hora', 'horas')}`;
  return `hace ${count(Math.round(hours / 24), 'día', 'días')}`;
}

function Device({ session, onClose }: { session: DeviceSession; onClose?: () => void }) {
  const { icon: Icon, label } = clientOf(session);
  const note = [session.deviceName && label, !session.isCurrent && (session.isActiveNow ? 'en uso ahora' : `se usó ${lastUse(session.lastSeenAt)}`)].filter(Boolean).join(' · ');
  return (
    <li>
      <span className="vk-icon"><Icon aria-hidden /></span>
      <span className="vk-grow">
        <b>{deviceOf(session)}</b>
        {note && <span className="vk-sub sessions-note">{note}</span>}
      </span>
      {onClose && <button type="button" className="vk-button" aria-label={`Cerrar la sesión de ${deviceOf(session)}`} onClick={onClose}>Cerrar</button>}
    </li>
  );
}

function OtherDevices({ sessions, onClose }: { sessions: DeviceSession[]; onClose: (session: DeviceSession) => void }) {
  const [wanted, setWanted] = useState<Client | 'ALL'>('ALL');
  const present = (Object.keys(CLIENTS) as Client[]).filter((c) => sessions.some((s) => s.client === c));
  const client = wanted !== 'ALL' && present.includes(wanted) ? wanted : 'ALL';
  return (
    <Card title="Otros dispositivos" note={sessions.length > 0 && `Tu cuenta está abierta en ${count(sessions.length, 'lugar más', 'lugares más')}`}
      side={present.length > 1 && (
        <Segmented label="Dónde" value={client} onChange={setWanted} options={[{ value: 'ALL', label: 'Todos' }, ...present.map((c) => ({ value: c, label: CLIENTS[c].short }))]} />
      )}>
      {sessions.length === 0
        ? <Empty title="No hay otros">Tu cuenta está abierta solo en este dispositivo.</Empty>
        : (
          <Paged key={client} size={PER_PAGE} items={client === 'ALL' ? sessions : sessions.filter((s) => s.client === client)}>
            {(page) => <ul className="vk-rows">{page.map((s) => <Device key={s.id} session={s} onClose={() => onClose(s)} />)}</ul>}
          </Paged>
        )}
    </Card>
  );
}

function SessionsBones() {
  return (
    <div className="vk-grid people">
      <Card title="Este dispositivo"><RowBones rows={1} shape="icon" /><span className="vk-button vk-block sessions-all" /></Card>
      <Card title="Otros dispositivos" note={<Bone width="210px" />}><RowBones rows={PER_PAGE} shape="icon" end="button" /></Card>
    </div>
  );
}

export function SessionsPage() {
  const navigate = useNavigate();
  const { signOut } = useAuthContext();
  const { refresh } = useRefresh();
  const metric = useMetric('sesiones', SessionsService.list, 'No pudimos cargar tus sesiones. Tocá la flecha para probar de nuevo.');
  const [closing, setClosing] = useState<DeviceSession | 'all' | null>(null);

  /** La sesión de este navegador ya se cerró en el servidor: salir y volver al login. */
  const leave = async () => {
    SessionsService.clearLocal();
    await signOut();
    navigate('/login');
  };
  const close = async () => {
    if (closing === 'all') {
      await SessionsService.revokeAll();
      return leave();
    }
    if (closing && (await SessionsService.revoke(closing.id))) return leave();
    setClosing(null);
    refresh();
  };

  return (
    <PanelPage>
      <PanelTop title="Mis sesiones" />
      <div className="vk-below">
        <Loaded metric={metric} skeleton={<SessionsBones />}>
          {(sessions) => {
            const current = sessions.find((s) => s.isCurrent);
            return (
              <div className="vk-grid people">
                <Card title="Este dispositivo">
                  {current ? <ul className="vk-rows"><Device session={current} /></ul> : <p className="vk-sub">No pudimos reconocer este navegador entre tus sesiones.</p>}
                  <button type="button" className="vk-button bad sessions-all" onClick={() => setClosing('all')}>Cerrar todas las sesiones</button>
                  <p className="vk-sub">Si no reconocés un dispositivo, cerralo y cambiá tu contraseña.</p>
                </Card>
                <OtherDevices sessions={sessions.filter((s) => !s.isCurrent)} onClose={setClosing} />
              </div>
            );
          }}
        </Loaded>
      </div>

      {closing && (
        <Confirm icon={IoLogOutOutline} title={closing === 'all' ? '¿Cerrar todas las sesiones?' : '¿Cerrar esta sesión?'} action={closing === 'all' ? 'Cerrar todas' : 'Cerrar sesión'}
          onConfirm={close} onClose={() => setClosing(null)}>
          {closing === 'all' ? 'Se cierra en la app, el panel y Vokkado Nutri, también en este navegador.' : `Se cierra tu cuenta en ${deviceOf(closing)} (${clientOf(closing).label}).`}
        </Confirm>
      )}
    </PanelPage>
  );
}
