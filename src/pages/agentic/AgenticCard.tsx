/**
 * Mosaico del inicio para entrar a Agentic Validator (2026-11-30; compacto desde 2026-12-17): del mismo tamaño que
 * los demás mosaicos del inicio, pero distinto, con la palta de puntitos animada y el estado en vivo de la cola.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Palta } from './Palta';
import { AgenticService, type AgenticSummary } from '../../services/agentic.service';
import './AgenticValidator.css';

/** Fondo del mosaico: la palta lo usa para "recortar" la pulpa y el carozo. */
const CARD_BACKGROUND = 'var(--color-surface)';

export function AgenticCard() {
  const [s, setS] = useState<AgenticSummary | null>(null);
  useEffect(() => {
    let alive = true;
    AgenticService.summary().then((d) => alive && setS(d)).catch(() => undefined);
    return () => { alive = false; };
  }, []);
  const working = s?.counts.running ?? 0;
  return (
    <Link to="/agentic" className="av-card" aria-label="Entrar a Agentic Validator">
      <Palta width={42} background={CARD_BACKGROUND} />
      <span className="av-card-body">
        <span className="av-card-head">
          <span className="av-card-title"><span className="av-green">AGENTIC</span> VALIDATOR</span>
          <span className="av-card-badge">Beta</span>
        </span>
        <span className="av-card-status">
          <span className={`av-dot${working ? ' av-dot-live' : ''}`} aria-hidden="true" />
          {s ? `${working} trabajando, ${s.counts.queued} en cola` : 'Agentes de prevalidación'}
        </span>
      </span>
    </Link>
  );
}
