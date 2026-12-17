/**
 * Estadísticas → Actividad (2026-12-16): cuánta gente usa la app, cuánta la deja y qué errores hay.
 * Arranca sin las cuentas del equipo: con pocos usuarios, los socios tapaban el uso real.
 */
import { useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { PageHeader, PageTabs } from '../../components/ui';
import { UsagePanel } from './components/UsagePanel';
import { ErrorsPanel } from './components/ErrorsPanel';
import { MissingPanel } from './components/MissingPanel';
import { PersonPanel } from './components/PersonPanel';
import { DevicesPanel } from './components/DevicesPanel';
import { NotificationsPanel } from './components/NotificationsPanel';
import './Activity.css';

const TABS = [
  { key: 'uso' as const, label: 'Uso' },
  { key: 'faltan' as const, label: 'Qué buscan' },
  { key: 'persona' as const, label: 'Por persona' },
  { key: 'avisos' as const, label: 'Notificaciones' },
  { key: 'permisos' as const, label: 'Permisos' },
  { key: 'errores' as const, label: 'Errores' },
];
const DESCRIPTIONS = {
  uso: 'Cuánta gente usa la app de verdad, y cuánta la deja.',
  faltan: 'Lo que escanean y no tenemos, y lo que escriben en el buscador.',
  persona: 'Qué hizo cada uno en la app, por fecha.',
  avisos: 'Los avisos que mandamos, quién entró y a quién le podemos avisar.',
  permisos: 'Lo que puede frenar a alguien: permisos, versión vieja o el primer uso.',
  errores: 'Lo que falla en el servidor y dentro del teléfono.',
};

export function ActivityPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.key === params.get('ver'))?.key ?? 'uso';

  return (
    <AdminLayout className="page-activity">
      <PageHeader
        title="Actividad"
        description={DESCRIPTIONS[tab]}
        aboveTitle={(
          <PageTabs label="Secciones de actividad" tabs={TABS} active={tab}
            onChange={(key) => setParams(key === 'uso' ? {} : { ver: key }, { replace: true })} />
        )}
      />
      {tab === 'uso' && <UsagePanel />}
      {tab === 'faltan' && <MissingPanel />}
      {tab === 'persona' && <PersonPanel />}
      {tab === 'avisos' && <NotificationsPanel />}
      {tab === 'permisos' && <DevicesPanel />}
      {tab === 'errores' && <ErrorsPanel />}
    </AdminLayout>
  );
}
