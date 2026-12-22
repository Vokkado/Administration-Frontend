import { useState } from 'react';
import { Button, NotificationBanner, PageHeader, PageTabs } from '../../components/ui';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useCRUDActions } from '../../hooks/useCRUDActions';
import { getApiMessage } from '../../services/apiError';
import { PlanHistoryModal } from './components/PlanHistoryModal';
import { PlanModal } from './components/PlanModal';
import { PlanTable } from './components/PlanTable';
import { CouponsTab } from './components/CouponsTab';
import { ReviewsTab } from './components/ReviewsTab';
import { usePlans } from './hooks/usePlans';
import { useBillingConfig } from './hooks/useBillingConfig';
import { useReviews } from './hooks/useReviews';
import type { BillingPlan, PlanFormData, TermsRollout } from './types';
import './BillingPlansPage.css';

const EMPTY_FORM: PlanFormData = {
  code: '',
  name: '',
  description: '',
  unlimited: false,
  maxPatients: '',
  priceAmount: '',
  compareAtAmount: '',
  currency: '',
  isPublic: true,
  isActive: true,
  sortOrder: '0',
  applyToExisting: false,
};

/** ". Llegó a 3 suscripciones (2 suben de precio, 1 baja de límite); se les avisa por mail." */
function rolloutSummary(r: TermsRollout | null): string {
  if (!r) return '';
  // "1 sube de precio" / "2 suben de precio".
  const count = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : '');
  const parts = [
    count(r.priceUp, 'sube de precio', 'suben de precio'),
    count(r.priceDown, 'baja de precio', 'bajan de precio'),
    count(r.limitUp, 'sube de límite', 'suben de límite'),
    count(r.limitDown, 'baja de límite', 'bajan de límite'),
  ].filter(Boolean);
  const reached =
    r.subscriptions === 0
      ? '. A quienes ya lo tenían no les cambia nada'
      : `. Llegó a ${r.subscriptions} ${r.subscriptions === 1 ? 'suscripción' : 'suscripciones'} (${parts.join(', ')}); se les avisa por mail`;
  const cancelled = r.cancelled
    ? r.cancelled === 1
      ? '. Se anuló 1 cambio que todavía no regía'
      : `. Se anularon ${r.cancelled} cambios que todavía no regían`
    : '';
  return `${reached}${cancelled}.`;
}

/** Al guardar, el plan queda en la moneda de la cuenta de pagos (la única que acepta el backend). */
function toForm(plan: BillingPlan, currency: string): PlanFormData {
  return {
    code: plan.code,
    name: plan.name,
    description: plan.description ?? '',
    unlimited: plan.maxPatients === null,
    maxPatients: plan.maxPatients === null ? '' : String(plan.maxPatients),
    priceAmount: String(plan.priceAmount),
    compareAtAmount: plan.compareAtAmount === null ? '' : String(plan.compareAtAmount),
    currency,
    isPublic: plan.isPublic,
    isActive: plan.isActive,
    sortOrder: String(plan.sortOrder),
    applyToExisting: false,
  };
}

/**
 * Catálogo de planes de la web de nutricionistas. Los cambios valen para contrataciones nuevas:
 * cada suscripción existente conserva el precio y el límite con que se contrató. Los planes no se
 * borran (los referencian suscripciones): se desactivan. Qué rige para cada nutricionista y sus
 * accesos de Vokkado están en su propia página (Nutricionistas). "Revisiones" lista los cobros
 * que el backend marcó para que una persona los mire.
 */
type Tab = 'plans' | 'coupons' | 'reviews';

export function BillingPlansPage() {
  const [tab, setTab] = useState<Tab>('plans');
  const { plans, loading, error, setError, createPlan, updatePlan, fetchChanges } = usePlans();
  const crud = useCRUDActions();
  const { config: billingConfig, error: configError } = useBillingConfig();
  // Se carga con la página: la pestaña muestra cuántas revisiones hay abiertas sin tener que abrirla.
  const reviews = useReviews();

  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<BillingPlan | null>(null);
  const [formData, setFormData] = useState<PlanFormData>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [historyPlan, setHistoryPlan] = useState<BillingPlan | null>(null);
  const [creatingCoupon, setCreatingCoupon] = useState(false);

  const openCreateModal = () => {
    if (!billingConfig) return;
    setError('');
    setEditingPlan(null);
    setFormData({ ...EMPTY_FORM, currency: billingConfig.currency, sortOrder: String(plans.length) });
    setShowModal(true);
  };

  const openEditModal = (plan: BillingPlan) => {
    if (!billingConfig) return;
    setError('');
    setEditingPlan(plan);
    setFormData(toForm(plan, billingConfig.currency));
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingPlan(null);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setError('');
    setIsSaving(true);
    try {
      if (editingPlan) {
        const appliedTo = await updatePlan(editingPlan.code, formData);
        crud.showSuccess(`Plan ${formData.name} actualizado${rolloutSummary(appliedTo)}`);
      } else {
        await createPlan(formData);
        crud.showSuccess(`Plan ${formData.name} creado`);
      }
      closeModal();
    } catch (err) {
      setError(getApiMessage(err, 'No se pudo guardar el plan'));
    } finally {
      setIsSaving(false);
    }
  };

  // Pestañas arriba del título, dentro del header (como en Ingredientes).
  const tabs = (
    <PageTabs<Tab>
      label="Planes"
      active={tab}
      onChange={setTab}
      tabs={[
        { key: 'plans', label: 'Planes' },
        { key: 'coupons', label: 'Cupones' },
        { key: 'reviews', label: reviews.openCount > 0 ? `Revisiones (${reviews.openCount})` : 'Revisiones' },
      ]}
    />
  );

  return (
    <AdminLayout className="page-billing-plans">
      <PageHeader
        tabs={tabs}
        title="Planes"
        description="Precios y límites de la web de nutricionistas. Los cambios valen para contrataciones nuevas; quien ya contrató conserva sus condiciones."
        count={plans.length || undefined}
        countLabel="planes"
        countLabelSingular="plan"
        actions={
          tab === 'plans' ? (
            <Button variant="primary" onClick={openCreateModal} disabled={!billingConfig}>
              + Nuevo plan
            </Button>
          ) : tab === 'coupons' ? (
            <Button variant="primary" onClick={() => setCreatingCoupon(true)}>
              + Nuevo cupón
            </Button>
          ) : undefined
        }
      />

      {tab === 'plans' ? (
        <>
          <NotificationBanner type="success" message={crud.successMessage} />
          {!showModal && <NotificationBanner type="error" message={error || configError} />}
          <PlanTable plans={plans} loading={loading} onEdit={openEditModal} onHistory={setHistoryPlan} />
        </>
      ) : tab === 'coupons' ? (
        <CouponsTab plans={plans} billingConfig={billingConfig} creating={creatingCoupon} onCloseCreate={() => setCreatingCoupon(false)} />
      ) : (
        <ReviewsTab
          plans={plans}
          upgrades={reviews.upgrades}
          charges={reviews.charges}
          loading={reviews.loading}
          error={reviews.error}
          resolveUpgrade={reviews.resolveUpgrade}
          resolveCharge={reviews.resolveCharge}
        />
      )}

      <PlanModal
        show={showModal}
        editingPlan={editingPlan}
        formData={formData}
        termsNoticeDays={billingConfig?.termsNoticeDays ?? null}
        error={error}
        loading={isSaving}
        onClose={closeModal}
        onSubmit={handleSubmit}
        onChange={(changes) => setFormData((prev) => ({ ...prev, ...changes }))}
      />

      <PlanHistoryModal plan={historyPlan} fetchChanges={fetchChanges} onClose={() => setHistoryPlan(null)} />
    </AdminLayout>
  );
}
