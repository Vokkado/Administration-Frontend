import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, PageTabs } from '../../components/ui';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { ScoreFamiliesPanel } from './ScoreFamiliesPanel';
import { ApproximatePanel } from './ApproximatePanel';
import { ScorePhotosService } from '../../services/score-photos.service';
import './ScorePage.css';

type Tab = 'familias' | 'aproximados';
const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'familias', label: 'Familias' },
  { id: 'aproximados', label: 'Aproximados' },
];

/**
 * Puntaje: todo lo del puntaje en un lugar.
 *   - Familias: el máximo de cada familia y por qué (lo lee el usuario al tocar el puntaje).
 *   - Aproximados: productos con puntaje ≈ (les falta información), qué les falta y si un usuario ya mandó la foto de
 *     la tabla. Se abren en el asistente de validación, donde está la foto, y al validarlos el puntaje queda exacto.
 */
export function ScorePage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'aproximados' ? 'aproximados' : 'familias';
  const setTab = (t: Tab) => setParams(t === 'familias' ? {} : { tab: t }, { replace: true });
  const [approxCount, setApproxCount] = useState<number | null>(null);

  // El número de la pestaña "Aproximados" sin esperar a abrirla; abierta, lo avisa ella.
  useEffect(() => {
    if (tab === 'aproximados' || approxCount !== null) return;
    ScorePhotosService.approximate().then((l) => setApproxCount(l.length)).catch(() => setApproxCount(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una vez, al entrar
  }, []);

  const tabs = (
    <PageTabs tabs={TABS.map((t) => ({ key: t.id, label: t.id === 'aproximados' && approxCount !== null ? `${t.label} (${approxCount})` : t.label }))}
      active={tab} onChange={setTab} label="Secciones" />
  );

  return (
    <AdminLayout className="page-score">
      <PageHeader
        title="Puntaje"
        description="Cómo se arma el puntaje de cada producto y qué productos tienen un puntaje aproximado porque les falta información."
        tabs={tabs}
      />
      {tab === 'familias' ? <ScoreFamiliesPanel /> : <ApproximatePanel onCount={setApproxCount} />}
    </AdminLayout>
  );
}
