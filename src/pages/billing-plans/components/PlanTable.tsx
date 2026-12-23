import { IoPencilOutline } from 'react-icons/io5';
import { DataTable, StatusBadge } from '../../../components/ui';
import type { DataTableColumn } from '../../../components/ui';
import { FREE_PLAN_CODE, type BillingPlan } from '../types';

interface PlanTableProps {
  plans: BillingPlan[];
  loading: boolean;
  onEdit: (plan: BillingPlan) => void;
  onHistory: (plan: BillingPlan) => void;
}

export function formatPrice(amount: number, currency: string): string {
  if (amount === 0) return 'Gratis';
  return new Intl.NumberFormat('es-UY', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
}

const columns: DataTableColumn<BillingPlan>[] = [
  {
    key: 'name',
    header: 'Plan',
    bone: { title: 'Premium', note: 'premium' },
    render: (plan) => (
      <div className="plan-cell">
        <span className="plan-name">{plan.name}</span>
        <code className="plan-code">{plan.code}</code>
      </div>
    ),
  },
  {
    key: 'price',
    header: 'Precio / mes',
    bone: '$ 1.590,00',
    render: (plan) =>
      plan.compareAtAmount === null ? (
        formatPrice(plan.priceAmount, plan.currency)
      ) : (
        // Como lo ve el nutricionista: el anterior tachado y el que se cobra.
        <span className="plan-price-promo">
          {/* El tachado no se anuncia: "Antes" va como texto para el lector de pantalla. */}
          <s className="plan-compare-at">
            <span className="plan-sr-only">Antes </span>
            {formatPrice(plan.compareAtAmount, plan.currency)}
          </s>
          <span>{formatPrice(plan.priceAmount, plan.currency)}</span>
        </span>
      ),
  },
  {
    key: 'maxPatients',
    header: 'Pacientes activos',
    bone: 'Hasta 100',
    render: (plan) => (plan.maxPatients === null ? 'Sin límite' : `Hasta ${plan.maxPatients}`),
  },
  {
    key: 'visibility',
    header: 'Estado',
    bone: { badge: 'Contratable' },
    render: (plan) => (
      <div className="plan-badges">
        {plan.isActive ? <StatusBadge variant="active">Activo</StatusBadge> : <StatusBadge variant="inactive">Inactivo</StatusBadge>}
        {plan.code === FREE_PLAN_CODE ? (
          // Free no se contrata: se ofrece o está oculto (y entonces sin plan hay que contratar uno).
          plan.isPublic ? (
            <StatusBadge variant="info">Se ofrece</StatusBadge>
          ) : (
            <StatusBadge variant="pending" title="No aparece en la web: quien no tenga plan tiene que contratar uno">
              Oculto
            </StatusBadge>
          )
        ) : plan.isPublic ? (
          <StatusBadge variant="info">Contratable</StatusBadge>
        ) : (
          <StatusBadge variant="pending" title="No aparece en la web: se asigna como concesión (beta, promociones)">
            Interno
          </StatusBadge>
        )}
      </div>
    ),
  },
  {
    key: 'liveSubscriptions',
    header: 'Suscripciones vigentes',
    bone: '0',
    hideOnMobile: true,
    render: (plan) => plan.liveSubscriptions,
  },
];

export function PlanTable({ plans, loading, onEdit, onHistory }: PlanTableProps) {
  return (
    <DataTable<BillingPlan>
      actionsBone={{ icons: 1, buttons: ['Historial'] }}
      loadingRows={6}
      columns={columns}
      data={plans}
      loading={loading}
      loadingMessage="Cargando planes..."
      emptyMessage="No hay planes"
      keyExtractor={(plan) => plan.code}
      className="plan-table-container"
      actionsHeader="Acciones"
      renderActions={(plan) => (
        <>
          <button className="action-btn edit-btn" onClick={() => onEdit(plan)} title="Editar">
            <IoPencilOutline aria-hidden />
          </button>
          <button className="action-btn history-btn" onClick={() => onHistory(plan)} title="Historial de cambios">
            Historial
          </button>
        </>
      )}
    />
  );
}
