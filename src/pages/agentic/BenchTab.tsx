/**
 * Medición: resultados del banco de prueba (productos ya validados por una persona, con los datos escondidos).
 * Cada cambio de ficha se mide acá antes de activarse.
 */
import { useEffect, useState } from 'react';
import { AgenticService, type BenchRun } from '../../services/agentic.service';

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '—');

export function BenchTab() {
  const [runs, setRuns] = useState<BenchRun[] | null>(null);
  useEffect(() => { AgenticService.bench().then(setRuns).catch(() => setRuns([])); }, []);
  if (!runs) return <div className="av-panel av-empty">Cargando…</div>;
  if (runs.length === 0) return <div className="av-panel av-empty">Todavía no hay corridas del banco de prueba.</div>;
  const b = runs[0];
  const res = b.results.filter((r: any) => r.ingredientes?.validados > 0 && (r.ingredientes.propuestos > 0));
  const unreadable = b.results.length - res.length;
  const sum = (f: (r: any) => number) => res.reduce((s, r) => s + f(r), 0);
  const ingOk = sum((r) => r.ingredientes.enPosicion), ingSet = sum((r) => r.ingredientes.enConjunto), ingTot = sum((r) => r.ingredientes.validados);
  const tabOk = sum((r) => r.tabla.correctas), tabTot = sum((r) => r.tabla.validadas);
  const cards = [
    { label: 'Ingredientes en su lugar', value: pct(ingOk, ingTot), hint: `${ingOk} de ${ingTot}` },
    { label: 'Ingredientes vinculados', value: pct(ingSet, ingTot), hint: `${ingSet} de ${ingTot}, en cualquier lugar` },
    { label: 'Alérgenos', value: `${res.filter((r) => r.alergenos.ok).length}/${res.length}`, hint: 'productos con alérgenos exactos' },
    { label: 'Filas de la tabla', value: pct(tabOk, tabTot), hint: `${tabOk} de ${tabTot}` },
    { label: 'Porción y octógonos', value: `${res.filter((r) => r.porcion.ok && r.octogonos.ok).length}/${res.length}`, hint: 'productos' },
  ];
  return (
    <>
      <section className="av-panel">
        <div className="av-toolbar">
          <h2 style={{ margin: 0 }}>{b.name}</h2>
          <span className="av-small av-muted">Fichas: {Object.entries(b.fichas).map(([k, v]) => `${k} v${v}`).join(' · ')}</span>
        </div>
        {b.notes && <p className="av-small av-muted" style={{ marginTop: 0 }}>{b.notes}{unreadable ? ` ${unreadable} sin etiqueta legible (no cuentan en los porcentajes).` : ''}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          {cards.map((c) => (
            <div key={c.label} style={{ background: '#fff', border: '1px solid #E8EBE8', borderRadius: 12, padding: '12px 14px' }}>
              <div className="av-small av-muted">{c.label}</div>
              <div style={{ fontSize: 26, fontWeight: 700 }}>{c.value}</div>
              <div className="av-small av-muted">{c.hint}</div>
            </div>
          ))}
        </div>
      </section>
      <section className="av-panel">
        <h2>Por producto</h2>
        <div className="av-scroll">
          <table className="av-table">
            <thead><tr><th>Producto</th><th>Ingredientes</th><th>Alérgenos</th><th>Tabla</th><th>Porción</th><th>Octógonos</th><th>Revisor</th></tr></thead>
            <tbody>
              {b.results.map((r: any, i: number) => (
                <tr key={i}>
                  <td>{r.producto}</td>
                  <td>{r.ingredientes.enPosicion}/{r.ingredientes.validados}</td>
                  <td>{r.alergenos.ok ? '✓' : '✗'}</td>
                  <td>{r.tabla.correctas}/{r.tabla.validadas}</td>
                  <td>{r.porcion.ok ? '✓' : '✗'}</td>
                  <td>{r.octogonos.ok ? '✓' : '✗'}</td>
                  <td>{r.revisor?.confianza ? <span className={`av-pill av-pill-${r.revisor.confianza}`}>{r.revisor.confianza}</span> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {runs.length > 1 && (
        <section className="av-panel">
          <h2>Corridas anteriores</h2>
          <ul className="av-small" style={{ margin: 0, paddingLeft: 18 }}>{runs.slice(1).map((r) => <li key={r.id}>{r.name} · {new Date(r.createdAt).toLocaleDateString('es-UY')}</li>)}</ul>
        </section>
      )}
    </>
  );
}
