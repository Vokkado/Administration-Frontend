import { IoChevronBack } from 'react-icons/io5';
import { number, TextBone } from '../../../components/panel';
import type { Badge, BadgeMetric } from '../../../services/statistics.service';
import { Avocado } from './Avocado';
import { FAMILIES, LEVELS, METRICS, levelOf, shortName } from './badges';

const EXAMPLE: Record<BadgeMetric, number> = { scans: 24, uploads: 6, carts: 1, days: 4 };

export function BadgePreviewBones() {
  return (
    <div className="vk-phone">
      <p><IoChevronBack aria-hidden /><b>Logros</b><span /></p>
      {METRICS.map((metric) => (
        <div key={metric}>
          <i className="vk-round vk-block" style={{ width: 44 }} />
          <div className="vk-grow">
            <b><TextBone like={`${FAMILIES[metric].name} ${LEVELS[1].name}`} /></b>
            <span className="vk-dots">{LEVELS.map(({ tier }) => <i key={tier} className="vk-round vk-block" style={{ flex: '0 1 18px' }} />)}</span>
            <span className="vk-track line" />
            <small><TextBone like="24 de 50 para Crack" /></small>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Cómo se ve la pantalla Logros de la app con las insignias prendidas. */
export function BadgePreview({ badges }: { badges: Badge[] }) {
  return (
    <div className="vk-phone">
      <p><IoChevronBack aria-hidden /><b>Logros</b><span /></p>
      {METRICS.map((metric) => {
        const levels = badges.filter((b) => b.metric === metric && b.isActive).sort((a, b) => levelOf(a.tier) - levelOf(b.tier));
        const value = EXAMPLE[metric];
        const current = levels.filter((b) => value >= b.threshold).at(-1);
        const next = levels.find((b) => value < b.threshold);
        return levels.length > 0 && (
          <div key={metric}>
            <Avocado tier={current?.tier ?? null} size={44} photo={current?.iconUrl} />
            <div className="vk-grow">
              <b>{current?.name ?? 'Todavía sin insignia'}</b>
              <span className="vk-dots">{levels.map((b) => <Avocado key={b.id} tier={value >= b.threshold ? b.tier : null} size={18} />)}</span>
              <span className="vk-track line"><i style={{ width: `${next ? (value / next.threshold) * 100 : 100}%` }} /></span>
              <small>{next ? `${number(value)} de ${number(next.threshold)} para ${shortName(next)}` : '¡Completaste todas!'}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
}
