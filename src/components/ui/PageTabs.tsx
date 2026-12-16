import './PageTabs.css';

export interface PageTab<K extends string> {
  key: K;
  label: string;
}

interface PageTabsProps<K extends string> {
  tabs: PageTab<K>[];
  active: K;
  onChange: (key: K) => void;
  /** Nombre del grupo de pestañas para el lector de pantalla. */
  label: string;
}

/**
 * Pestañas de una página (arriba del título o del contenido), con el estilo de las de Ingredientes:
 * texto en color secundario y la activa subrayada en verde.
 *
 * Son un grupo de botones (nav + aria-current), no el patrón ARIA de tabs: ese promete flechas y paneles
 * asociados que estas secciones no tienen (análisis 2026-11-28). Se recorren con Tab como cualquier botón.
 */
export function PageTabs<K extends string>({ tabs, active, onChange, label }: PageTabsProps<K>) {
  return (
    <nav className="page-tabs" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          aria-current={active === tab.key ? 'page' : undefined}
          className={`page-tab${active === tab.key ? ' active' : ''}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
