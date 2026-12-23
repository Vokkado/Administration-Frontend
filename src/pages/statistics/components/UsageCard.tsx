import { useState } from 'react';
import { BarBones, Bars, Card, dayMonth, Empty, Loaded, Paged, Segmented, useMetric } from '../../../components/panel';
import { AppMetricsService, type PeopleFilters } from '../../../services/appMetrics.service';
import { actionName } from './actions';
import { byName } from './screens';

/** Todo lo que se hizo en la app y las pantallas que se miraron, de lo más usado a lo menos. */
export function UsageCard({ filters: { period, includeTeam }, version }: { filters: PeopleFilters; version: number }) {
  const [show, setShow] = useState<'actions' | 'screens'>('actions');
  const usage = useMetric(JSON.stringify([period, includeTeam, version]), () => AppMetricsService.getUsage(period, includeTeam), 'No se pudo cargar qué usan de la app. Probá de nuevo en unos segundos.');
  return (
    <Card className="vk-below" title="Qué usan de la app" note="Cuántas veces se hizo cada cosa. No cambia con los filtros de edad, género y teléfono." side={(
      <Segmented label="Qué ver" value={show} onChange={setShow} options={[{ value: 'actions', label: 'Acciones' }, { value: 'screens', label: 'Pantallas' }]} />
    )}>
      <Loaded metric={usage} skeleton={<div className="vk-shine"><BarBones names={10} /></div>}>
        {({ actions, screens, since }) => {
          const items = show === 'screens' ? byName(screens) : actions.map((a) => ({ label: actionName(a.action), value: a.times }));
          if (items.length === 0) return show === 'screens' ? <Empty title="Todavía no hay pantallas">Se registran desde la próxima versión de la app.</Empty> : <Empty title="Nadie usó la app en estas fechas" />;
          return (
            <>
              <Paged key={show} items={items} size={10}>{(page) => <Bars items={page} />}</Paged>
              {show === 'actions' && since && since > period.from && <p className="vk-sub">Los productos abiertos y sumados al carrito se miden desde antes; el resto, desde el {dayMonth(since)}.</p>}
            </>
          );
        }}
      </Loaded>
    </Card>
  );
}
