import { Link } from 'react-router-dom';
import {
  agoText, Bone, ChartBones, count, Drawer, FigureBones, Figures, fullDay, initials, Loaded, localDay, MonthChart,
  nameOf, number, optionText, ProductPhoto, rangeText, RowBones, useMetric,
} from '../../../components/panel';
import type { Period } from '../../../services/appMetrics.service';
import { StatisticsService, type RankedUser, type UserDetail } from '../../../services/statistics.service';
import { Avocado } from './Avocado';
import { FAMILIES, LEVELS, levelOf } from './badges';

const FIGURES = ['Puntos', 'Escaneos', 'Productos cargados', 'Aprobados', 'Compras', 'Reportes aprobados'];

export function UserDrawer({ user, period, onClose }: { user: RankedUser; period: Period; onClose: () => void }) {
  const detail = useMetric(`${user.id}|${period.from}|${period.to}`, () => StatisticsService.getUser(user.id, period), 'No se pudo cargar esta persona. Probá de nuevo en unos segundos.');
  const last = user.last && agoText(user.last);
  return (
    <Drawer label={nameOf(user)} onClose={onClose}>
      <div className="vk-drawer-head">
        <span className={`vk-avatar big${user.isTeam ? ' team' : ''}`} aria-hidden>{initials(nameOf(user))}</span>
        <div>
          <h2>{nameOf(user)}</h2>
          <p className="vk-sub">Se registró el {fullDay(localDay(user.createdAt))} · {!last ? 'nunca volvió a entrar' : last === 'Hoy' || last === 'Ayer' ? `entró ${last.toLowerCase()}` : `entró el ${last}`}</p>
        </div>
      </div>
      <Loaded metric={detail} skeleton={(
        <div className="vk-shine">
          <div className="vk-facts"><span><Bone width="110px" /></span><span><Bone width="60px" /></span></div>
          <p className="vk-sub">{rangeText(period)}</p>
          <FigureBones names={FIGURES} />
          <h3>Escaneos por mes</h3>
          <ChartBones small />
          <h3>Insignias</h3>
          <RowBones rows={4} shape="avatar" />
        </div>
      )}>
        {(data) => <Detail data={data} period={period} />}
      </Loaded>
    </Drawer>
  );
}

function Detail({ data: { user, stats, months, badges, last }, period }: { data: UserDetail; period: Period }) {
  return (
    <>
      <div className="vk-facts">
        {user.isTeam && <span className="warn">Socio</span>}
        <span>{optionText('provider', user.provider)}</span>
        {user.gender && <span>{optionText('gender', user.gender)}</span>}
        {user.age && <span>{optionText('ageBucket', user.age)} años</span>}
        {!user.profiled && <span>Perfil sin completar</span>}
      </div>
      <p className="vk-sub">{rangeText(period)}</p>
      <Figures items={[stats.points, stats.scans, stats.uploads, stats.approved, stats.carts, stats.reports].map((n, i) => [n, FIGURES[i]])} />
      <h3>Escaneos por mes</h3>
      <MonthChart months={months} />
      <h3>Insignias</h3>
      <ul className="vk-rows">{badges.map((b) => <Progress key={b.metric} badge={b} />)}</ul>
      {last.length > 0 && (
        <>
          <h3>Lo último que escaneó</h3>
          <ul className="vk-rows">
            {last.map((p) => (
              <li key={p.id}><ProductPhoto src={p.image} /><span className="vk-grow"><b>{p.name}</b><span className="vk-sub">{p.brand && `${p.brand} · `}{agoText(p.at)}</span></span></li>
            ))}
          </ul>
        </>
      )}
      <div className="vk-actions"><Link className="vk-button main" to={`/statistics/activity?ver=persona&id=${user.id}`}>Ver todo lo que hizo</Link></div>
    </>
  );
}

function Progress({ badge: { metric, currentValue, nextThreshold, highestEarnedTier, tiers } }: { badge: UserDetail['badges'][number] }) {
  const family = FAMILIES[metric];
  const earned = tiers.find((t) => t.tier === highestEarnedTier);
  const next = tiers.find((t) => t.threshold === nextThreshold && !t.earned);
  return (
    <li>
      <Avocado tier={highestEarnedTier} size={44} photo={earned?.iconUrl} />
      <span className="vk-grow">
        <b>{earned?.name ?? family.name}</b>
        <span className="vk-sub">
          {next ? `${number(currentValue)} de ${count(next.threshold, family.one, family.many)} para ${LEVELS[levelOf(next.tier)].name}` : 'Llegó al último nivel'}
        </span>
        <span className="vk-track line"><i style={{ width: `${next ? Math.min(100, (currentValue / next.threshold) * 100) : 100}%` }} /></span>
      </span>
    </li>
  );
}
