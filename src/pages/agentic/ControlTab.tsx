/** Control: quién trabaja, cuánto se gastó, qué hicieron, qué sigue en la cola y el catálogo. */
import { Bone, Card, Empty, LineBones, Loaded, localDay, longDay, number, Paged, PagerBones, RowBones, today, hourText, useMetric, type Metric } from '../../components/panel';
import { AgenticService, type AgenticSummary } from '../../services/agentic.service';
import { CatalogChanges, RepeatedIngredients } from './CatalogPanel';
import { EnginePanel } from './EnginePanel';
import { plain, stepName } from './parts';

type Activity = AgenticSummary['activity'];

export function ControlTab({ summary, onChange }: { summary: Metric<AgenticSummary>; onChange: () => void }) {
  const repeated = useMetric('repetidos', AgenticService.duplicates, 'No se pudieron buscar los repetidos. Probá de nuevo en unos segundos.', 30_000);
  const changes = useMetric('cambios', AgenticService.catalogChanges, 'No se pudieron cargar los cambios. Probá de nuevo en unos segundos.', 30_000);
  const reload = () => { Promise.all([repeated.reload(), changes.reload()]).catch(() => undefined); };
  return (
    <>
      <EnginePanel summary={summary} onChange={onChange} />
      <div className="vk-grid two top vk-below">
        <Card title="Actividad reciente" note="Los últimos pasos que hicieron los agentes">
          <Loaded metric={summary} skeleton={<TimelineBones />}>
            {({ activity, steps }) => (activity.length === 0 ? <Empty title="Todavía no trabajó ningún agente" /> : (
              <Paged items={activity} size={6}>
                {(page) => byDay(page).map(([day, list]) => (
                  <div key={day}>
                    <h3 className="wf-day">{day === today() ? 'Hoy' : longDay(day)}</h3>
                    <ul className="vk-timeline">
                      {list.map((a) => (
                        <li key={`${a.runId}${a.step}`} className={a.status === 'error' ? 'bad' : undefined}>
                          <span className="vk-sub">{hourText(a.at)}</span><i />
                          <span><b>{a.productName}</b><span className="vk-sub">{steps.find((s) => s.step === a.step)?.nombre ?? stepName(a.step)}: {plain(a.summary ?? a.status)}</span></span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </Paged>
            ))}
          </Loaded>
        </Card>
        <div className="wf-stack">
          <Card title="Próximos en la cola" note="El orden en que los van a tomar">
            <Loaded metric={summary} skeleton={<RowBones rows={3} />}>
              {({ next, counts }) => (next.length === 0 ? <Empty title="La cola está vacía">Elegí productos en la pestaña Productos.</Empty> : (
                <>
                  <ol className="vk-rows wf-queue">{next.map((n) => <li key={n.id}><b className="vk-grow">{n.productName}</b></li>)}</ol>
                  {counts.queued > next.length && <p className="vk-sub vk-after">Y {number(counts.queued - next.length)} más.</p>}
                </>
              ))}
            </Loaded>
          </Card>
          <RepeatedIngredients plans={repeated} onDone={reload} />
        </div>
      </div>
      <CatalogChanges changes={changes} onDone={reload} />
    </>
  );
}

function byDay(list: Activity): [string, Activity][] {
  const days = new Map<string, Activity>();
  for (const a of list) {
    const day = localDay(a.at);
    days.set(day, [...(days.get(day) ?? []), a]);
  }
  return [...days];
}

function TimelineBones() {
  return (
    <>
      <h3 className="wf-day"><Bone width="110px" /></h3>
      <ul className="vk-timeline">{[0, 1, 2, 3, 4, 5].map((i) => <li key={i}><span className="vk-sub"><Bone width="34px" /></span><i className="vk-block" /><LineBones i={i} /></li>)}</ul>
      <PagerBones />
    </>
  );
}
