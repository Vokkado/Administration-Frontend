import { useEffect, useRef, useState } from 'react';
import { LoadingSpinner, Modal, SearchInput } from '../../../components/ui';
import { AppMetricsService, type TeamAccount } from '../../../services/appMetrics.service';

/** Marca qué cuentas son de socios o de prueba. Solo cambia las métricas: no toca permisos ni la cuenta. */
export function TeamAccountsModal({ onClose }: { onClose: (changed: boolean) => void }) {
  const [search, setSearch] = useState('');
  const [accounts, setAccounts] = useState<TeamAccount[] | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>();
  const changed = useRef(false);

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      AppMetricsService.getTeamAccounts(search)
        .then((list) => { if (alive) { setAccounts(list); setError(undefined); } })
        .catch(() => { if (alive) setError('No se pudieron cargar las cuentas.'); });
    }, search ? 300 : 0);
    return () => { alive = false; clearTimeout(timer); };
  }, [search]);

  const toggle = async (account: TeamAccount) => {
    setSaving(account.id);
    try {
      await AppMetricsService.setTeamAccount(account.id, !account.isTeam);
      changed.current = true;
      setError(undefined);
      setAccounts((list) => list?.map((a) => (a.id === account.id ? { ...a, isTeam: !account.isTeam } : a)) ?? null);
    } catch {
      setError('No se pudo guardar el cambio.');
    } finally {
      setSaving(null);
    }
  };

  return (
    <Modal show title="Socios y cuentas de prueba" onClose={() => onClose(changed.current)} error={error} maxWidth="560px">
      <div className="activity-accounts">
        <p className="activity-muted">Las marcadas no se cuentan en “Sin socios”. No cambia nada más de la cuenta.</p>
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nombre o email para agregar..." />
        {!accounts && !error && <LoadingSpinner />}
        {accounts?.length === 0 && (
          <p className="activity-muted">{search ? 'No hay cuentas con ese nombre o email.' : 'Todavía no marcaste ninguna. Buscá una para agregarla.'}</p>
        )}
        {accounts?.map((a) => (
          <label key={a.id} className="activity-account">
            <input type="checkbox" checked={a.isTeam} disabled={saving === a.id} onChange={() => toggle(a)} />
            <span><strong>{a.name || 'Sin nombre'}</strong><small>{a.email}</small></span>
            <small>{a.scans} {a.scans === 1 ? 'escaneo' : 'escaneos'}</small>
          </label>
        ))}
      </div>
    </Modal>
  );
}
