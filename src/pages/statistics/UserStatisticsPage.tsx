/** Estadísticas → Usuarios (rediseñada 2026-12-22): quiénes son, si siguen entrando y qué hizo cada persona. */
import { useState } from 'react';
import {
  agoText, BarBones, Bars, Bone, Card, count, Empty, FiltersMenu, fullDay, Hero, HeroSkeleton, initials, Loaded,
  localDay, type Measure, nameOf, number, optionText, PanelPage, PanelTop, PeriodPicker, Pyramid, PyramidBones,
  RankTable, SearchBox, Segmented, TeamSwitch, TextBone, useMetric, usePage, useSearch,
} from '../../components/panel';
import { StatisticsService, type RankedUser, type StatsFilters, type UserMeasure, type UserSort, type UsersReport } from '../../services/statistics.service';
import { Avocado } from './components/Avocado';
import { levelOf } from './components/badges';
import { useStatsFilters } from './components/useStatsFilters';
import { UserDrawer } from './components/UserDrawer';
import './Statistics.css';

const FILTERS = ['gender', 'ageBucket', 'provider'] as const;
const PAGE_SIZE = 8;
const MEASURES: Measure<UserMeasure>[] = [
  { key: 'total', label: 'Cuentas en total', one: 'cuenta', many: 'cuentas' },
  { key: 'signups', label: 'Cuentas nuevas', one: 'cuenta nueva', many: 'cuentas nuevas' },
  { key: 'active', label: 'Escanearon', one: 'persona escaneó', many: 'personas escanearon', fromScans: true },
  { key: 'uploaders', label: 'Cargaron algo', one: 'persona cargó productos', many: 'personas cargaron productos' },
  { key: 'points', label: 'Puntos ganados', one: 'punto', many: 'puntos' },
];
const SORTS: { value: UserSort; label: string }[] = [
  { value: 'points', label: 'Puntos' }, { value: 'scans', label: 'Escaneos' }, { value: 'approved', label: 'Aprobados' },
  { value: 'carts', label: 'Compras' }, { value: 'last', label: 'Entró' },
];

export function UserStatisticsPage() {
  const { filters, set, setPeriod, group, setGroup } = useStatsFilters();
  const report = useMetric(JSON.stringify([filters, group]), () => StatisticsService.getUsers(filters, group), 'No se pudieron cargar los usuarios. Probá de nuevo en unos segundos.');

  return (
    <PanelPage>
      <PanelTop title="Usuarios">
        <TeamSwitch value={filters.includeTeam} onChange={(includeTeam) => set({ includeTeam })} />
        <FiltersMenu fields={FILTERS} value={filters} onChange={set} />
        <PeriodPicker value={filters.period} onChange={setPeriod} />
      </PanelTop>
      <Loaded metric={report} skeleton={(
        <>
          <HeroSkeleton measures={MEASURES} period={filters.period} includeTeam={filters.includeTeam} group={group} onGroup={setGroup} />
          <div className="vk-grid three even">
            <Card title="Quiénes son" note={<TextBone like="Por edad, de 100 cuentas" />}><PyramidBones /><p className="vk-sub vk-after"><TextBone like="50 personas no dijeron su edad o género." /></p></Card>
            <Card title="Siguen entrando">
              <p className="vk-big"><Bone width="1.6ch" /> <span><Bone width="64px" /></span></p>
              <p className="vk-sub">entraron en los últimos 30 días</p>
              <BarBones names={ACCESS} />
            </Card>
            <Card title="Cómo se registran" note={<TextBone like="100 cuentas nuevas en estas fechas" />}>
              <BarBones names={3} />
              <p className="vk-drop"><TextBone like="50 de 100 no dijeron su edad o género: con ellos no podemos filtrar." /></p>
            </Card>
          </div>
        </>
      )}>
        {(data) => (
          <>
            <Hero report={data} measures={MEASURES} period={filters.period} includeTeam={filters.includeTeam} group={group} onGroup={setGroup} />
            <div className="vk-grid three even">
              <Card title="Quiénes son" note={`Por edad, de ${count(data.people.total, 'cuenta', 'cuentas')}`}><Pyramid data={data.people} /></Card>
              <Access access={data.access} />
              <Signups signups={data.signups} />
            </div>
          </>
        )}
      </Loaded>
      <Ranking filters={filters} />
    </PanelPage>
  );
}

const ACCESS = ['Últimos 7 días', 'De 8 a 30 días', 'De 1 a 3 meses', 'Más de 3 meses'];
function Access({ access: { week, month, quarter, older } }: { access: UsersReport['access'] }) {
  const total = week + month + quarter + older;
  return (
    <Card title="Siguen entrando">
      <p className="vk-big">{number(week + month)} <span>de {number(total)}</span></p>
      <p className="vk-sub">entraron en los últimos 30 días</p>
      <Bars total={total} items={[week, month, quarter, older].map((value, i) => ({ label: ACCESS[i], value, idle: i === 3 }))} />
    </Card>
  );
}

function Signups({ signups: { byProvider, incomplete } }: { signups: UsersReport['signups'] }) {
  const total = byProvider.reduce((n, p) => n + p.n, 0);
  return (
    <Card title="Cómo se registran" note={`${count(total, 'cuenta nueva', 'cuentas nuevas')} en estas fechas`}>
      {total === 0 ? <Empty title="Nadie se registró en estas fechas">Probá con un período más largo.</Empty> : (
        <>
          <Bars total={total} items={byProvider.map((p) => ({ label: optionText('provider', p.provider), value: p.n }))} />
          {incomplete > 0 && <p className="vk-drop"><b>{number(incomplete)} de {number(total)}</b> no dijeron su edad o género: con ellos no podemos filtrar.</p>}
        </>
      )}
    </Card>
  );
}

function Ranking({ filters }: { filters: StatsFilters }) {
  const { text, setText, term } = useSearch();
  const [sort, setSort] = useState<UserSort>('points');
  const scope = JSON.stringify([filters, term, sort]);
  const [page, setPage] = usePage(scope);
  const [open, setOpen] = useState<RankedUser | null>(null);
  const users = useMetric(`${scope}|${page}`, () => StatisticsService.getUserRanking(filters, { sort, search: term, offset: page * PAGE_SIZE, limit: PAGE_SIZE }),
    'No se pudo cargar el ranking. Probá de nuevo en unos segundos.');

  return (
    <Card className="vk-below" title="Ranking" note="Lo que hizo cada persona en estas fechas" side={<SearchBox placeholder="Nombre o email" value={text} onChange={setText} />}>
      <div className="vk-small-only"><Segmented label="Ordenar por" value={sort} options={SORTS} onChange={setSort} /></div>
      <RankTable metric={users} sort={sort} onSort={setSort} page={page} size={PAGE_SIZE} onPage={setPage} onOpen={setOpen}
        empty={<Empty title={term ? 'No hay nadie con ese nombre o email' : 'No hay cuentas con estos filtros'} />}
        first={{ label: 'Persona', like: ['Nombre', 'Desde 13 may 2026'], bone: <><span className="vk-place" /><span className="vk-avatar vk-block" /></>, cell: (u) => (
          <>
            <span className="vk-place">{u.place}</span>
            <span className={`vk-avatar${u.isTeam ? ' team' : ''}`} aria-hidden>{initials(nameOf(u))}</span>
            <span className="vk-grow"><b>{nameOf(u)}</b><span className="vk-sub">{u.isTeam ? 'Socio' : `Desde ${fullDay(localDay(u.createdAt))}`}</span></span>
          </>
        ) }}
        columns={[
          { label: 'Insignias', className: 'medals', bone: <span className="vk-medals"><i className="vk-round vk-block" style={{ width: 30 }} /></span>, zero: (u) => u.badges.length === 0, cell: (u) => (u.badges.length === 0 ? '–' : (
            <span className="vk-medals">
              {[...u.badges].sort((a, b) => levelOf(b.tier) - levelOf(a.tier)).map((b) => <span key={b.metric} role="img" aria-label={b.name} title={b.name}><Avocado tier={b.tier} size={30} /></span>)}
            </span>
          )) },
          { sort: 'points', label: 'Puntos', cell: (u) => number(u.points), zero: (u) => !u.points },
          { sort: 'scans', label: 'Escaneos', cell: (u) => number(u.scans), zero: (u) => !u.scans },
          { sort: 'approved', label: 'Productos aprobados', zero: (u) => !u.uploads, cell: (u) => (u.uploads ? <>{number(u.approved)} <span className="vk-sub">de {number(u.uploads)}</span></> : 0) },
          { sort: 'carts', label: 'Compras', cell: (u) => number(u.carts), zero: (u) => !u.carts },
          { sort: 'last', label: 'Entró', cell: (u) => (u.last ? agoText(u.last) : 'Nunca'), zero: (u) => !u.last },
        ]} />
      {open && <UserDrawer user={open} period={filters.period} onClose={() => setOpen(null)} />}
    </Card>
  );
}
