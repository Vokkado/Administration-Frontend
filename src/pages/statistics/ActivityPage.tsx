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
import { NotificationsPanel } from './components/NotificationsPanel';
import './Activity.css';

const TABS = [
  { key: 'uso' as const, label: 'Uso' },
  { key: 'faltan' as const, label: 'Qué buscan' },
  { key: 'avisos' as const, label: 'Notificaciones' },
  { key: 'errores' as const, label: 'Errores' },
];
const DESCRIPTIONS = {
  uso: 'Cuánta gente usa la app de verdad, y cuánta la deja.',
  faltan: 'Lo que escanean y no tenemos, y lo que escriben en el buscador. Se guarda sin saber quién fue.',
  avisos: 'Los avisos que mandamos a los teléfonos.',
  errores: 'Fallas y demoras del servidor. Los errores que pasan dentro del teléfono todavía no se registran.',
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
      {tab === 'avisos' && <NotificationsPanel />}
      {tab === 'errores' && <ErrorsPanel />}
    </AdminLayout>
  );
}
