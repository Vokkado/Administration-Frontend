/**
 * Medición: resultados del banco de prueba (productos ya validados por una persona, con los datos escondidos). Se
 * elige la tanda; los productos donde no se encontró la etiqueta cuentan en la COBERTURA y no en el acierto.
 * (2026-11-30: una tanda con productos sin medir rompía la pantalla.)
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { LuCheck, LuX } from 'react-icons/lu';
import { AgenticService, type BenchRun } from '../../services/agentic.service';

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '—');
const measured = (r: any) => !r.error && r.ingredientes && typeof r.ingredientes.validados === 'number';
const foundLabel = (r: any) => measured(r) && (r.ingredientes.propuestos ?? 0) > 0;
const yes = (v: any) => (v === undefined || v === null ? '—' : v
  ? <LuCheck size={15} color="var(--color-primary-dark)" aria-label="bien" /> : <LuX size={15} color="var(--vk-red)" aria-label="mal" />);

export function BenchTab() {
  const [runs, setRuns] = useState<BenchRun[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const load = useCallback(() => {
    AgenticService.bench().then((r) => { setRuns(r); setSel((s) => s ?? r[0]?.id ?? null); }).catch(() => setRuns([]));
  }, []);
  useEffect(() => { load(); }, [load]);
  const b = useMemo(() => runs?.find((r) => r.id === sel) ?? runs?.[0] ?? null, [runs, sel]);

  if (!runs) return <div className="av-panel av-empty">Cargando…</div>;
  if (!b) return <div className="av-panel av-empty">Todavía no hay corridas del banco de prueba.</div>;

  const all: any[] = Array.isArray(b.results) ? b.results : [];
  const res = all.filter(foundLabel);
  const sum = (f: (r: any) => number) => res.reduce((s, r) => s + (f(r) || 0), 0);
  const ingOk = sum((r) => r.ingredientes.enPosicion), ingSet = sum((r) => r.ingredientes.enConjunto), ingTot = sum((r) => r.ingredientes.validados);
  const tabOk = sum((r) => r.tabla?.correctas), tabTot = sum((r) => r.tabla?.validadas);
  const count = (f: (r: any) => boolean) => `${res.filter(f).length}/${res.length}`;
  const withName = res.filter((r) => r.nombre);
  // Medición justa (30/11): orden por alineación y variantes equivalentes (mismo veredicto).
  const ordOk = sum((r) => r.ingredientes.enOrdenEquiv ?? r.ingredientes.enPosicion);
  const perfect = (r: any) => (r.ingredientes.enOrdenEquiv ?? r.ingredientes.enPosicion) === r.ingredientes.validados && r.ingredientes.propuestos === r.ingredientes.validados
    && r.tabla?.correctas === r.tabla?.validadas && r.alergenos?.ok && r.porcion?.ok && r.octogonos?.ok;
  const listos = res.filter((r) => r.listo === true);
  const cards = [
    { label: 'Encontró la etiqueta', value: pct(res.length, all.length), hint: `${res.length} de ${all.length} productos` },
    { label: 'Ingredientes en orden', value: pct(ordOk, ingTot), hint: `${ordOk} de ${ingTot} (un ingrediente de más o de menos no corre el resto)` },
    { label: 'Ingredientes en su lugar exacto', value: pct(ingOk, ingTot), hint: `${ingOk} de ${ingTot}` },
    { label: 'Ingredientes correctos', value: pct(ingSet, ingTot), hint: `${ingSet} de ${ingTot}, en cualquier lugar` },
    { label: 'Filas de la tabla', value: pct(tabOk, tabTot), hint: `${tabOk} de ${tabTot}` },
    { label: 'Alérgenos', value: count((r) => r.alergenos?.ok), hint: 'productos con alérgenos exactos' },
    { label: 'Porción', value: count((r) => r.porcion?.ok), hint: 'productos' },
    { label: 'Octógonos', value: count((r) => r.octogonos?.ok), hint: 'productos' },
    { label: 'Productos perfectos', value: pct(res.filter(perfect).length, res.length), hint: 'ingredientes, tabla, alérgenos, porción y octógonos' },
    ...(listos.length ? [{ label: 'Cuando dice "Listo"', value: pct(listos.filter(perfect).length, listos.length), hint: `${listos.filter(perfect).length} de ${listos.length} perfectos (meta 95–98 %)` }] : []),
    ...(withName.length ? [{ label: 'Nombre', value: `${withName.filter((r) => r.nombre.ok).length}/${withName.length}`, hint: 'igual al validado' }] : []),
  ];

  return (
    <>
      <section className="av-panel">
        <div className="av-toolbar">
          <label className="av-small" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            Tanda
            <select className="av-input" style={{ minWidth: 0, maxWidth: '100%' }} value={b.id} onChange={(e) => setSel(e.target.value)}>
              {runs.map((r) => <option key={r.id} value={r.id}>{r.name} · {new Date(r.createdAt).toLocaleDateString('es-UY')}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn-outline" onClick={load}>Actualizar</button>
        </div>
        <p className="av-small av-muted" style={{ marginTop: 0 }}>
          Fichas: {Object.entries(b.fichas ?? {}).map(([k, v]) => `${k} v${v}`).join(' · ') || '—'}
          {b.notes ? ` · ${b.notes}` : ''}. Los productos donde no se encontró la etiqueta cuentan en "Encontró la etiqueta" y no en los demás porcentajes.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          {cards.map((c) => (
            <div key={c.label} style={{ background: 'var(--color-surface)', border: '1px solid var(--vk-line)', borderRadius: 12, padding: '12px 14px' }}>
              <div className="av-small av-muted">{c.label}</div>
              <div style={{ fontSize: 26, fontWeight: 700 }}>{c.value}</div>
              <div className="av-small av-muted">{c.hint}</div>
            </div>
          ))}
        </div>
      </section>
      <section className="av-panel">
        <h2>Por producto · {all.length}</h2>
        <div className="av-scroll">
          <table className="av-table">
            <thead><tr><th>Producto</th><th>Ingredientes</th><th>Tabla</th><th>Alérgenos</th><th>Porción</th><th>Octógonos</th><th>Nombre</th><th>Revisor</th></tr></thead>
            <tbody>
              {all.map((r: any, i: number) => (
                <tr key={r.runId ?? i}>
                  <td>{r.producto ?? r.productId ?? '—'}</td>
                  {!measured(r) ? (
                    <td colSpan={6} className="av-muted">{r.error ? `No se pudo medir: ${String(r.error).slice(0, 90)}` : 'No se pudo medir'}</td>
                  ) : !foundLabel(r) ? (
                    <td colSpan={6} className="av-muted">No encontró la etiqueta (quedaría "faltan fotos")</td>
                  ) : (
                    <>
                      <td>{r.ingredientes.enPosicion}/{r.ingredientes.validados}</td>
                      <td>{r.tabla?.correctas ?? '—'}/{r.tabla?.validadas ?? '—'}</td>
                      <td>{yes(r.alergenos?.ok)}</td>
                      <td>{yes(r.porcion?.ok)}</td>
                      <td>{yes(r.octogonos?.ok)}</td>
                      <td title={r.nombre && !r.nombre.ok ? `Validado: ${r.nombre.validado} · Propuesto: ${r.nombre.propuesto}` : undefined}>{yes(r.nombre?.ok)}</td>
                    </>
                  )}
                  <td>{r.revisor?.confianza ? <span className={`av-pill av-pill-${r.revisor.confianza}`}>{r.revisor.confianza}</span> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
