/**
 * Gasto de IA (OpenAI) en dólares, por día y por parte del sistema (2026-11-29). Lo suma el backend con las líneas
 * "ai_cost" de los logs (GET /admin/ai-costs). Solo administradores.
 */
import { useEffect, useState } from 'react';
import { apiService } from '../../../services/api.service';

interface AiCostReport {
  days: number;
  since: string;
  totalUsd: number;
  calls: number;
  byDay: { day: string; usd: number; calls: number }[];
  byCaller: { caller: string; usd: number; calls: number }[];
}

const RANGES = [7, 30, 90];
const usd = (x: number) => `US$ ${x.toFixed(x < 1 ? 4 : 2).replace('.', ',')}`;
const fmtDay = (d: string) => { const [y, m, dd] = d.split('-'); return dd && m ? `${dd}/${m}` : d || y; };

export function AiCostPanel() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AiCostReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    apiService.get<any>(`/admin/ai-costs?days=${days}`)
      .then((res) => { if (alive) setData(res.data ?? null); })
      .catch((e) => { if (alive) setError(e?.response?.data?.message || 'No se pudo leer el gasto de IA.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [days]);

  const maxDay = Math.max(0.0001, ...(data?.byDay ?? []).map((d) => d.usd));

  return (
    <section style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 16, margin: '16px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>Gasto de IA (OpenAI)</h3>
        <div style={{ display: 'flex', gap: 6 }}>
          {RANGES.map((r) => (
            <button key={r} type="button" className={`btn ${r === days ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setDays(r)} disabled={loading}>
              {r} días
            </button>
          ))}
        </div>
      </div>

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
      {loading && !data && <p className="form-hint">Sumando el gasto…</p>}

      {data && (
        <>
          <p style={{ fontSize: 22, margin: '12px 0 4px' }}>
            <strong>{usd(data.totalUsd)}</strong>{' '}
            <span className="form-hint">en {data.calls.toLocaleString('es-UY')} llamadas, últimos {data.days} días{loading ? ' (actualizando…)' : ''}</span>
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginTop: 8 }}>
            <div>
              <div className="form-hint" style={{ marginBottom: 6 }}>Por día</div>
              {data.byDay.length === 0 && <div className="form-hint">Sin gasto en el período.</div>}
              {data.byDay.slice(-31).map((d) => (
                <div key={d.day} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 2 }}>
                  <span style={{ width: 44, color: '#6b7280' }}>{fmtDay(d.day)}</span>
                  <span style={{ flex: 1, background: '#f3f4f6', borderRadius: 4, height: 10, position: 'relative' }}>
                    <span style={{ position: 'absolute', inset: 0, width: `${Math.max(2, (d.usd / maxDay) * 100)}%`, background: '#7c3aed', borderRadius: 4 }} />
                  </span>
                  <span style={{ width: 96, textAlign: 'right' }}>{usd(d.usd)}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="form-hint" style={{ marginBottom: 6 }}>Por parte del sistema</div>
              <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
                <tbody>
                  {data.byCaller.map((c) => (
                    <tr key={c.caller} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '3px 0' }}>{c.caller}</td>
                      <td style={{ textAlign: 'right', color: '#6b7280' }}>{c.calls.toLocaleString('es-UY')}</td>
                      <td style={{ textAlign: 'right', width: 96 }}>{usd(c.usd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
