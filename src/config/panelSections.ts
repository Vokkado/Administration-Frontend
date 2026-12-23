/**
 * Secciones del panel (las 3 pestañas, sus grupos y sus pantallas). Las usan el inicio (los mosaicos), el header
 * (qué pestaña está activa en cada pantalla) y el camino de vuelta de las pantallas internas (2026-12-18).
 */
import type { IconType } from 'react-icons';
import {
  IoBarChart, IoBarChartOutline, IoBarcode, IoBarcodeOutline, IoBriefcase, IoBriefcaseOutline, IoBug, IoBugOutline,
  IoCard, IoCardOutline, IoCheckmarkDoneCircle, IoCheckmarkDoneCircleOutline, IoColorWand, IoColorWandOutline, IoCube,
  IoCubeOutline, IoDocumentText, IoDocumentTextOutline, IoFlag, IoFlagOutline, IoGitNetwork, IoGitNetworkOutline, IoGrid, IoGridOutline, IoHelpCircle,
  IoHelpCircleOutline, IoKey, IoKeyOutline, IoLeaf, IoLeafOutline, IoLockClosed, IoLockClosedOutline, IoMailUnread, IoMailUnreadOutline, IoMedal,
  IoMedalOutline, IoNotifications, IoNotificationsOutline, IoOptions, IoOptionsOutline, IoPeople, IoPeopleOutline,
  IoPerson, IoPersonOutline, IoPhonePortrait, IoPhonePortraitOutline, IoPricetag, IoPricetagOutline, IoPulse,
  IoPulseOutline, IoRemoveCircle, IoRemoveCircleOutline, IoRibbon, IoRibbonOutline, IoShieldCheckmark,
  IoShieldCheckmarkOutline, IoStar, IoStarOutline, IoWarning, IoWarningOutline,
} from 'react-icons/io5';
import { ADMIN_ONLY_ROLES, CATALOG_ROLES } from '../modules/auth/types';

/* ─────────────────────────────────────────────────────────────
 * CONFIGURACIÓN DE LAS SECCIONES DEL PANEL
 * Tres pestañas (decisión 2026-11-28): General (lo que usan la app y la web
 * de nutricionistas: catálogo y cuentas del panel), Vokkado App (solo la app
 * móvil) y Vokkado Nutri (solo la web de nutricionistas). Para agregar, quitar
 * o mover mosaicos o grupos, solo se modifica PANEL_SECTIONS.
 * Desde 2026-12-17 cada sección es un mosaico chico (ícono + nombre) en una grilla
 * pareja por grupo; la descripción queda como tooltip.
 * ───────────────────────────────────────────────────────────── */

export interface PanelCardConfig {
  title: string;
  description: string;
  path: string;
  icon: IconType;
  /** La versión rellena del ícono: la muestra el mosaico al pasar el mouse. */
  iconActive: IconType;
  /**
   * Mosaico especial en el inicio: 'agentic' es el del Workflow de validación (con el estado de la cola).
   * Igual cuenta para las pestañas y el camino de vuelta.
   */
  special?: 'agentic';
  /** Para el buscador: otras palabras con las que alguien la buscaría. */
  words?: string;
  /** Para el buscador: las pestañas de adentro. */
  parts?: { title: string; path: string }[];
  /** Roles que ven la tarjeta, si es más restrictiva que su grupo. Por defecto, los del grupo. */
  roles?: string[];
}

export interface PanelGroupConfig {
  name: string;
  /** Roles que ven el grupo (alcanza con uno). */
  roles: string[];
  cards: PanelCardConfig[];
}

export type SectionKey = 'general' | 'app' | 'nutri';

export interface PanelSectionConfig {
  key: SectionKey;
  label: string;
  groups: PanelGroupConfig[];
}

export const PANEL_SECTIONS: PanelSectionConfig[] = [
  {
    key: 'general',
    label: 'General',
    groups: [
      {
        name: 'Validación',
        roles: CATALOG_ROLES,
        cards: [
          // Solo admin: el editor de catálogo valida desde Validar productos.
          { title: 'Workflow de validación', description: 'Lee las etiquetas, completa las fichas y vos validás lo que dejó listo', path: '/agentic', icon: IoGitNetworkOutline, iconActive: IoGitNetwork, special: 'agentic', roles: ADMIN_ONLY_ROLES, words: 'agentic validator agentes ia', parts: [{ title: 'Control', path: '/agentic?tab=control' }, { title: 'Productos', path: '/agentic?tab=productos' }, { title: 'Listos', path: '/agentic?tab=listos' }, { title: 'Agentes', path: '/agentic?tab=agentes' }, { title: 'Medición', path: '/agentic?tab=medicion' }] },
          { title: 'Validar productos', description: 'Revisá los productos cargados por IA: confirmá ingredientes, alérgenos y nutrición', path: '/validation', icon: IoCheckmarkDoneCircleOutline, iconActive: IoCheckmarkDoneCircle, words: 'cola fotos' },
          // Enriquecer corre en lote y consume servicios externos: solo admin (ver ROLES.md).
          { title: 'Enriquecer productos', description: 'Buscá en internet la nutrición e ingredientes que les faltan a las fichas de referencia', path: '/enrichment', icon: IoColorWandOutline, iconActive: IoColorWand, roles: ADMIN_ONLY_ROLES },
        ],
      },
      {
        name: 'Catálogo',
        roles: CATALOG_ROLES,
        cards: [
          { title: 'Productos', description: 'Gestiona los productos alimenticios', path: '/products', icon: IoCubeOutline, iconActive: IoCube },
          { title: 'Ingredientes', description: 'Gestiona los ingredientes', path: '/ingredients', icon: IoLeafOutline, iconActive: IoLeaf },
          { title: 'Categorías', description: 'Gestiona las categorías de productos', path: '/categories', icon: IoGridOutline, iconActive: IoGrid },
          { title: 'Tags', description: 'Validá y corregí los tags de los productos (los usan las alternativas)', path: '/tags', icon: IoPricetagOutline, iconActive: IoPricetag },
          { title: 'Empresas', description: 'Gestiona las empresas productoras', path: '/companies', icon: IoBriefcaseOutline, iconActive: IoBriefcase },
          { title: 'Metas y Embarazo', description: 'Textos y umbrales de las metas que eligen los usuarios, qué se le avisa a una embarazada y qué señales de ingredientes usan', path: '/goals', icon: IoFlagOutline, iconActive: IoFlag },
        ],
      },
      {
        name: 'Composición',
        roles: CATALOG_ROLES,
        cards: [
          { title: 'Restricciones', description: 'Gestiona las restricciones alimenticias', path: '/restrictions', icon: IoRemoveCircleOutline, iconActive: IoRemoveCircle },
          { title: 'Alérgenos', description: 'Gestiona los alérgenos del sistema', path: '/allergens', icon: IoWarningOutline, iconActive: IoWarning },
          { title: 'Sellos', description: 'Sellos de asociación que el usuario marca al cargar (ACELU, ADU, sin gluten…)', path: '/seals', icon: IoRibbonOutline, iconActive: IoRibbon },
          { title: 'Atributos', description: 'Gestiona atributos y tipos de atributo', path: '/attributes', icon: IoOptionsOutline, iconActive: IoOptions },
          { title: 'Valores Nutricionales', description: 'Gestiona los valores nutricionales', path: '/nutrition-facts', icon: IoBarChartOutline, iconActive: IoBarChart },
          { title: 'Puntaje', description: 'Familias del puntaje (el máximo de cada una y por qué) y productos con puntaje aproximado (≈)', path: '/score', icon: IoStarOutline, iconActive: IoStar },
        ],
      },
      {
        name: 'Cuentas del panel',
        roles: ADMIN_ONLY_ROLES,
        cards: [
          { title: 'Accesos y roles', description: 'Administra las cuentas y qué rol tiene cada una', path: '/users', icon: IoKeyOutline, iconActive: IoKey, words: 'usuarios permisos admin editor' },
          { title: 'Solicitudes de acceso', description: 'Aprobá o rechazá los pedidos de acceso al panel', path: '/access-requests', icon: IoMailUnreadOutline, iconActive: IoMailUnread },
          { title: 'Seguridad', description: 'Quién entró al panel, quién quiso entrar sin permiso y qué ataques llegaron', path: '/security', icon: IoLockClosedOutline, iconActive: IoLockClosed, words: 'ataques bots ips intentos login registro' },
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
        roles: ADMIN_ONLY_ROLES,
        cards: [
          { title: 'Insignias', description: 'Editar nombre, umbral (cantidad) y foto de cada insignia', path: '/statistics/badges', icon: IoMedalOutline, iconActive: IoMedal },
          { title: 'Preguntas frecuentes', description: 'Gestiona las FAQs visibles en la app', path: '/faqs', icon: IoHelpCircleOutline, iconActive: IoHelpCircle },
          { title: 'Términos y Privacidad', description: 'Edita y publica nuevas versiones de los Términos y la Política de Privacidad', path: '/legal', icon: IoDocumentTextOutline, iconActive: IoDocumentText, words: 'legales' },
        ],
      },
      {
        name: 'Administración',
        roles: ADMIN_ONLY_ROLES,
        cards: [
          { title: 'Reportes', description: 'Gestiona reportes de BUG y productos faltantes', path: '/reports', icon: IoBugOutline, iconActive: IoBug },
          { title: 'Notificaciones', description: 'Envía notificaciones push a los usuarios', path: '/notifications', icon: IoNotificationsOutline, iconActive: IoNotifications },
          { title: 'Versiones de la app', description: 'Versión mínima obligatoria y actual de Android e iOS: con una menor, la app pide actualizar', path: '/app-versions', icon: IoPhonePortraitOutline, iconActive: IoPhonePortrait },
        ],
      },
      {
        name: 'Estadísticas',
        roles: ADMIN_ONLY_ROLES,
        cards: [
          { title: 'Actividad', description: 'Cuánta gente usa la app, cuánta la deja y qué errores hay, con o sin los socios', path: '/statistics/activity', icon: IoPulseOutline, iconActive: IoPulse, words: 'metricas estadisticas', parts: [{ title: 'Qué falta', path: '/statistics/activity?ver=faltan' }, { title: 'Personas', path: '/statistics/activity?ver=persona' }, { title: 'Avisos y teléfonos', path: '/statistics/activity?ver=avisos' }, { title: 'Errores', path: '/statistics/activity?ver=errores' }] },
          { title: 'Usuarios', description: 'Ranking de contribuidores: puntos, escaneos, cargas, aprobados y carritos', path: '/statistics/users', icon: IoPeopleOutline, iconActive: IoPeople },
          { title: 'Productos', description: 'Cantidad de escaneos por producto y detalle demográfico', path: '/statistics/products', icon: IoBarcodeOutline, iconActive: IoBarcode },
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
        cards: [
          { title: 'Actividad', description: 'Cuánto usan la web los nutricionistas, hasta dónde llegan y qué errores hay', path: '/nutri/activity', icon: IoPulseOutline, iconActive: IoPulse, words: 'metricas estadisticas', parts: [{ title: 'Consultas y turnos', path: '/nutri/activity?ver=consultas' }, { title: 'Nutricionistas', path: '/nutri/activity?ver=personas' }, { title: 'Planes y cobros', path: '/nutri/activity?ver=planes' }, { title: 'Errores', path: '/nutri/activity?ver=errores' }] },
          { title: 'Nutricionistas', description: 'Qué plan rige para cada nutricionista y los accesos sin costo que les da Vokkado', path: '/nutritionists', icon: IoPersonOutline, iconActive: IoPerson },
          { title: 'Planes', description: 'Precios y límites de pacientes, cupones y revisiones de cobros', path: '/billing-plans', icon: IoCardOutline, iconActive: IoCard, words: 'pagos suscripciones' },
          { title: 'Verificaciones profesionales', description: 'Verificá la matrícula de los nutricionistas para que vinculen pacientes con la app', path: '/professional-verifications', icon: IoShieldCheckmarkOutline, iconActive: IoShieldCheckmark },
        ],
      },
    ],
  },
];

/** Parámetro de la URL con la pestaña (/dashboard?seccion=nutri): el link se puede compartir. */
export const SECTION_PARAM = 'seccion';
/** La última pestaña elegida, para volver a ella al entrar al dashboard sin parámetro. Es una preferencia de quien mira. */
const SECTION_STORAGE_KEY = 'dashboard.section';

export function isSectionKey(value: string | null): value is SectionKey {
  return PANEL_SECTIONS.some((section) => section.key === value);
}

export function rememberedSection(): string | null {
  try {
    return localStorage.getItem(SECTION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function rememberSection(key: SectionKey): void {
  try {
    localStorage.setItem(SECTION_STORAGE_KEY, key);
  } catch {
    // Sin almacenamiento (modo privado): solo no se recuerda.
  }
}

/** Las pestañas, grupos y pantallas que ve quien tiene estos roles. Una pestaña sin nada visible no aparece. */
export function visibleSections(roles: string[]): PanelSectionConfig[] {
  const can = (allowed: string[]) => allowed.some((role) => roles.includes(role));
  return PANEL_SECTIONS.map((section) => ({
    ...section,
    groups: section.groups
      .filter((group) => can(group.roles))
      .map((group) => ({ ...group, cards: group.cards.filter((card) => !card.roles || can(card.roles)) }))
      .filter((group) => group.cards.length > 0),
  })).filter((section) => section.groups.length > 0);
}

/** Pantallas que ningún otro rol ve: llevan el punto gris en el inicio. */
export const isAdminOnly = (roles: string[]) => roles.every((role) => ADMIN_ONLY_ROLES.includes(role));

/** Link al inicio en esa pestaña. */
export function sectionHref(key: SectionKey): string {
  return `/dashboard?${SECTION_PARAM}=${key}`;
}

export interface PanelLocation {
  section: PanelSectionConfig;
  group: PanelGroupConfig;
  card: PanelCardConfig;
  /** true en la pantalla misma (/reports); false en una de adentro (/reports/123). */
  exact: boolean;
}

/** Dónde está una ruta dentro de las secciones (/validation/123 está en General, Validación, Validar productos). */
export function findLocation(sections: PanelSectionConfig[], pathname: string): PanelLocation | null {
  for (const section of sections) {
    for (const group of section.groups) {
      for (const card of group.cards) {
        if (pathname === card.path || pathname.startsWith(`${card.path}/`)) {
          return { section, group, card, exact: pathname === card.path };
        }
      }
    }
  }
  return null;
}
