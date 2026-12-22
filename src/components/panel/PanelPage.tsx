import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IoChevronBack, IoRefresh } from 'react-icons/io5';
import { sectionHref } from '../../config/panelSections';
import { usePanelNavigation } from '../../hooks/usePanelNavigation';
import { AdminLayout } from '../layout/AdminLayout';
import { Segmented } from './Basics';
import { useRefresh } from './useMetric';
import './panel.css';

/** Marco de toda pantalla con el diseño nuevo: menú de arriba, fondo y estilos. */
export function PanelPage({ children }: { children: ReactNode }) {
  return <AdminLayout className="vk-page">{children}</AdminLayout>;
}

function RefreshButton() {
  const { busy, refresh } = useRefresh();
  return (
    <button type="button" className="vk-control vk-refresh" aria-label="Actualizar" title="Actualizar" aria-busy={busy} disabled={busy} onClick={refresh}><IoRefresh aria-hidden /></button>
  );
}

/** Volver, el título, los controles de la pantalla y la flecha de actualizar. */
export function PanelTop({ title, children }: { title: string; children?: ReactNode }) {
  const { location } = usePanelNavigation();
  return (
    <>
      <Link className="vk-back" to={location ? sectionHref(location.section.key) : '/dashboard'}><IoChevronBack aria-hidden />Volver</Link>
      <div className="vk-top">
        <h1>{title}</h1>
        {children && <div className="vk-filters">{children}</div>}
        <RefreshButton />
      </div>
    </>
  );
}

export function TeamSwitch({ value, onChange }: { value: boolean; onChange: (includeTeam: boolean) => void }) {
  return (
    <Segmented label="Cuentas" value={value ? 'con' : 'sin'} options={[{ value: 'sin', label: 'Sin socios' }, { value: 'con', label: 'Con socios' }]}
      onChange={(v) => onChange(v === 'con')} />
  );
}
