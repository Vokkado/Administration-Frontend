/** Estadísticas → Productos (rediseñada 2026-12-22): qué escanean, qué les dice la app, dónde y cuánto gasta la IA. */
import { useState } from 'react';
import {
  BarBones, Bars, Bone, Card, Chip, count, Empty, FiltersMenu, Hero, HeroSkeleton, Loaded, type Measure, number,
  PanelPage, PanelTop, PeriodPicker, ProductPhoto, RankTable, SearchBox, Segmented, Skeleton, Stack, StackBones,
  TeamSwitch, TextBone, useMetric, usePage, useSearch,
} from '../../components/panel';
import { StatisticsService, type ProductMeasure, type ProductSort, type ProductsReport, type RankedProduct, type StatsFilters } from '../../services/statistics.service';
import { AiCosts } from './components/AiCosts';
import { ScoreBadge } from '../../components/ui';
import { ProductDrawer } from './components/ProductDrawer';
import { ScanMap } from './components/ScanMap';
import { SCORE_NAMES, scoreParts, VERDICT_NAMES, verdictParts } from './components/scores';
import { useStatsFilters } from './components/useStatsFilters';
import './Statistics.css';

const FILTERS = ['gender', 'ageBucket'] as const;
const PAGE_SIZE = 8;
const ZONES = 9;
const SCORES = { title: 'Qué puntaje tiene lo que escanean', note: 'Cuántos escaneos en cada nivel' };
const VERDICTS = { title: 'Qué les dijo la app', note: 'El veredicto personal, en cada escaneo' };
const NOWHERE: ProductsReport['map']['points'] = [];
const MEASURES: Measure<ProductMeasure>[] = [
  { key: 'scans', label: 'Escaneos', note: 'Contando repetidos', one: 'escaneo', many: 'escaneos', fromScans: true },
  { key: 'people', label: 'Usuarios activos', note: 'Miraron algún producto', one: 'persona miró algún producto', many: 'personas miraron algún producto', fromScans: true },
  { key: 'products', label: 'Productos distintos', note: 'Sin contar repetidos', one: 'producto distinto', many: 'productos distintos', fromScans: true },
  {
    key: 'toCart', label: 'Sumados al carrito', one: 'producto sumado al carrito', many: 'productos sumados al carrito', fromScans: true,
    note: ({ toCart, scans }) => (scans ? `${((toCart / scans) * 100).toLocaleString('es-UY', { maximumFractionDigits: 1 })} % de los escaneos` : 'Sin escaneos'),
  },
  { key: 'carts', label: 'Compras', note: 'Carritos terminados', one: 'compra completada', many: 'compras completadas' },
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
      <Loaded metric={report} skeleton={(
        <>
          <HeroSkeleton measures={MEASURES} period={filters.period} includeTeam={filters.includeTeam} group={group} onGroup={setGroup} />
          <div className="vk-grid three even">
            <Card title="Qué tipo de producto escanean" note={<TextBone like="Los 6 más escaneados, de 38 tipos" />}><BarBones names={6} /></Card>
            <Card {...SCORES}><StackBones names={SCORE_NAMES} /></Card>
            <Card {...VERDICTS}><StackBones names={VERDICT_NAMES} /></Card>
          </div>
        </>
      )}>
        {(data) => (
          <>
            <Hero report={data} measures={MEASURES} period={filters.period} includeTeam={filters.includeTeam} group={group} onGroup={setGroup} />
            <div className="vk-grid three even">
              <Types types={data.types} scans={data.now.scans} />
              <Card {...SCORES}><Stack items={scoreParts(data.scores)} /></Card>
              <Card {...VERDICTS}><Stack items={verdictParts(data.verdicts)} /></Card>
            </div>
          </>
        )}
      </Loaded>
      <Ranking filters={filters} />
      {!report.error && <Where data={report.data} updating={report.loading} />}
      <AiCosts period={filters.period} />
    </PanelPage>
  );
}

function Types({ types, scans }: { types: ProductsReport['types']; scans: number }) {
  return (
    <Card title="Qué tipo de producto escanean" note={types.count > types.top.length ? `Los ${types.top.length} más escaneados, de ${types.count} tipos` : 'Del más al menos escaneado'}>
      {types.count === 0 ? <Empty title="Sin escaneos en estas fechas" /> : <Bars total={scans} items={types.top.map((t) => ({ label: t.name, value: t.n }))} />}
    </Card>
  );
}

/** El mapa está desde el principio, así va cargando mientras llegan los escaneos. */
function Where({ data, updating }: { data: ProductsReport | null; updating: boolean }) {
  const zones = data?.map.zones ?? [];
  const located = zones.reduce((n, z) => n + z.n, 0);
  return (
    <Card className="vk-below" title="Dónde escanean">
      <div className={`vk-map-grid${data && updating ? ' vk-updating' : ''}`}>
        <ScanMap points={data?.map.points ?? NOWHERE} />
        <div>
          {!data ? <Skeleton><div className="vk-shine"><p className="vk-sub"><Bone width="190px" /></p><BarBones names={ZONES} /></div></Skeleton> : located === 0 ? <Empty title="Sin ubicaciones en estas fechas" /> : (
            <>
              <p className="vk-sub">{number(located)} de {count(data.now.scans, 'escaneo', 'escaneos')} con ubicación</p>
              <Bars total={located} items={zones.slice(0, ZONES).map((z) => ({ label: z.name, value: z.n }))} />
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
        first={{ label: 'Producto', like: ['Galletitas de avena y pasas 150 g', 'Marca del producto'], bone: <span className="vk-photo vk-block" />, cell: (p) => (
          <>
            <ProductPhoto src={p.image} />
            <span className="vk-grow"><b>{p.name}</b><span className="vk-sub">{p.brand || p.type}{!p.validated && <> <Chip tone="warn">Sin validar</Chip></>}</span></span>
          </>
        ) }}
        columns={[
          { sort: 'score', label: 'Puntaje', bone: <span className="score-badge vk-block" />, cell: (p) => <ScoreBadge {...p} /> },
          { sort: 'scans', label: 'Escaneos', cell: (p) => number(p.scans), zero: (p) => !p.scans },
          { sort: 'people', label: 'Usuarios', cell: (p) => number(p.people), zero: (p) => !p.people },
          { sort: 'toCart', label: 'Al carrito', cell: (p) => number(p.toCart), zero: (p) => !p.toCart },
        ]} />
      {open && <ProductDrawer product={open} filters={filters} onClose={() => setOpen(null)} />}
    </Card>
  );
}
