/**
 * Estadísticas → Insignias (rediseñada 2026-12-22): los 7 niveles de cada familia, cuánta gente llegó a cada uno y quién
 * está por subir. Al tocar una se edita. Quién la gana lo decide el servidor.
 */
import { useState, type ReactNode } from 'react';
import { IoBarcodeOutline, IoCalendarOutline, IoCameraOutline, IoCartOutline } from 'react-icons/io5';
import { Card, count, Empty, Loaded, nameOf, number, Paged, PanelPage, PanelTop, TeamSwitch, useMetric } from '../../components/panel';
import { StatisticsService, type Badge, type BadgeMetric, type BadgesReport } from '../../services/statistics.service';
import { Avocado } from './components/Avocado';
import { BadgeDrawer } from './components/BadgeDrawer';
import { BadgePreview } from './components/BadgePreview';
import { FAMILIES, LEVELS, METRICS, levelOf, shortName } from './components/badges';
import './Statistics.css';

const ICONS: Record<BadgeMetric, ReactNode> = { scans: <IoBarcodeOutline />, uploads: <IoCameraOutline />, carts: <IoCartOutline />, days: <IoCalendarOutline /> };

export function BadgesPage() {
  const [includeTeam, setIncludeTeam] = useState(false);
  /** Cambia al guardar una insignia: vuelve a pedir todo. */
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<Badge | null>(null);
  const report = useMetric(`${includeTeam}|${version}`, () => StatisticsService.getBadges(includeTeam), 'No se pudieron cargar las insignias. Probá de nuevo en unos segundos.');

  return (
    <PanelPage>
      <PanelTop title="Insignias"><TeamSwitch value={includeTeam} onChange={setIncludeTeam} /></PanelTop>
      <Loaded metric={report}>
        {(data) => (
          <>
            <Ladder data={data} />
            <div className="vk-badges">
              <div className="vk-grid">
                {METRICS.map((m) => <Family key={m} metric={m} badges={data.badges} onEdit={setEditing} />)}
              </div>
              <div className="vk-grid vk-badges-side">
                <Card title="Así se vería en la app" note="Con los datos de una persona de ejemplo"><BadgePreview badges={data.badges} /></Card>
                <Near key={`${includeTeam}`} data={data} />
              </div>
            </div>
            {editing && (
              <BadgeDrawer badge={editing} family={data.badges.filter((b) => b.metric === editing.metric)} values={data.values[editing.metric]}
                onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setVersion((n) => n + 1); }} />
            )}
          </>
        )}
      </Loaded>
    </PanelPage>
  );
}

function Ladder({ data: { withBadge, people, ladder } }: { data: BadgesReport }) {
  return (
    <section className="vk-card">
      <p className="vk-big">{number(withBadge)} <span>de {count(people, 'persona', 'personas')}</span></p>
      <p className="vk-sub">{withBadge === 1 ? 'tiene' : 'tienen'} al menos una insignia. Abajo, el nivel más alto al que llegó cada una.</p>
      <ol className="vk-ladder">
        {LEVELS.map(({ tier, name }) => (
          <li key={tier}>
            <Avocado tier={tier} size={64} />
            <b>{name}</b><strong>{number(ladder[tier])}</strong><span className="vk-sub">{ladder[tier] === 1 ? 'persona' : 'personas'}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Family({ metric, badges, onEdit }: { metric: BadgeMetric; badges: Badge[]; onEdit: (b: Badge) => void }) {
  const { name, what, one, many } = FAMILIES[metric];
  const levels = badges.filter((b) => b.metric === metric).sort((a, b) => levelOf(a.tier) - levelOf(b.tier));
  return (
    <section className="vk-card">
      <div className="vk-family">
        <span className="vk-icon" aria-hidden>{ICONS[metric]}</span>
        <div><h2>{name}</h2><p className="vk-sub">{what}</p></div>
      </div>
      <ol className="vk-path">
        {levels.map((b) => (
          <li key={b.id}>
            <button type="button" className={b.isActive ? undefined : 'off'} title={`Editar ${b.name}`} onClick={() => onEdit(b)}>
              <Avocado tier={b.isActive ? b.tier : null} size={46} photo={b.iconUrl} />
              <b>{shortName(b)}</b>
              <span>{count(b.threshold, one, many)}</span>
              <span className="vk-sub">{b.isActive ? count(b.people, 'persona', 'personas') : 'Apagada'}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Near({ data }: { data: BadgesReport }) {
  return (
    <Card title="A punto de subir" note="Ya hicieron la mitad o más del nivel que sigue">
      {data.near.length === 0 ? <Empty title="Nadie está cerca todavía" /> : (
        <Paged items={data.near} size={6}>
          {(page) => (
            <ul className="vk-rows">
              {page.map((p) => {
                const badge = data.badges.find((b) => b.id === p.badgeId)!;
                const { one, many } = FAMILIES[badge.metric];
                return (
                  <li key={p.id}>
                    <Avocado tier={badge.tier} size={40} photo={badge.iconUrl} />
                    <span className="vk-grow"><b>{nameOf(p)}</b><span className="vk-sub">{p.isTeam && 'Socio · '}{p.missing === 1 ? 'Le falta' : 'Le faltan'} {count(p.missing, one, many)} para {badge.name}</span></span>
                    <b>{number(p.value)} de {number(badge.threshold)}</b>
                  </li>
                );
              })}
            </ul>
          )}
        </Paged>
      )}
    </Card>
  );
}
