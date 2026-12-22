/**
 * Dónde está el usuario dentro de las secciones del panel (2026-12-18): qué pestañas ve según su rol, cuál está
 * activa y, en una pantalla interna, en qué grupo y pantalla está (para el camino de vuelta).
 */
import { useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useRoles } from './useRoles';
import {
  findLocation,
  isSectionKey,
  rememberedSection,
  SECTION_PARAM,
  sectionHref,
  visibleSections,
  type PanelLocation,
  type PanelSectionConfig,
} from '../config/panelSections';

export interface PanelNavigation {
  sections: PanelSectionConfig[];
  /** La pestaña activa: en el inicio, la elegida (URL, si no la última usada); en otra pantalla, la que la contiene. */
  active: PanelSectionConfig | null;
  /** Solo fuera del inicio y si la pantalla está en alguna sección (Mis sesiones, por ejemplo, no está). */
  location: PanelLocation | null;
  onDashboard: boolean;
}

export function usePanelNavigation(): PanelNavigation {
  const { roles } = useRoles();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const sections = useMemo(() => visibleSections(roles), [roles]);

  const onDashboard = pathname === '/dashboard';
  const location = onDashboard ? null : findLocation(sections, pathname);

  let active: PanelSectionConfig | null;
  if (onDashboard) {
    const requested = params.get(SECTION_PARAM) ?? rememberedSection();
    active = sections.find((section) => isSectionKey(requested) && section.key === requested) ?? sections[0] ?? null;
  } else {
    active = location?.section ?? null;
  }

  return { sections, active, location, onDashboard };
}

/** A dónde lleva "Volver": de una pantalla de adentro (/reports/123) a su listado; si no, al inicio en su pestaña. */
export function usePanelBack(): string {
  const { location } = usePanelNavigation();
  if (!location) return '/dashboard';
  return location.exact ? sectionHref(location.section.key) : location.card.path;
}
