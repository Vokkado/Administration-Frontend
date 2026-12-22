/** Estadísticas → Productos (rediseñada 2026-12-22): qué escanean, qué les dice la app, dónde y cuánto gasta la IA. */
import { useState } from 'react';
import {
  Bars, Card, Chip, count, Empty, FiltersMenu, Hero, Loaded, type Measure, number, PanelPage, PanelTop, PeriodPicker,
  ProductPhoto, RankTable, SearchBox, Segmented, Stack, TeamSwitch, useMetric, usePage, useSearch,
} from '../../components/panel';
import { StatisticsService, type ProductMeasure, type ProductSort, type ProductsReport, type RankedProduct, type StatsFilters } from '../../services/statistics.service';
import { AiCosts } from './components/AiCosts';
import { ProductDrawer, Score } from './components/ProductDrawer';
import { ScanMap } from './components/ScanMap';
import { scoreParts, verdictParts } from './components/scores';
import { useStatsFilters } from './components/useStatsFilters';
import './Statistics.css';

const FILTERS = ['gender', 'ageBucket'] as const;
const PAGE_SIZE = 8;
const ZONES = 7;
const MEASURES: Measure<ProductMeasure>[] = [
  { key: 'scans', label: 'Escaneos', one: 'escaneo', many: 'escaneos', fromScans: true },
  { key: 'people', label: 'Personas', one: 'persona', many: 'personas', fromScans: true },
  { key: 'products', label: 'Productos distintos', one: 'producto', many: 'productos', fromScans: true },
  {
    key: 'toCart', label: 'Al carrito', one: 'vez al carrito', many: 'veces al carrito', fromScans: true,
    note: ({ toCart, scans }) => (scans ? `${((toCart / scans) * 100).toLocaleString('es-UY', { maximumFractionDigits: 1 })} % de los escaneos` : 'Sin escaneos'),
  },
  { key: 'carts', label: 'Compras completadas', one: 'compra completada', many: 'compras completadas' },
];

export function ProductStatisticsPage() {
  const { filters, set, setPeriod, group, setGroup } = useStatsFilters();
  const report = useMetric(JSON.stringify([filters, group]), () => StatisticsService.getProducts(filters, group), 'No se pudieron cargar los productos. Probá de nuevo en unos segundos.');

  return (
    <PanelPage>
      <PanelTop title="Productos">
        <TeamSwitch value={filters.includeTeam} onChange={(includeTeam) => set({ includeTeam })} />
        <FiltersMenu fields={FILTERS} value={filters} onChange={set} />
        <PeriodPicker value={filters.period} onChange={setPeriod} />
      </PanelTop>
      <Loaded metric={report}>
        {(data) => (
          <>
            <Hero report={data} measures={MEASURES} period={filters.period} includeTeam={filters.includeTeam} group={group} onGroup={setGroup} />
            <div className="vk-grid three even">
              <Types types={data.types} scans={data.now.scans} />
              <Card title="Qué puntaje tienen" note="Los productos que escanean"><Stack items={scoreParts(data.scores)} /></Card>
              <Card title="Qué les dijo la app" note="El veredicto personal, en cada escaneo"><Stack items={verdictParts(data.verdicts)} /></Card>
            </div>
          </>
        )}
      </Loaded>
      <Ranking filters={filters} />
      <Loaded metric={report}>{(data) => <Where map={data.map} scans={data.now.scans} />}</Loaded>
      <AiCosts period={filters.period} />
    </PanelPage>
  );
}

function Types({ types, scans }: { types: ProductsReport['types']; scans: number }) {
  return (
    <Card title="Qué tipo de producto" note={`${count(types.count, 'tipo distinto', 'tipos distintos')}, los más escaneados`}>
      {types.count === 0 ? <Empty title="Sin escaneos en estas fechas" /> : <Bars total={scans} items={types.top.map((t) => ({ label: t.name, value: t.n }))} />}
    </Card>
  );
}

function Where({ map, scans }: { map: ProductsReport['map']; scans: number }) {
  const located = map.zones.reduce((n, z) => n + z.n, 0);
  return (
    <Card className="vk-below" title="Dónde escanean">
      <div className="vk-map-grid">
        <ScanMap points={map.points} />
        <div>
          {located === 0 ? <Empty title="Sin ubicaciones en estas fechas" /> : (
            <>
              <p className="vk-sub">{number(located)} de {count(scans, 'escaneo', 'escaneos')} con ubicación</p>
              <Bars total={located} items={map.zones.slice(0, ZONES).map((z) => ({ label: z.name, value: z.n }))} />
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

function Ranking({ filters }: { filters: StatsFilters }) {
  const { text, setText, term } = useSearch();
  const [sort, setSort] = useState<ProductSort>('scans');
  const [show, setShow] = useState<'all' | 'pending'>('all');
  const scope = JSON.stringify([filters, term, sort, show]);
  const [page, setPage] = usePage(scope);
  const [open, setOpen] = useState<RankedProduct | null>(null);
  const products = useMetric(`${scope}|${page}`,
    () => StatisticsService.getProductRanking(filters, { sort, search: term, pending: show === 'pending', offset: page * PAGE_SIZE, limit: PAGE_SIZE }),
    'No se pudo cargar la lista. Probá de nuevo en unos segundos.');

  return (
    <Card className="vk-below" title="Los más escaneados" side={(
      <div className="vk-filters vk-list-tools">
        <Segmented label="Cuáles" value={show} options={[{ value: 'all', label: 'Todos' }, { value: 'pending', label: 'Sin validar' }]} onChange={setShow} />
        <SearchBox placeholder="Nombre, marca o código" value={text} onChange={setText} />
      </div>
    )}>
      <RankTable metric={products} sort={sort} onSort={setSort} page={page} size={PAGE_SIZE} onPage={setPage} onOpen={setOpen}
        empty={<Empty title="No hay productos">Probá con otra búsqueda o un período más largo.</Empty>}
        first={{ label: 'Producto', cell: (p) => (
          <>
            <ProductPhoto src={p.image} />
            <span className="vk-grow"><b>{p.name}</b><span className="vk-sub">{p.brand || p.type}{!p.validated && <> <Chip tone="warn">Sin validar</Chip></>}</span></span>
          </>
        ) }}
        columns={[
          { label: 'Puntaje', cell: (p) => <Score {...p} /> },
          { sort: 'scans', label: 'Escaneos', cell: (p) => number(p.scans), zero: (p) => !p.scans },
          { sort: 'people', label: 'Personas', cell: (p) => number(p.people), zero: (p) => !p.people },
          { sort: 'toCart', label: 'Al carrito', cell: (p) => number(p.toCart), zero: (p) => !p.toCart },
        ]} />
      {open && <ProductDrawer product={open} filters={filters} onClose={() => setOpen(null)} />}
    </Card>
  );
}
