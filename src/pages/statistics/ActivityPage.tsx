/**
 * Estadísticas → Actividad (2026-12-16): cuánta gente usa la app, cuánta la deja y qué errores hay.
 * Arranca sin las cuentas del equipo: con pocos usuarios, los socios tapaban el uso real.
 */
import { useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { PageHeader, PageTabs } from '../../components/ui';
import { UsagePanel } from './components/UsagePanel';
import { ErrorsPanel } from './components/ErrorsPanel';
import './Activity.css';

const TABS = [{ key: 'uso' as const, label: 'Uso' }, { key: 'errores' as const, label: 'Errores' }];

export function ActivityPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('ver') === 'errores' ? 'errores' : 'uso';

  return (
    <AdminLayout className="page-activity">
      <PageHeader
        title="Actividad"
        description={tab === 'uso'
          ? 'Cuánta gente usa la app de verdad, y cuánta la deja.'
          : 'Fallas y demoras del servidor. Los errores que pasan dentro del teléfono todavía no se registran.'}
        aboveTitle={(
          <PageTabs label="Secciones de actividad" tabs={TABS} active={tab}
            onChange={(key) => setParams(key === 'uso' ? {} : { ver: key }, { replace: true })} />
        )}
      />
      {tab === 'uso' ? <UsagePanel /> : <ErrorsPanel />}
    </AdminLayout>
  );
}
