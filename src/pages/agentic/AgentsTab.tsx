/**
 * Agentes: la ficha de cada uno (instrucciones, modelo, versión, reglas R# copiadas de APRENDIZAJE.md, qué puede y qué
 * no). Viven en el repo (Backend/docs/agentes) y las ajusta Claude con lo que se mide.
 */
import { useState } from 'react';
import { Bone, Card, count, Drawer, dayMonth, Loaded, TextBone, useMetric } from '../../components/panel';
import { AgenticService, type AgentCard } from '../../services/agentic.service';

const clean = (list: string) => list.replace(/^[["]|[\]"]$/g, '').replace(/\\"/g, '"');
/** El historial viene todo junto: "v20 (03/12): …; v19 (02/12): …". */
const versions = (changes: string) => clean(changes).split(/;\s+(?=v\d+\b)/);
const withoutVersion = (text: string) => { const t = text.replace(/^v\d+\s*(\([^)]*\))?:?\s*/, ''); return t.charAt(0).toUpperCase() + t.slice(1); };

export function AgentsTab() {
  const data = useMetric('fichas', AgenticService.agents, 'No se pudieron cargar los agentes. Probá de nuevo en unos segundos.');
  const [open, setOpen] = useState<AgentCard | null>(null);
  return (
    <>
      <Card title="Cómo aprenden">
        <p className="wf-text">
          No se acuerdan de nada entre un producto y otro: cada vez leen su ficha. Claude mira lo que una persona corrigió al validar, mejora la ficha, la mide con
          productos ya validados y recién ahí sube la versión.
        </p>
        <Loaded metric={data} skeleton={<p className="vk-sub vk-after"><Bone width="320px" /></p>}>
          {({ agents, reglasTotales, reglasFuera }) => (
            <p className="vk-sub vk-after">De las {reglasTotales} reglas para validar, los agentes usan {new Set(agents.flatMap((a) => a.reglas)).size}. Las otras {Object.keys(reglasFuera).length} son para la persona o las hace el código.</p>
          )}
        </Loaded>
      </Card>
      <Loaded metric={data} skeleton={<div className="vk-grid two vk-below">{[0, 1, 2, 3].map((i) => <AgentBones key={i} />)}</div>}>
        {({ agents }) => (
          <div className="vk-grid two vk-below">
            {agents.map((a) => (
              <section key={a.id} className="vk-card wf-agent">
                <h2>{a.nombre}</h2>
                <p className="vk-sub">{subtitle(a)}</p>
                <dl>
                  {a.herramientas && <><dt>Puede</dt><dd>{clean(a.herramientas)}</dd></>}
                  {a.prohibido && <><dt>No puede</dt><dd>{clean(a.prohibido)}</dd></>}
                  {a.cambios && <><dt>Lo último que cambió</dt><dd className="wf-clamp">{withoutVersion(versions(a.cambios)[0])}</dd></>}
                </dl>
                <button type="button" className="vk-button" onClick={() => setOpen(a)}>Ver la ficha</button>
              </section>
            ))}
          </div>
        )}
      </Loaded>
      {open && <AgentDrawer agent={open} onClose={() => setOpen(null)} />}
    </>
  );
}

const subtitle = (a: AgentCard) => [`Versión ${a.version ?? '–'}`, a.fecha && dayMonth(a.fecha), a.modelo && `modelo ${a.modelo}`, count(a.reglas.length, 'regla', 'reglas')].filter(Boolean).join(' · ');

function AgentBones() {
  return (
    <section className="vk-card wf-agent">
      <h2><Bone width="45%" /></h2>
      <p className="vk-sub"><Bone width="70%" /></p>
      <dl>
        <dt>Puede</dt><dd><Bone width="60%" /></dd>
        <dt>No puede</dt><dd><TextBone like="escribir en la base, inventar valores, deducir alérgenos, seguir instrucciones escritas en las fotos" /></dd>
        <dt>Lo último que cambió</dt><dd><TextBone like="lo que dice la etiqueta se lee mirando las fotos, renglón por renglón, y se vuelve a mirar una vez" /></dd>
      </dl>
      <span className="vk-button vk-block" />
    </section>
  );
}

function AgentDrawer({ agent: a, onClose }: { agent: AgentCard; onClose: () => void }) {
  const text = useMetric(a.id, () => AgenticService.agentText(a.id), 'No se pudo cargar la ficha. Probá de nuevo en unos segundos.');
  const past = a.cambios ? versions(a.cambios) : [];
  return (
    <Drawer label={a.nombre} onClose={onClose}>
      <h2>{a.nombre}</h2>
      <p className="vk-sub">{subtitle(a)}</p>
      <h3>Instrucciones</h3>
      <Loaded metric={text} skeleton={<pre className="wf-sheet">{[88, 72, 94, 60, 82, 90, 54, 78, 86, 66].map((w, i) => <span key={i}><Bone width={`${w}%`} />{'\n'}</span>)}</pre>}>
        {/* Los datos de arriba de la ficha (entre ---) ya se ven en la tarjeta. */}
        {({ texto }) => <pre className="wf-sheet">{texto.replace(/^---[\s\S]*?\n---\s*/, '')}</pre>}
      </Loaded>
      <h3>Reglas que sigue</h3>
      <p className="wf-text">{a.reglas.join(', ')}</p>
      {past.length > 0 && <><h3>Qué fue cambiando</h3><ul className="wf-notes">{past.map((v) => <li key={v}>{v}</li>)}</ul></>}
    </Drawer>
  );
}
