import { useState } from 'react';
import { defaultGroup, lastYear } from '../../../components/panel';
import type { Period, SeriesGroup } from '../../../services/appMetrics.service';
import type { StatsFilters } from '../../../services/statistics.service';

/** Fechas, socios y filtros de Usuarios y Productos. Al cambiar las fechas, el gráfico se agrupa como conviene a ese largo. */
export function useStatsFilters() {
  const [filters, setFilters] = useState<StatsFilters>(() => ({ period: lastYear(), includeTeam: false, gender: '', ageBucket: '', provider: '' }));
  const [group, setGroup] = useState<SeriesGroup>(() => defaultGroup(filters.period));
  const set = (patch: Partial<StatsFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const setPeriod = (period: Period) => { set({ period }); setGroup(defaultGroup(period)); };
  return { filters, set, setPeriod, group, setGroup };
}
