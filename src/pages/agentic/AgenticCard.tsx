/**
 * Tarjeta del inicio para entrar a Agentic Validator (2026-11-30): distinta a las demás, con la palta de puntitos
 * animada y el estado en vivo de la cola.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Palta } from './Palta';
import { AgenticService, type AgenticSummary } from '../../services/agentic.service';
import './AgenticValidator.css';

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
      <span className="av-card-badge">BETA</span>
      <Palta width={64} className="av-card-palta" />
      <span className="av-card-title"><span className="av-green">AGENTIC</span><br />VALIDATOR</span>
      <span className="av-card-sub">Los agentes completan, vos validás</span>
      <span className="av-card-status">
        <span className={`av-dot${working ? ' av-dot-live' : ''}`} aria-hidden="true" />
        {s ? `${working} trabajando · ${s.counts.queued} en cola · ${s.readyToValidate} listos` : 'Agentes de prevalidación'}
      </span>
      <span className="av-card-go">Entrar →</span>
    </Link>
  );
}
