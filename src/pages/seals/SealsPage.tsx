/**
 * Catálogo de sellos de asociación del envase (ACELU, ADU, sin gluten genérico…), 2026-11-29. Son los que el usuario
 * puede marcar al cargar un producto. Se editan nombre, descripción, orden y si está activo. No hay alta ni baja: un
 * sello nuevo implica lógica en la IA y logo en la app, así que se agrega por migración (backend seals.routes).
 * Misma estructura que Alérgenos: DataTable, lápiz para editar en un modal y la pastilla de estado clickeable.
 */
import { IoPencilOutline } from 'react-icons/io5';
import { useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button, DataTable, Input, Modal, NotificationBanner, PageHeader } from '../../components/ui';
import type { DataTableColumn } from '../../components/ui';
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

type Draft = { name: string; description: string; sortOrder: string };

const COUNTRY: Record<string, string> = { UY: 'Uruguay', AR: 'Argentina' };

export function SealsPage() {
  const [seals, setSeals] = useState<Seal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [editing, setEditing] = useState<Seal | null>(null);
  const [draft, setDraft] = useState<Draft>({ name: '', description: '', sortOrder: '0' });
  const [modalError, setModalError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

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

  const openEdit = (s: Seal) => {
    setEditing(s);
    setDraft({ name: s.name, description: s.description ?? '', sortOrder: String(s.sortOrder ?? 0) });
    setModalError(undefined);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const sortOrder = Number(draft.sortOrder);
    if (!draft.name.trim()) { setModalError('El nombre no puede quedar vacío.'); return; }
    if (!Number.isInteger(sortOrder)) { setModalError('El orden tiene que ser un número entero.'); return; }
    setSaving(true);
    try {
      await apiService.put(`/seals/${editing.id}`, { name: draft.name.trim(), description: draft.description, sortOrder });
      setOk(`Sello "${draft.name.trim()}" guardado.`);
      setEditing(null);
      await load();
    } catch (err: any) {
      setModalError(err?.response?.data?.message || 'No se pudo guardar el sello.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (s: Seal) => {
    setTogglingId(s.id);
    try {
      await apiService.put(`/seals/${s.id}`, { isActive: !s.isActive });
      setOk(`"${s.name}" quedó ${s.isActive ? 'inactivo: la app ya no lo ofrece' : 'activo'}.`);
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.message || 'No se pudo cambiar el estado.');
    } finally {
      setTogglingId(null);
    }
  };

  const columns = useMemo<DataTableColumn<Seal>[]>(() => [
    {
      key: 'name',
      header: 'Nombre',
      bone: { title: 'Sin gluten', note: 'GLUTEN_FREE' },
      width: '170px',
      render: (s) => (
        <div>
          <span className="td-name">{s.name}</span>
          <div style={{ fontSize: 12, color: 'var(--vk-soft)' }}>{s.code}</div>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Descripción',
      bone: 'Sello de la Asociación Celíaca del Uruguay. Indica que el producto es apto para personas celíacas.',
      hideOnMobile: true,
      render: (s) => <span className="td-long">{s.description || '—'}</span>,
    },
    {
      key: 'country',
      header: 'País',
      bone: { badge: 'Uruguay' },
      align: 'center',
      width: '110px',
      render: (s) => <span className="badge badge-category">{s.countryCode ? COUNTRY[s.countryCode] ?? s.countryCode : 'Todos'}</span>,
    },
    { key: 'sortOrder', header: 'Orden', bone: '1', align: 'center', width: '80px', hideOnMobile: true, render: (s) => s.sortOrder },
    {
      key: 'active',
      header: 'Estado',
      bone: { badge: 'Activo' },
      align: 'center',
      width: '130px',
      render: (s) => (
        <button
          type="button"
          className={`badge badge-clickable ${s.isActive ? 'validated-yes' : 'validated-no'}`}
          onClick={() => toggleActive(s)}
          disabled={togglingId !== null}
          title={s.isActive ? 'Click para desactivar (la app deja de ofrecerlo)' : 'Click para activar'}
        >
          {togglingId === s.id ? <span className="badge-loading">…</span> : s.isActive ? 'Activo' : 'Inactivo'}
        </button>
      ),
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [togglingId]);

  return (
    <AdminLayout className="page-seals">
      <PageHeader
        title="Sellos de asociación"
        description="Los que el usuario puede marcar al cargar un producto. Un sello nuevo necesita una migración (lógica de la IA y logo en la app)."
      />
      {error && <NotificationBanner type="error" message={error} />}
      {ok && <NotificationBanner type="success" message={ok} />}
      <DataTable<Seal>
        actionsBone={{ icons: 1 }}
        loadingRows={4}
        columns={columns}
        data={seals}
        loading={loading}
        loadingMessage="Cargando sellos..."
        emptyMessage="No hay sellos cargados"
        keyExtractor={(s) => s.id}
        renderActions={(s) => (
          <button className="action-btn edit-btn" onClick={() => openEdit(s)} title="Editar">
            <IoPencilOutline aria-hidden />
          </button>
        )}
        actionsAlign="center"
        actionsWidth="110px"
      />

      <Modal show={!!editing} title={editing ? `Editar sello: ${editing.name}` : ''} onClose={() => !saving && setEditing(null)} error={modalError} maxWidth="560px">
        <div className="modal-body">
          <form className="modal-form" onSubmit={save} id="seal-form">
            <Input label="Nombre" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} fullWidth />
            <Input label="Descripción" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} fullWidth />
            <Input label="Orden (en la app)" inputMode="numeric" value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })} />
            <p className="form-hint" style={{ margin: 0 }}>Código: {editing?.code}. El código y el país no se cambian: los usa la IA.</p>
          </form>
        </div>
        <div className="modal-footer">
          <Button type="button" variant="outline" onClick={() => setEditing(null)} disabled={saving}>Cancelar</Button>
          <Button type="submit" variant="primary" form="seal-form" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</Button>
        </div>
      </Modal>
    </AdminLayout>
  );
}
