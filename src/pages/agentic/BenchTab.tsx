/**
 * Medición: resultados del banco de prueba (productos ya validados por una persona, con los datos escondidos). Se
 * elige la tanda; los productos donde no se encontró la etiqueta cuentan en la COBERTURA y no en el acierto.
 */
import { useState, type ReactNode } from 'react';
import { IoCheckmark, IoClose } from 'react-icons/io5';
import { Bone, Card, dayMonth, Empty, Loaded, localDay, Paged, PagerBones, percent, useMetric } from '../../components/panel';
import { AgenticService, type BenchRun, type Confidence } from '../../services/agentic.service';
import { Level } from './Level';

interface Check { ok?: boolean }
interface Result {
  runId?: string; productId?: string; producto?: string; error?: string; listo?: boolean;
  ingredientes?: { validados: number; propuestos?: number; enPosicion: number; enConjunto: number; enOrdenEquiv?: number };
  tabla?: { correctas: number; validadas: number };
  alergenos?: Check; porcion?: Check; octogonos?: Check; nombre?: Check & { validado?: string; propuesto?: string };
  revisor?: { confianza?: Confidence };
}
type Read = Result & { ingredientes: NonNullable<Result['ingredientes']> };

const measured = (r: Result): r is Read => !r.error && typeof r.ingredientes?.validados === 'number';
const found = (r: Result): r is Read => measured(r) && (r.ingredientes.propuestos ?? 0) > 0;
// Orden por alineación y variantes equivalentes: un ingrediente de más o de menos no corre el resto.
const inOrder = (r: Read) => r.ingredientes.enOrdenEquiv ?? r.ingredientes.enPosicion;
const perfect = (r: Read) => inOrder(r) === r.ingredientes.validados && r.ingredientes.propuestos === r.ingredientes.validados
  && r.tabla?.correctas === r.tabla?.validadas && !!r.alergenos?.ok && !!r.porcion?.ok && !!r.octogonos?.ok;

const COLUMNS = ['Ingredientes', 'Tabla', 'Alérgenos', 'Porción', 'Octógonos', 'Nombre'];
const READY = 'Cuando dice "Listo"';
const NAMES = ['Encontró la etiqueta', 'Productos perfectos', 'Ingredientes en orden', 'Ingredientes correctos', 'Filas de la tabla', 'Alérgenos', 'Porción', 'Octógonos', 'Nombre'];

export function BenchTab() {
  const runs = useMetric('tandas', AgenticService.bench, 'No se pudieron cargar las mediciones. Probá de nuevo en unos segundos.');
  const [chosen, setChosen] = useState('');
  const run = runs.data?.find((r) => r.id === chosen) ?? runs.data?.[0];
  if (runs.data && !run) return <Card title="Qué tan bien leen"><Empty title="Todavía no hay mediciones" /></Card>;
  const results: Result[] = Array.isArray(run?.results) ? run.results : [];
  return (
    <>
      <Card title="Qué tan bien leen" note="Se prueban con productos que ya validó una persona, sin mostrarles las respuestas">
        <Loaded metric={runs} skeleton={<><span className="vk-select vk-block wf-pick" /><Scores items={[...NAMES.slice(0, 2), READY, ...NAMES.slice(2)].map((name) => ({ name, value: <Bone width="62px" />, note: <Bone width="80%" /> }))} /></>}>
          {(all) => (
            <>
              <select className="vk-select wf-pick" aria-label="Medición" value={run?.id} onChange={(e) => setChosen(e.target.value)}>
                {all.map((r) => <option key={r.id} value={r.id}>{r.name} · {dayMonth(localDay(r.createdAt))}</option>)}
              </select>
              <Scores items={scores(results)} />
              {run && <p className="vk-sub vk-after">{about(run)}</p>}
            </>
          )}
        </Loaded>
      </Card>
      <Card className="vk-below" title={`Producto por producto${results.length ? ` · ${results.length}` : ''}`} note="Cuántos datos dejó igual que la persona">
        <Loaded metric={runs} skeleton={<><Table>{Array.from({ length: 10 }, (_, i) => <tr key={i}><td><Bone width={`${50 + ((i * 17) % 40)}%`} /></td>{COLUMNS.map((c) => <td key={c} className="extra"><Bone width="30px" /></td>)}<td><span className="vk-chip vk-block wf-chip-bone" /></td></tr>)}</Table><PagerBones /></>}>
          {() => (results.length === 0 ? <Empty title="Esta medición no guardó productos" /> : (
            <Paged key={run?.id} items={results} size={10}>
              {(page) => <Table>{page.map((r, i) => <Row key={r.runId ?? i} result={r} />)}</Table>}
            </Paged>
          ))}
        </Loaded>
      </Card>
    </>
  );
}

const about = (b: BenchRun) => [b.notes, Object.entries(b.fichas ?? {}).map(([agent, version]) => `${agent} v${version}`).join(', ')].filter(Boolean).join(' · ');

function scores(all: Result[]) {
  const read = all.filter(found);
  const sum = (f: (r: Read) => number | undefined) => read.reduce((n, r) => n + (f(r) ?? 0), 0);
  const total = sum((r) => r.ingredientes.validados);
  const rows = sum((r) => r.tabla?.validadas);
  const right = (n: number, of: number, what: string) => ({ value: percent(n, of), note: `${n} de ${of} ${what}` });
  const ok = (check: (r: Read) => Check | undefined) => { const list = read.filter(check); return right(list.filter((r) => check(r)?.ok).length, list.length, 'productos'); };
  const ready = read.filter((r) => r.listo);
  return [
    { name: NAMES[0], ...right(read.length, all.length, 'productos') },
    { name: NAMES[1], ...right(read.filter(perfect).length, read.length, 'con todo igual') },
    ...(ready.length ? [{ name: READY, ...right(ready.filter(perfect).length, ready.length, '(meta: 95 %)') }] : []),
    { name: NAMES[2], ...right(sum(inOrder), total, 'ingredientes') },
    { name: NAMES[3], ...right(sum((r) => r.ingredientes.enConjunto), total, 'en cualquier lugar') },
    { name: NAMES[4], ...right(sum((r) => r.tabla?.correctas), rows, 'filas') },
    { name: NAMES[5], ...ok((r) => r.alergenos) },
    { name: NAMES[6], ...ok((r) => r.porcion) },
    { name: NAMES[7], ...ok((r) => r.octogonos) },
    ...(read.some((r) => r.nombre) ? [{ name: NAMES[8], ...ok((r) => r.nombre) }] : []),
  ];
}

function Scores({ items }: { items: { name: string; value: ReactNode; note: ReactNode }[] }) {
  return <dl className="wf-scores">{items.map((s) => <div key={s.name}><dt>{s.name}</dt><dd><b>{s.value}</b><span className="vk-sub">{s.note}</span></dd></div>)}</dl>;
}

function Table({ children }: { children: ReactNode }) {
  return (
    <table className="vk-table wf-bench">
      <thead><tr><th scope="col">Producto</th>{COLUMNS.map((c) => <th key={c} scope="col" className="extra">{c}</th>)}<th scope="col">Revisor</th></tr></thead>
      <tbody>{children}</tbody>
    </table>
  );
}

function Mark({ check }: { check?: Check }) {
  if (!check) return '–';
  return check.ok ? <IoCheckmark role="img" aria-label="Bien" /> : <IoClose role="img" aria-label="Mal" className="wf-bad" />;
}

function Row({ result: r }: { result: Result }) {
  const name = r.producto ?? r.productId ?? 'Sin nombre';
  if (!found(r)) {
    return <tr><td>{name}<span className="vk-sub">{measured(r) ? 'No encontró la etiqueta' : `No se pudo medir${r.error ? `: ${r.error.slice(0, 90)}` : ''}`}</span></td>{COLUMNS.map((c) => <td key={c} className="extra zero">–</td>)}<td>–</td></tr>;
  }
  const { ingredientes: i, tabla: t } = r;
  return (
    <tr>
      <td>{name}</td>
      <td className="extra">{inOrder(r)} de {i.validados}</td>
      <td className="extra">{t ? `${t.correctas} de ${t.validadas}` : '–'}</td>
      <td className="extra"><Mark check={r.alergenos} /></td>
      <td className="extra"><Mark check={r.porcion} /></td>
      <td className="extra"><Mark check={r.octogonos} /></td>
      <td className="extra" title={r.nombre && !r.nombre.ok ? `Validado: ${r.nombre.validado}. Propuesto: ${r.nombre.propuesto}` : undefined}><Mark check={r.nombre} /></td>
      <td>{r.revisor?.confianza ? <Level value={r.revisor.confianza} /> : '–'}</td>
    </tr>
  );
}
