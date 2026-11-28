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
 */
export function PageTabs<K extends string>({ tabs, active, onChange, label }: PageTabsProps<K>) {
  return (
    <div className="page-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={active === tab.key}
          className={`page-tab${active === tab.key ? ' active' : ''}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
