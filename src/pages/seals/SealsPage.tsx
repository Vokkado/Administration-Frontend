/**
 * Catálogo de sellos de asociación del envase (ACELU, ADU, sin gluten genérico…), 2026-11-29. Son los que el usuario
 * puede marcar al cargar un producto. Se editan nombre, descripción, orden y si está activo. No hay alta ni baja: un
 * sello nuevo implica lógica en la IA y logo en la app, así que se agrega por migración (backend seals.routes).
 */
import { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { NotificationBanner, PageHeader } from '../../components/ui';
import { apiService } from '../../services/api.service';

interface Seal {
  id: string;
  code: string;
  name: string;
  description: string | null;
  kind: string | null;
  claim: string | null;
  sortOrder: number;
  countryCode: string | null;
  isActive: boolean;
}

type Draft = { name: string; description: string; sortOrder: string; isActive: boolean };

export function SealsPage() {
  const [seals, setSeals] = useState<Seal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiService.get<any>('/seals/all');
      setSeals(res.data ?? []);
      setError(null);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'No se pudo cargar el catálogo de sellos.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const startEdit = (s: Seal) => {
    setEditing(s.id);
    setDraft({ name: s.name, description: s.description ?? '', sortOrder: String(s.sortOrder ?? 0), isActive: s.isActive });
  };

  const save = async (s: Seal) => {
    if (!draft) return;
    const sortOrder = Number(draft.sortOrder);
    if (!draft.name.trim()) { setError('El nombre no puede quedar vacío.'); return; }
    if (!Number.isInteger(sortOrder)) { setError('El orden tiene que ser un número entero.'); return; }
    setSaving(true);
    try {
      await apiService.put(`/seals/${s.id}`, { name: draft.name.trim(), description: draft.description, sortOrder, isActive: draft.isActive });
      setOk(`Sello "${draft.name.trim()}" guardado.`);
      setEditing(null);
      setDraft(null);
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.message || 'No se pudo guardar el sello.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (s: Seal) => {
    try {
      await apiService.put(`/seals/${s.id}`, { isActive: !s.isActive });
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.message || 'No se pudo cambiar el estado.');
    }
  };

  return (
    <AdminLayout>
      <PageHeader title="Sellos de asociación" description="Los sellos que el usuario puede marcar al cargar un producto (ACELU, ADU, sin gluten…). Para un sello nuevo hace falta una migración." />
      {error && <NotificationBanner type="error" message={error} />}
      {ok && <NotificationBanner type="success" message={ok} />}
      {loading ? (
        <p className="form-hint">Cargando…</p>
      ) : (
        <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Nombre</th>
              <th style={{ textAlign: 'left' }}>Código</th>
              <th style={{ textAlign: 'left' }}>Descripción</th>
              <th>País</th>
              <th>Orden</th>
              <th>Activo</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {seals.map((s) => editing === s.id && draft ? (
              <tr key={s.id}>
                <td><input className="form-input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></td>
                <td>{s.code}</td>
                <td><input className="form-input" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></td>
                <td style={{ textAlign: 'center' }}>{s.countryCode ?? 'Todos'}</td>
                <td><input className="form-input" style={{ width: 70 }} value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })} /></td>
                <td style={{ textAlign: 'center' }}><input type="checkbox" checked={draft.isActive} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} /></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button type="button" className="btn btn-primary" disabled={saving} onClick={() => save(s)}>Guardar</button>{' '}
                  <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => { setEditing(null); setDraft(null); }}>Cancelar</button>
                </td>
              </tr>
            ) : (
              <tr key={s.id} style={{ opacity: s.isActive ? 1 : 0.55 }}>
                <td>{s.name}</td>
                <td style={{ color: '#6b7280' }}>{s.code}</td>
                <td style={{ color: '#6b7280' }}>{s.description || '—'}</td>
                <td style={{ textAlign: 'center' }}>{s.countryCode ?? 'Todos'}</td>
                <td style={{ textAlign: 'center' }}>{s.sortOrder}</td>
                <td style={{ textAlign: 'center' }}>
                  <label className="toggle-switch">
                    <input type="checkbox" checked={s.isActive} onChange={() => toggleActive(s)} />
                    <span className="toggle-slider"></span>
                  </label>
                </td>
                <td><button type="button" className="btn btn-secondary" onClick={() => startEdit(s)}>Editar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </AdminLayout>
  );
}
