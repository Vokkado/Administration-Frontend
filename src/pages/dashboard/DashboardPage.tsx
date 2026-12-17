import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, DashboardCard, PageTabs } from '../../components/ui';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useRoles } from '../../hooks/useRoles';
import { ADMIN_ONLY_ROLES, CATALOG_ROLES } from '../../modules/auth/types';
import './DashboardPage.css';
import { AgenticCard } from '../agentic/AgenticCard';

/* ─────────────────────────────────────────────────────────────
 * CONFIGURACIÓN DEL DASHBOARD
 * Tres pestañas (decisión 2026-11-28): General (lo que usan la app y la web
 * de nutricionistas: catálogo y cuentas del panel), Vokkado App (solo la app
 * móvil) y Vokkado Nutri (solo la web de nutricionistas). Para agregar, quitar
 * o mover tarjetas o grupos, solo se modifica DASHBOARD_SECTIONS.
 * ───────────────────────────────────────────────────────────── */

interface DashboardCardConfig {
  title: string;
  description: string;
  path: string;
  buttonLabel: string;
  /** Roles que ven la tarjeta, si es más restrictiva que su grupo. Por defecto, los del grupo. */
  roles?: string[];
}

interface DashboardGroupConfig {
  name: string;
  /** Roles que ven el grupo (alcanza con uno). */
  roles: string[];
  /** Color inicio del gradiente */
  color: string;
  /** Color fin del gradiente */
  colorEnd: string;
  cards: DashboardCardConfig[];
}

type SectionKey = 'general' | 'app' | 'nutri';

interface DashboardSectionConfig {
  key: SectionKey;
  label: string;
  groups: DashboardGroupConfig[];
}

const DASHBOARD_SECTIONS: DashboardSectionConfig[] = [
  {
    key: 'general',
    label: 'General',
    groups: [
      {
        name: 'Validación',
        roles: CATALOG_ROLES,
        color: 'var(--color-warning, #f59e0b)',
        colorEnd: 'var(--color-primary-light)',
        cards: [
          { title: 'Validar productos', description: 'Revisá los productos cargados por IA: confirmá ingredientes, alérgenos y nutrición', path: '/validation', buttonLabel: 'Validar productos' },
          // Enriquecer corre en lote y consume servicios externos: solo admin (ver ROLES.md).
          { title: 'Enriquecer productos', description: 'Buscá en internet la nutrición e ingredientes que les faltan a las fichas de referencia', path: '/enrichment', buttonLabel: 'Enriquecer', roles: ADMIN_ONLY_ROLES },
        ],
      },
      {
        name: 'Catálogo',
        roles: CATALOG_ROLES,
        color: 'var(--color-primary)',
        colorEnd: 'var(--color-primary-light)',
        cards: [
          { title: 'Productos', description: 'Gestiona los productos alimenticios', path: '/products', buttonLabel: 'Ver Productos' },
          { title: 'Ingredientes', description: 'Gestiona los ingredientes', path: '/ingredients', buttonLabel: 'Ver Ingredientes' },
          { title: 'Categorías', description: 'Gestiona las categorías de productos', path: '/categories', buttonLabel: 'Ver Categorías' },
          { title: 'Tags', description: 'Validá y corregí los tags de los productos (los usan las alternativas)', path: '/tags', buttonLabel: 'Ver Tags' },
          { title: 'Empresas', description: 'Gestiona las empresas productoras', path: '/companies', buttonLabel: 'Ver Empresas' },
        ],
      },
      {
        name: 'Composición',
        roles: CATALOG_ROLES,
        color: 'var(--color-secondary)',
        colorEnd: 'var(--color-primary-light)',
        cards: [
          { title: 'Restricciones', description: 'Gestiona las restricciones alimenticias', path: '/restrictions', buttonLabel: 'Ver Restricciones' },
          { title: 'Alérgenos', description: 'Gestiona los alérgenos del sistema', path: '/allergens', buttonLabel: 'Ver Alérgenos' },
          { title: 'Sellos', description: 'Sellos de asociación que el usuario marca al cargar (ACELU, ADU, sin gluten…)', path: '/seals', buttonLabel: 'Ver Sellos' },
          { title: 'Atributos', description: 'Gestiona atributos y tipos de atributo', path: '/attributes', buttonLabel: 'Ver Atributos' },
          { title: 'Valores Nutricionales', description: 'Gestiona los valores nutricionales', path: '/nutrition-facts', buttonLabel: 'Ver Valores Nutricionales' },
          { title: 'Puntaje', description: 'Familias del puntaje (el máximo de cada una y por qué) y productos con puntaje aproximado (≈)', path: '/score', buttonLabel: 'Ver Puntaje' },
        ],
      },
      {
        name: 'Cuentas del panel',
        roles: ADMIN_ONLY_ROLES,
        color: 'var(--color-grey)',
        colorEnd: 'var(--color-border)',
        cards: [
          { title: 'Accesos y roles', description: 'Administra las cuentas y qué rol tiene cada una', path: '/users', buttonLabel: 'Ver Accesos' },
          { title: 'Solicitudes de acceso', description: 'Aprobá o rechazá los pedidos de acceso al panel', path: '/access-requests', buttonLabel: 'Ver Solicitudes' },
        ],
      },
    ],
  },
  {
    key: 'app',
    label: 'Vokkado App',
    groups: [
      {
        name: 'Contenido de la app',
        roles: CATALOG_ROLES,
        color: 'var(--color-secondary)',
        colorEnd: 'var(--color-primary-light)',
        cards: [
          { title: 'Metas y Embarazo', description: 'Textos y umbrales de las metas que eligen los usuarios, qué se le avisa a una embarazada y qué señales de ingredientes usan', path: '/goals', buttonLabel: 'Ver Metas y Embarazo' },
          { title: 'Preguntas frecuentes', description: 'Gestiona las FAQs visibles en la app', path: '/faqs', buttonLabel: 'Ver FAQs', roles: ADMIN_ONLY_ROLES },
          { title: 'Términos y Privacidad', description: 'Edita y publica nuevas versiones de los Términos y la Política de Privacidad', path: '/legal', buttonLabel: 'Editar Términos', roles: ADMIN_ONLY_ROLES },
        ],
      },
      {
        name: 'Administración',
        roles: ADMIN_ONLY_ROLES,
        color: 'var(--color-grey)',
        colorEnd: 'var(--color-border)',
        cards: [
          { title: 'Reportes', description: 'Gestiona reportes de BUG y productos faltantes', path: '/reports', buttonLabel: 'Ver Reportes' },
          { title: 'Notificaciones', description: 'Envía notificaciones push a los usuarios', path: '/notifications', buttonLabel: 'Ver Notificaciones' },
          { title: 'Versiones de la app', description: 'Versión mínima obligatoria y actual de Android e iOS: con una menor, la app pide actualizar', path: '/app-versions', buttonLabel: 'Ver Versiones' },
        ],
      },
      {
        name: 'Estadísticas',
        roles: ADMIN_ONLY_ROLES,
        color: 'var(--color-primary)',
        colorEnd: 'var(--color-primary-light)',
        cards: [
          { title: 'Actividad', description: 'Cuánta gente usa la app, cuánta la deja y qué errores hay, con o sin los socios', path: '/statistics/activity', buttonLabel: 'Ver Actividad' },
          { title: 'Usuarios', description: 'Ranking de contribuidores: puntos, escaneos, cargas, aprobados y carritos', path: '/statistics/users', buttonLabel: 'Ver Usuarios' },
          { title: 'Productos', description: 'Cantidad de escaneos por producto y detalle demográfico', path: '/statistics/products', buttonLabel: 'Ver Productos' },
          { title: 'Insignias', description: 'Editar nombre, umbral (cantidad) y foto de cada insignia', path: '/statistics/badges', buttonLabel: 'Ver Insignias' },
        ],
      },
    ],
  },
  {
    key: 'nutri',
    label: 'Vokkado Nutri',
    groups: [
      {
        name: 'Administración',
        roles: ADMIN_ONLY_ROLES,
        color: 'var(--color-grey)',
        colorEnd: 'var(--color-border)',
        cards: [
          { title: 'Nutricionistas', description: 'Qué plan rige para cada nutricionista y los accesos sin costo que les da Vokkado', path: '/nutritionists', buttonLabel: 'Ver Nutricionistas' },
          { title: 'Planes', description: 'Precios y límites de pacientes, cupones y revisiones de cobros', path: '/billing-plans', buttonLabel: 'Ver Planes' },
          { title: 'Verificaciones profesionales', description: 'Verificá la matrícula de los nutricionistas para que vinculen pacientes con la app', path: '/professional-verifications', buttonLabel: 'Ver Verificaciones' },
        ],
      },
    ],
  },
];

/** Parámetro de la URL con la pestaña (/dashboard?seccion=nutri): el link se puede compartir. */
const SECTION_PARAM = 'seccion';
/** La última pestaña elegida, para volver a ella al entrar al dashboard sin parámetro. Es una preferencia de quien mira. */
const SECTION_STORAGE_KEY = 'dashboard.section';

function isSectionKey(value: string | null): value is SectionKey {
  return DASHBOARD_SECTIONS.some((section) => section.key === value);
}

function rememberedSection(): string | null {
  try {
    return localStorage.getItem(SECTION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function rememberSection(key: SectionKey): void {
  try {
    localStorage.setItem(SECTION_STORAGE_KEY, key);
  } catch {
    // Sin almacenamiento (modo privado): solo no se recuerda.
  }
}

/* ───────────────────────────────────────────────────────────── */

export function DashboardPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { roles } = useRoles();
  const can = (allowed: string[]) => allowed.some((role) => roles.includes(role));

  // Cada pestaña muestra solo lo que el rol puede ver; una pestaña sin nada visible no aparece
  // (el editor de catálogo no ve Vokkado Nutri). El backend igual bloquea lo que no corresponde.
  const sections = DASHBOARD_SECTIONS.map((section) => ({
    ...section,
    groups: section.groups
      .filter((group) => can(group.roles))
      .map((group) => ({ ...group, cards: group.cards.filter((card) => !card.roles || can(card.roles)) }))
      .filter((group) => group.cards.length > 0),
  })).filter((section) => section.groups.length > 0);

  const requested = params.get(SECTION_PARAM) ?? rememberedSection();
  const active = sections.find((section) => isSectionKey(requested) && section.key === requested) ?? sections[0];

  const selectSection = (key: SectionKey) => {
    rememberSection(key);
    setParams({ [SECTION_PARAM]: key }, { replace: true });
  };

  return (
    <AdminLayout
      className="page-dashboard"
      headerContent={
        // Las pestañas van en el header de arriba (decisión 2026-11-28).
        active && sections.length > 1 ? (
          <PageTabs<SectionKey>
            label="Secciones del panel"
            active={active.key}
            onChange={selectSection}
            tabs={sections.map(({ key, label }) => ({ key, label }))}
          />
        ) : undefined
      }
    >

      <div className="dashboard-groups" key={active?.key}>
        {active?.groups.map((group) => (
          <section key={group.name} className="dashboard-group">
            <h3 className="dashboard-group-title">{group.name}</h3>

            <div className="dashboard-grid">
              {group.cards.map((card) => (
                <DashboardCard
                  key={card.path}
                  title={card.title}
                  description={card.description}
                  color={group.color}
                  colorEnd={group.colorEnd}
                >
                  <Button variant="primary" fullWidth onClick={() => navigate(card.path)}>
                    {card.buttonLabel}
                  </Button>
                </DashboardCard>
              ))}
              {/* Agentic Validator: tercera de Validación, con su propia tarjeta animada. */}
              {group.name === 'Validación' && <AgenticCard />}
            </div>
          </section>
        ))}
      </div>
    </AdminLayout>
  );
}
