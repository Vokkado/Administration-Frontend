/**
 * Productos: la cola de validación (los cargados desde la app y los enriquecidos) con qué fuentes tienen, cuán listos
 * están para los agentes y su última corrida. Un administrador elige y los manda a los agentes.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AgenticService, type AgenticProduct, type ProductScope } from '../../services/agentic.service';
import { useRoles } from '../../hooks/useRoles';
import { useVisiblePolling } from './LiveTab';
import { LuBan, LuCamera, LuUser } from 'react-icons/lu';
import { needsPhotosShort, needsPhotosText, shownNote, skippedPhotosText } from '../../services/validation.service';

const READY_TXT: Record<string, string> = { alto: 'Fuentes completas', medio: 'Fuentes parciales', bajo: 'Solo portada' };
const readyText = (p: AgenticProduct) =>
  p.needsPhotos ? 'Faltan fotos' : p.isReference ? (p.searched ? 'Fuentes buscadas' : 'Sin buscar') : READY_TXT[p.ready];
const RUN_TXT: Record<string, string> = { queued: 'En cola', running: 'Trabajando', done: 'Listo', error: 'Con error', cancelled: 'Cancelado' };

export function ProductsTab({ onQueued }: { onQueued: () => void }) {
  const { isAdmin } = useRoles();
  const [search, setSearch] = useState('');
  // Mismo filtro que la lista del asistente.
  const [info, setInfo] = useState<'todos' | 'falta' | 'con'>('todos');
  // Para validar (la cola del asistente, primero) o para enriquecer (los "de referencia": sin lista ni tabla).
  const [scope, setScope] = useState<ProductScope>('validar');
  const [items, setItems] = useState<AgenticProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Solo vale la última respuesta (si cambia el filtro o la búsqueda mientras carga, la vieja se descarta).
  const reqId = useRef(0);
  const load = useCallback(async (term: string, append = false, offset = 0) => {
    setLoading(true);
    const id = ++reqId.current;
    try {
      const r = await AgenticService.products(term, offset, info, scope);
      if (id !== reqId.current) return;
      setItems((prev) => (append ? [...prev, ...r.items] : r.items));
      setTotal(r.total);
    } catch (e: any) {
      setMsg({ kind: 'err', text: e?.response?.data?.message || 'No se pudo cargar la lista.' });
    } finally { setLoading(false); }
  }, [info, scope]);

  useEffect(() => { const t = setTimeout(() => load(search), 300); return () => clearTimeout(t); }, [search, load]);
  // El estado de cada producto (en cola, trabajando, listo) se actualiza solo cada 15 s, si no se cargaron más páginas.
  const itemsRef = useRef(0);
  itemsRef.current = items.length;
  const searchRef = useRef(search);
  searchRef.current = search;
  const refresh = useCallback(() => { if (itemsRef.current <= 30) load(searchRef.current); }, [load]);
  useVisiblePolling(refresh, 15000);

  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const send = async () => {
    setBusy(true);
    try {
      const r = await AgenticService.enqueue([...sel]);
      setMsg({ kind: 'ok', text: `${r.queued} mandados a los agentes${r.skipped ? ` · ${r.skipped} ya estaban en la cola` : ''}.${scope === 'enriquecer' ? ' Van después de los que están para validar.' : ''}` });
      setSel(new Set());
      onQueued();
      await load(search);
    } catch (e: any) {
      setMsg({ kind: 'err', text: e?.response?.data?.message || 'No se pudo mandar a la cola.' });
    } finally { setBusy(false); }
  };

  return (
    <section className="av-panel" aria-label="Productos para validar">
      <div className="av-seg" role="tablist" aria-label="Qué productos" style={{ marginBottom: 12 }}>
        {([['validar', 'Para validar', 'La cola del asistente: tienen lista y tabla cargadas. Van primero.'],
          ['enriquecer', 'Para enriquecer', 'Código, nombre y foto, sin lista ni tabla. Se buscan fotos y textos sin IA; los agentes leen y proponen; sin información se marca "faltan fotos".']] as const).map(([k, label, hint]) => (
          <button key={k} type="button" role="tab" aria-selected={scope === k} className={`av-seg-btn${scope === k ? ' av-seg-on' : ''}`}
            onClick={() => { if (scope !== k) { setScope(k); setSel(new Set()); setItems([]); } }}>
            <b>{label}{scope === k ? ` · ${total.toLocaleString('es-UY')}` : ''}</b><span>{hint}</span>
          </button>
        ))}
      </div>
      <div className="av-toolbar">
        <h2 style={{ margin: 0 }}>{scope === 'validar' ? 'Para validar' : 'Para enriquecer'} · {total.toLocaleString('es-UY')}</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <select className="av-input" style={{ minWidth: 0 }} value={info} aria-label="Filtrar por información" onChange={(e) => setInfo(e.target.value as 'todos' | 'falta' | 'con')}>
          <option value="todos">Todos</option>
          <option value="con">Con información</option>
          <option value="falta">Info insuficiente</option>
        </select>
        <label className="av-small" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          Buscar
          <input className="av-input" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nombre o código de barras" />
        </label>
        </div>
      </div>
      {msg && <div className={`av-doubts ${msg.kind === 'err' ? 'av-bad' : ''}`} role="status" style={{ marginTop: 0, marginBottom: 12, background: msg.kind === 'ok' ? 'var(--vk-idle)' : undefined, borderColor: msg.kind === 'ok' ? '#BBD39A' : undefined }}>{msg.text}</div>}
      {isAdmin && (
        <div className="av-bar">
          <span><b>{sel.size} elegidos</b> <span className="av-muted">· {scope === 'enriquecer' ? 'se buscan fotos y textos (sin IA); si no hay nada se marca "faltan fotos"; si hay, los agentes dejan su propuesta' : 'los agentes no cambian datos del producto: dejan su propuesta para el asistente'}</span></span>
          <button type="button" className="btn btn-primary" disabled={sel.size === 0 || busy} onClick={send}>{busy ? 'Mandando…' : 'Mandar a los agentes'}</button>
        </div>
      )}
      {items.length === 0 && loading && <div className="av-empty">Cargando…</div>}
      {items.length === 0 && !loading && <div className="av-empty">No hay productos {scope === 'validar' ? 'para validar' : 'para enriquecer'}{search ? ' con esa búsqueda' : ''}.</div>}
      {items.map((p) => {
        const open = p.runStatus === 'queued' || p.runStatus === 'running';
        return (
          <div className="av-row" key={p.id}>
            {isAdmin && (
              <input type="checkbox" aria-label={`Elegir ${p.name}`} checked={sel.has(p.id)} disabled={open} onChange={() => toggle(p.id)} style={{ width: 18, height: 18, flex: 'none' }} />
            )}
            {p.image ? <img className="av-thumb" src={p.image} alt="" loading="lazy" /> : <span className="av-thumb" aria-hidden="true" />}
            <div className="av-row-main">
              <div className="av-row-title">{p.name}</div>
              <div className="av-tags">
                {!p.isReference && <span className={`av-tag ${p.hasList ? 'av-tag-ok' : 'av-tag-no'}`}>Lista</span>}
                {!p.isReference && <span className={`av-tag ${p.hasTable ? 'av-tag-ok' : 'av-tag-no'}`}>Tabla</span>}
                {p.isReference && <span className="av-tag">Para enriquecer</span>}
                {p.enriched && <span className="av-tag">Enriquecido</span>}
                {p.needsPhotos && <span className="av-tag av-tag-warn" title={`Esperando foto de ${needsPhotosText(p.needsPhotosParts)}.${p.needsPhotosNote ? ` Nota: ${shownNote(p.needsPhotosNote)}` : ''}`}><LuCamera size={13} aria-hidden="true" /> Info insuficiente · {needsPhotosShort(p.needsPhotosParts)}</span>}
                {!!p.skippedLabelPhotos?.length && <span className="av-tag av-tag-warn" title={`Quien lo cargó avisó que el envase no tiene ${skippedPhotosText(p.skippedLabelPhotos)}.`}><LuBan size={13} aria-hidden="true" /> Sin {p.skippedLabelPhotos.map((s) => (s === 'nutritionFacts' ? 'tabla' : 'lista')).join(' ni ')} en el envase</span>}
                {!!p.pendingScorePhotos && <span className="av-tag av-tag-warn" title="Un usuario mandó la foto de la tabla porque el puntaje quedó aproximado."><LuCamera size={13} aria-hidden="true" /> Foto de tabla nueva</span>}
                {p.uploaderEmail && <span className="av-tag" title="Quién lo cargó desde la app"><LuUser size={13} aria-hidden="true" /> {p.uploaderEmail}</span>}
                {p.barcode && <span className="av-tag">{p.barcode}</span>}
              </div>
            </div>
            <span className={`av-pill av-pill-${p.ready}`}>{readyText(p)}</span>
            {p.runStatus ? (
              <span className={`av-pill ${p.runStatus === 'done' && p.runConfidence ? `av-pill-${p.runConfidence}` : p.runStatus === 'error' ? 'av-pill-bajo' : 'av-pill-run'}`}>
                {RUN_TXT[p.runStatus]}{p.runStatus === 'done' && p.runConfidence ? ` · ${p.runConfidence}` : ''}
              </span>
            ) : <span className="av-pill av-pill-info">Sin procesar</span>}
            <Link to={`/validation/${p.id}`} className="av-small" style={{ whiteSpace: 'nowrap' }}>Asistente ↗</Link>
          </div>
        );
      })}
      {items.length < total && (
        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <button type="button" className="btn btn-outline" disabled={loading} onClick={() => load(search, true, items.length)}>{loading ? 'Cargando…' : 'Ver más'}</button>
        </div>
      )}
    </section>
  );
}
