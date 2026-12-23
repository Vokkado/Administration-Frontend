/**
 * Mosaico del inicio del Workflow de validación (antes "Agentic Validator"): como los demás, el doble de ancho, con la
 * palta animada en el lugar del ícono, el estado de la cola y cuántos productos dejó listos.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bone, number } from '../../components/panel';
import type { PanelCardConfig } from '../../config/panelSections';
import { Palta } from './Palta';
import { AgenticService, type AgenticSummary } from '../../services/agentic.service';
import './AgenticCard.css';

export function AgenticCard({ card }: { card: PanelCardConfig }) {
  const [summary, setSummary] = useState<AgenticSummary | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    AgenticService.summary().then((d) => alive && setSummary(d)).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, []);
  const running = summary?.counts.running ?? 0;
  const queued = summary?.counts.queued ?? 0;
  const status = running || queued ? `${number(running)} trabajando, ${number(queued)} en cola` : 'Nada en marcha';

  return (
    <Link to={card.path} className="dashboard-tile workflow-tile" title={card.description}>
      <span className="workflow-tile-palta"><Palta width={36} background="var(--color-surface)" /></span>
      <span className="workflow-tile-text">
        <span className="dashboard-tile-title">{card.title}</span>
        <span className="workflow-tile-status">
          {summary && <i className={running ? 'on' : undefined} aria-hidden="true" />}
          {summary ? status : failed ? 'No se pudo ver el estado' : <Bone width="14ch" />}
        </span>
      </span>
      {!failed && (
        <span className="workflow-tile-ready">
          <b>{summary ? number(summary.readyToValidate) : <Bone width="2ch" />}</b> para validar
        </span>
      )}
    </Link>
  );
}
