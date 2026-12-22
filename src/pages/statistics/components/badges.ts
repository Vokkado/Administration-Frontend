import type { Badge, BadgeMetric, BadgeTier } from '../../../services/statistics.service';

/** Los 7 niveles, del primero al último. Los nombres se pueden cambiar insignia por insignia; estos son los de todas. */
export const LEVELS: { tier: BadgeTier; name: string }[] = [
  { tier: 'iron', name: 'Nuevito' }, { tier: 'bronze', name: 'Con pilas' }, { tier: 'silver', name: 'Enganchado' }, { tier: 'gold', name: 'Crack' },
  { tier: 'diamond', name: 'Máquina' }, { tier: 'titanium', name: 'Fenómeno' }, { tier: 'green', name: 'Leyenda' },
];
export const levelOf = (tier: BadgeTier) => LEVELS.findIndex((l) => l.tier === tier);

export const FAMILIES: Record<BadgeMetric, { name: string; what: string; one: string; many: string }> = {
  scans: { name: 'Explorador', what: 'Escaneos', one: 'escaneo', many: 'escaneos' },
  uploads: { name: 'Colaborador', what: 'Productos aprobados', one: 'producto aprobado', many: 'productos aprobados' },
  carts: { name: 'Comprador', what: 'Compras completadas', one: 'compra completada', many: 'compras completadas' },
  days: { name: 'Constante', what: 'Días distintos escaneando', one: 'día', many: 'días' },
};
export const METRICS = Object.keys(FAMILIES) as BadgeMetric[];

/** "Explorador Crack" → "Crack". Si le cambiaron el nombre por otro, va entero. */
export function shortName({ name, metric }: Pick<Badge, 'name' | 'metric'>) {
  const family = `${FAMILIES[metric].name} `;
  return name.startsWith(family) ? name.slice(family.length) : name;
}
