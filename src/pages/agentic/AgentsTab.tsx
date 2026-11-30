/**
 * Agentes: las fichas de cada agente (instrucciones, modelo, versión, reglas R# copiadas de APRENDIZAJE.md,
 * herramientas y prohibiciones). Viven en el repo (Backend/docs/agentes) y las ajusta Claude con lo que se mide.
 */
import { useEffect, useState } from 'react';
import { AgenticService, type AgentCard } from '../../services/agentic.service';

export function AgentsTab() {
  const [data, setData] = useState<{ agents: AgentCard[]; reglasTotales: number; reglasFuera: Record<string, string> } | null>(null);
  const [open, setOpen] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { AgenticService.agents().then(setData).catch(() => setErr('No se pudieron cargar las fichas.')); }, []);
  const toggle = async (id: string) => {
    if (open[id]) { setOpen(({ [id]: _, ...rest }) => rest); return; }
    const t = await AgenticService.agentText(id);
    setOpen((o) => ({ ...o, [id]: t.texto }));
  };
  if (err) return <div className="av-panel av-bad">{err}</div>;
  if (!data) return <div className="av-panel av-empty">Cargando…</div>;
  const assigned = new Set(data.agents.flatMap((a) => a.reglas));
  return (
    <>
      <section className="av-panel">
        <h2>Cómo aprenden</h2>
        <p className="av-small" style={{ margin: 0, lineHeight: 1.6 }}>
          Los agentes no se acuerdan de nada entre productos: cada vez leen su ficha. "Aprender" es mejorar la ficha. Claude mira lo que la persona
          corrigió al validar, propone el cambio (una regla, un ejemplo), lo mide en el banco de prueba y recién ahí sube la versión. Las reglas son
          las de <b>APRENDIZAJE.md</b>: {assigned.size} de {data.reglasTotales} las usa algún agente y {Object.keys(data.reglasFuera).length} son de la persona o del código.
        </p>
      </section>
      <div className="av-grid2">
        {data.agents.map((a) => (
          <section key={a.id} className="av-panel">
            <div className="av-toolbar" style={{ marginBottom: 6 }}>
              <h2 style={{ margin: 0 }}>{a.nombre}</h2>
              <span className={`av-model av-model-${a.modelo ?? 'code'}`}>{a.modelo}</span>
            </div>
            <p className="av-small av-muted" style={{ margin: '0 0 8px' }}>Versión {a.version} · {a.fecha} · {a.reglas.length} reglas (APRENDIZAJE.md {a.huellaReglas})</p>
            {a.cambios && <p className="av-small" style={{ margin: '0 0 8px' }}><b>Último cambio:</b> {a.cambios}</p>}
            {a.herramientas && <p className="av-small" style={{ margin: '0 0 4px' }}><b>Puede:</b> {a.herramientas.replace(/^\[|\]$/g, '')}</p>}
            {a.prohibido && <p className="av-small" style={{ margin: '0 0 8px' }}><b>No puede:</b> {a.prohibido.replace(/^\[|\]$/g, '')}</p>}
            <div className="av-tags" style={{ marginBottom: 10 }}>{a.reglas.map((r) => <span key={r} className="av-tag">{r}</span>)}</div>
            <button type="button" className="btn btn-outline" onClick={() => toggle(a.id)}>{open[a.id] ? 'Ocultar ficha' : 'Ver ficha completa'}</button>
            {open[a.id] && <pre className="av-pre" style={{ marginTop: 10 }}>{open[a.id]}</pre>}
          </section>
        ))}
      </div>
    </>
  );
}
