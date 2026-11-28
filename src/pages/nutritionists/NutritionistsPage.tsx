import { NotificationBanner, PageHeader } from '../../components/ui';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { NutritionistsTab } from '../billing-plans/components/NutritionistsTab';
import { usePlans } from '../billing-plans/hooks/usePlans';
// Los estilos de la tabla, los filtros y el modal de accesos son los de Planes (de donde salió esta página).
import '../billing-plans/BillingPlansPage.css';

/**
 * Nutricionistas (tarjeta propia en Vokkado Nutri, antes una pestaña de Planes): qué plan rige para cada
 * uno, de dónde sale (pago, acceso de Vokkado o Free) y la gestión de sus accesos sin costo.
 */
export function NutritionistsPage() {
  const { plans, error } = usePlans();

  return (
    <AdminLayout className="page-billing-plans page-nutritionists">
      <PageHeader
        title="Nutricionistas"
        description="Qué plan rige para cada nutricionista y de dónde sale (pago, acceso de Vokkado o Free). Desde acá se dan y se quitan los accesos sin costo."
      />
      <NotificationBanner type="error" message={error} />
      <NutritionistsTab plans={plans} />
    </AdminLayout>
  );
}
