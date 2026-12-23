import { useState } from 'react';
import { DataTable, NotificationBanner, StatusBadge } from '../../../components/ui';
import type { DataTableColumn } from '../../../components/ui';
import { useCoupons } from '../hooks/useCoupons';
import type { BillingConfig, BillingPlan, Coupon } from '../types';
import { formatDate } from './accessFormat';
import { CouponDetailModal } from './CouponDetailModal';
import { CouponModal } from './CouponModal';
import { couponCapacity, couponState, couponTerms, planNames } from './couponFormat';

interface CouponsTabProps {
  plans: BillingPlan[];
  billingConfig: BillingConfig | null;
  /** El alta se abre con "+ Nuevo cupón", que está en el encabezado de la página como "+ Nuevo plan". */
  creating: boolean;
  onCloseCreate: () => void;
}

/** Pestaña "Cupones" de Planes: los cupones de descuento, crearlos y ver cada uno. */
export function CouponsTab({ plans, billingConfig, creating, onCloseCreate }: CouponsTabProps) {
  const { coupons, loading, error, createCoupon, updateCoupon, addCodes, fetchDetail } = useCoupons();
  const [viewing, setViewing] = useState<Coupon | null>(null);

  const columns: DataTableColumn<Coupon>[] = [
    {
      key: 'name',
      header: 'Cupón',
      bone: { title: 'Lanzamiento', note: 'LANZAMIENTO' },
      render: (c) => (
        <div className="plan-cell">
          <span className="plan-name">{c.name}</span>
          <span className="plan-code">
            {c.codeMode === 'shared' ? (c.firstCode ?? '') : `${c.codes ?? 0} códigos únicos`}
            {c.codeMode === 'shared' && c.maxRedemptions === 1 ? ' · un solo uso' : ''}
          </span>
        </div>
      ),
    },
    { key: 'terms', header: 'Descuento', bone: '20 % por 3 meses', render: (c) => couponTerms(c) },
    { key: 'plans', header: 'Planes', bone: 'Starter, Pro', hideOnMobile: true, render: (c) => planNames(c.planCodes, plans) },
    {
      key: 'uses',
      header: 'Usos',
      bone: '3 de 50',
      render: (c) => {
        const capacity = couponCapacity(c);
        return `${c.redemptions ?? 0}${capacity !== null ? ` / ${capacity}` : ''}`;
      },
    },
    {
      key: 'state',
      header: 'Estado',
      bone: { badge: 'Activo' },
      render: (c) => {
        const s = couponState(c);
        return (
          <div className="plan-badges">
            <StatusBadge variant={s.variant}>{s.label}</StatusBadge>
            {c.validUntil && s.variant === 'active' && <span className="plan-code">hasta el {formatDate(c.validUntil)}</span>}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <NotificationBanner type="error" message={error} />
      <DataTable<Coupon>
        actionsBone={{ buttons: ['Ver usos'] }}
        loadingRows={4}
        columns={columns}
        data={coupons}
        loading={loading}
        loadingMessage="Cargando cupones..."
        emptyMessage="Todavía no hay cupones"
        emptyDescription="Creá el primero con + Nuevo cupón."
        keyExtractor={(c) => c.id}
        className="plan-table-container"
        actionsHeader="Acciones"
        renderActions={(c) => (
          <button className="action-btn history-btn" onClick={() => setViewing(c)}>
            Ver
          </button>
        )}
      />
      <CouponModal show={creating} plans={plans} billingConfig={billingConfig} onClose={onCloseCreate} onCreate={createCoupon} />
      <CouponDetailModal
        coupon={viewing}
        plans={plans}
        fetchDetail={fetchDetail}
        onUpdate={updateCoupon}
        onAddCodes={addCodes}
        onClose={() => setViewing(null)}
      />
    </>
  );
}
