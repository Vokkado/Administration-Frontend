/**
 * App Principal - Panel de Administración Vokkado
 */
import { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { ProtectedRoute } from './components/routing/ProtectedRoute';
import { PageErrorBoundary, PageLoading } from './components/routing/PageFallback';
import { lazyPage } from './utils/lazyPage';
import { ADMIN_ONLY_ROLES, CATALOG_ROLES, PANEL_ROLES } from './modules/auth/types';
import { LoginPage } from './pages/auth/LoginPage';
import { RequestAccessPage } from './pages/auth/RequestAccessPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { AccessPage } from './pages/auth/AccessPage';

// Importar configuración de Amplify
import './config/amplify';

// Lazy-loaded pages
const DashboardPage = lazyPage(() => import('./pages/dashboard/DashboardPage'), 'DashboardPage');
const RestrictionPage = lazyPage(() => import('./pages/restriction/RestrictionPage'), 'RestrictionPage');
const ProductsPage = lazyPage(() => import('./pages/products/ProductsPage'), 'ProductsPage');
const ValidationListPage = lazyPage(() => import('./pages/validation/ValidationListPage'), 'ValidationListPage');
const ValidationWizardPage = lazyPage(() => import('./pages/validation/ValidationWizardPage'), 'ValidationWizardPage');
const EnrichmentPage = lazyPage(() => import('./pages/enrichment/EnrichmentPage'), 'EnrichmentPage');
const CategoriesPage = lazyPage(() => import('./pages/categories/CategoriesPage'), 'CategoriesPage');
const IngredientsPage = lazyPage(() => import('./pages/ingredients/IngredientsPage'), 'IngredientsPage');
const NutritionFactPage = lazyPage(() => import('./pages/nutrition_facts/NutritionFactPage'), 'NutritionFactPage');
const GoalsPage = lazyPage(() => import('./pages/goals/GoalsPage'), 'GoalsPage');
const UsersPage = lazyPage(() => import('./pages/users/UsersPage'), 'UsersPage');
const ReportsPage = lazyPage(() => import('./pages/reports/ReportsPage'), 'ReportsPage');
const ReportDetailPage = lazyPage(() => import('./pages/reports/ReportDetailPage'), 'ReportDetailPage');
const BillingPlansPage = lazyPage(() => import('./pages/billing-plans/BillingPlansPage'), 'BillingPlansPage');
const NutritionistsPage = lazyPage(() => import('./pages/nutritionists/NutritionistsPage'), 'NutritionistsPage');
const ScorePage = lazyPage(() => import('./pages/score/ScorePage'), 'ScorePage');
const FaqsPage = lazyPage(() => import('./pages/faqs/FaqsPage'), 'FaqsPage');
const AllergensPage = lazyPage(() => import('./pages/allergens/AllergensPage'), 'AllergensPage');
const SealsPage = lazyPage(() => import('./pages/seals/SealsPage'), 'SealsPage');
const AgenticValidatorPage = lazyPage(() => import('./pages/agentic/AgenticValidatorPage'), 'AgenticValidatorPage');
const CompaniesPage = lazyPage(() => import('./pages/companies/CompaniesPage'), 'CompaniesPage');
const AttributesPage = lazyPage(() => import('./pages/attributes/AttributesPage'), 'AttributesPage');
const TagsPage = lazyPage(() => import('./pages/tags/TagsPage'), 'TagsPage');
const NotificationsPage = lazyPage(() => import('./pages/notifications/NotificationsPage'), 'NotificationsPage');
const ProductStatisticsPage = lazyPage(() => import('./pages/statistics/ProductStatisticsPage'), 'ProductStatisticsPage');
const UserStatisticsPage = lazyPage(() => import('./pages/statistics/UserStatisticsPage'), 'UserStatisticsPage');
const NutriActivityPage = lazyPage(() => import('./pages/nutri-activity/NutriActivityPage'), 'NutriActivityPage');
const ActivityPage = lazyPage(() => import('./pages/statistics/ActivityPage'), 'ActivityPage');
const BadgesPage = lazyPage(() => import('./pages/statistics/BadgesPage'), 'BadgesPage');
const LegalPage = lazyPage(() => import('./pages/legal/LegalPage'), 'LegalPage');
const AppVersionsPage = lazyPage(() => import('./pages/app-versions/AppVersionsPage'), 'AppVersionsPage');
const SessionsPage = lazyPage(() => import('./pages/sessions/SessionsPage'), 'SessionsPage');
const SecurityPage = lazyPage(() => import('./pages/security/SecurityPage'), 'SecurityPage');
const AccessRequestsPage = lazyPage(() => import('./pages/access-requests/AccessRequestsPage'), 'AccessRequestsPage');
const ProfessionalVerificationsPage = lazyPage(() => import('./pages/professional-verifications/ProfessionalVerificationsPage'), 'ProfessionalVerificationsPage');

function App() {
  return (
    <BrowserRouter>
      <PageErrorBoundary>
      <AuthProvider>
        {/* Avisos (toast) de todo el admin: siguen visibles al cambiar de pantalla. */}
        <ToastProvider>
        <Suspense fallback={<PageLoading />}>
          <Routes>
            {/* Rutas públicas de autenticación */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/request-access" element={<RequestAccessPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Con sesión pero sin rol: estado de la solicitud de acceso */}
            <Route path="/access" element={<AccessPage />} />

            {/* Rutas Protegidas */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute roles={PANEL_ROLES}>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/restrictions"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <RestrictionPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/products"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <ProductsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/validation"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <ValidationListPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/validation/:id"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <ValidationWizardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/enrichment"
              element={
                <ProtectedRoute>
                  <EnrichmentPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/categories"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <CategoriesPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/ingredients"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <IngredientsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/nutrition-facts"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <NutritionFactPage />
                </ProtectedRoute>
              }
            />

            {/* Metas: admin y editor de catálogo ven y ajustan; activar / desactivar es solo admin. */}
            <Route
              path="/goals"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <GoalsPage />
                </ProtectedRoute>
              }
            />

            {/* Puntaje: familias (máximo y justificación) y productos con puntaje aproximado. Las fotos de tabla que
                mandan los usuarios se ven en el asistente de validación de cada producto. */}
            <Route
              path="/score"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <ScorePage />
                </ProtectedRoute>
              }
            />
            <Route path="/score-families" element={<Navigate to="/score" replace />} />
            <Route path="/score-photos" element={<Navigate to="/validation?filtro=fotos-tabla" replace />} />

            <Route
              path="/users"
              element={
                <ProtectedRoute>
                  <UsersPage />
                </ProtectedRoute>
              }
            />

<Route
              path="/reports"
              element={
                <ProtectedRoute>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/reports/:id"
              element={
                <ProtectedRoute>
                  <ReportDetailPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/access-requests"
              element={
                <ProtectedRoute>
                  <AccessRequestsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/security"
              element={
                <ProtectedRoute>
                  <SecurityPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/professional-verifications"
              element={
                <ProtectedRoute>
                  <ProfessionalVerificationsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/billing-plans"
              element={
                <ProtectedRoute>
                  <BillingPlansPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/nutri/activity"
              element={
                <ProtectedRoute>
                  <NutriActivityPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/nutritionists"
              element={
                <ProtectedRoute>
                  <NutritionistsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/faqs"
              element={
                <ProtectedRoute>
                  <FaqsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/allergens"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <AllergensPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/agentic"
              element={
                <ProtectedRoute roles={ADMIN_ONLY_ROLES}>
                  <AgenticValidatorPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/seals"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <SealsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/companies"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <CompaniesPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/attributes"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <AttributesPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tags"
              element={
                <ProtectedRoute roles={CATALOG_ROLES}>
                  <TagsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/statistics/activity"
              element={
                <ProtectedRoute>
                  <ActivityPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/statistics/products"
              element={
                <ProtectedRoute>
                  <ProductStatisticsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/statistics/users"
              element={
                <ProtectedRoute>
                  <UserStatisticsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/statistics/badges"
              element={
                <ProtectedRoute>
                  <BadgesPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/legal"
              element={
                <ProtectedRoute>
                  <LegalPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/app-versions"
              element={
                <ProtectedRoute>
                  <AppVersionsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/sessions"
              element={
                // Sus propias sesiones: cualquier usuario del panel (no solo admin).
                <ProtectedRoute roles={PANEL_ROLES}>
                  <SessionsPage />
                </ProtectedRoute>
              }
            />

            {/* Redirección por defecto */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* 404 */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
        </ToastProvider>
      </AuthProvider>
      </PageErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
