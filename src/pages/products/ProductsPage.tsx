/**
 * Página de Gestión de Productos
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button, ConfirmDialog, Pagination, PageHeader, NotificationBanner, SearchInput } from '../../components/ui';
import { ProductModal } from './components/ProductModal';
import { ProductTable } from './components/ProductTable';
import { ScoreBreakdownModal } from './components/ScoreBreakdownModal';
import { PricesModal } from './components/PricesModal';
import { useProducts } from './hooks/useProducts';
import { AdminOnly } from '../../components/routing/AdminOnly';
import { useCRUDActions } from '../../hooks/useCRUDActions';
import type { Product, ProductAllergen, ProductIngredientVariant, ProductNutritionFact } from './types';
import './ProductsPage.css';

interface ProductFormData {
  name: string;
  brand: string;
  barcode: string;
  categoryId: string;
  registrationName: string;
  registrationCode: string;
  legalName: string;
  servingSizeQuantity: string;
  servingSizeUnit: string;
  allergenData: ProductAllergen[];
  rawIngredients: string;
  fatAlert: boolean;
  saturatedFatAlert: boolean;
  sugarAlert: boolean;
  sodiumAlert: boolean;
  nutritionFactData: Array<{ nutritionFactId: string; value: string; unit: string }>;
  image: string;
  inspected: boolean;
  isReference: boolean;
  source: string;
  isUltraProcessed: boolean;
  alcoholGraduation: string;
  ingredientVariants: ProductIngredientVariant[];
  companyData: Array<{ companyId: string; role: string }>;
}

export function ProductsPage() {
  const {
    products,
    total,
    categories,
    loading,
    error,
    searchTerm,
    filterParentCategory,
    filterCategory,
    filterInspected,
    filterReference,
    filterScore,
    sort,
    setSort,
    currentPage,
    totalPages,
    setSearchTerm,
    setFilterParentCategory,
    setFilterCategory,
    setFilterInspected,
    setFilterReference,
    setFilterScore,
    setCurrentPage,
    setError,
    createProduct,
    updateProduct,
    deleteProduct,
    validateProduct,
    rebuildAllSnapshots,
    calculateScore,
    calculateScoresBulk,
    refetch,
  } = useProducts();

  const crud = useCRUDActions();

  /**
   * El filtro de categoría de la columna maneja los dos niveles en un solo menú, así que
   * codifica el nivel en el valor: `p:<id>` es categoría padre y `c:<id>` subcategoría.
   * Acá se traduce a los dos estados que consume el hook.
   */
  const categoryFilterValue = filterCategory === 'NONE'
    ? 'NONE'
    : filterCategory !== 'ALL'
      ? `c:${filterCategory}`
      : filterParentCategory !== 'ALL'
        ? `p:${filterParentCategory}`
        : 'ALL';

  const applyCategoryFilter = (value: string) => {
    if (value === 'ALL' || value === 'NONE') {
      setFilterParentCategory('ALL');
      setFilterCategory(value);
    } else if (value.startsWith('p:')) {
      setFilterParentCategory(value.slice(2));
      setFilterCategory('ALL');
    } else {
      const categoryId = value.slice(2);
      // El padre se deriva de la subcategoría elegida, para que ambos queden coherentes.
      setFilterParentCategory(categories.find((c) => c.id === categoryId)?.parentCategoryId ?? 'ALL');
      setFilterCategory(categoryId);
    }
    setCurrentPage(1);
  };

  // Actividad manda acá con el código que falta: ?nuevo=<código> abre la carga con el código puesto.
  const [params, setParams] = useSearchParams();
  const newBarcode = params.get('nuevo') ?? '';

  // Modal state
  const [showModal, setShowModal] = useState(newBarcode !== '');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    brand: '',
    barcode: newBarcode,
    categoryId: '',
    registrationName: '',
    registrationCode: '',
    legalName: '',
    servingSizeQuantity: '',
    servingSizeUnit: '',
    allergenData: [],
    rawIngredients: '',
    fatAlert: false,
    saturatedFatAlert: false,
    sugarAlert: false,
    sodiumAlert: false,
    nutritionFactData: [],
    image: '',
    inspected: false,
    isReference: false,
    source: '',
    isUltraProcessed: false,
    alcoholGraduation: '',
    ingredientVariants: [],
    companyData: [],
  });

  // Loading states for actions
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Rebuild snapshots state
  const [isRebuildingSnapshots, setIsRebuildingSnapshots] = useState(false);

  // Bulk score calculation state
  const [showBulkScoreDialog, setShowBulkScoreDialog] = useState(false);
  const [isCalculatingBulk, setIsCalculatingBulk] = useState(false);
  const [bulkScoreProgress, setBulkScoreProgress] = useState<{ offset: number; total: number } | null>(null);

  // Score calculation state
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [pricesProduct, setPricesProduct] = useState<Product | null>(null);
  const [scoreResult, setScoreResult] = useState<any>(null);
  const [scoreProductName, setScoreProductName] = useState('');
  const [scoreProductAlcoholGraduation, setScoreProductAlcoholGraduation] = useState<number | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const openCreateModal = () => {
    setError('');
    setEditingProduct(null);
    setFormData({
      name: '',
      brand: '',
      barcode: '',
      categoryId: '',
      registrationName: '',
      registrationCode: '',
      legalName: '',
      servingSizeQuantity: '',
      servingSizeUnit: '',
      allergenData: [],
      rawIngredients: '',
      fatAlert: false,
      saturatedFatAlert: false,
      sugarAlert: false,
      sodiumAlert: false,
      nutritionFactData: [],
      image: '',
      inspected: false,
      isReference: false,
      source: '',
      isUltraProcessed: false,
      alcoholGraduation: '',
      ingredientVariants: [],
      companyData: [],
    });
    setShowModal(true);
  };

  const openEditModal = (product: Product) => {
    setError('');
    setEditingProduct(product);
    setFormData({
      name: product.name,
      brand: product.brand,
      barcode: product.barcode,
      categoryId: product.categoryId,
      registrationName: product.registrationName || '',
      registrationCode: product.registrationCode || '',
      legalName: product.legalName || '',
      servingSizeQuantity: product.servingSizeQuantity?.toString() || '',
      servingSizeUnit: product.servingSizeUnit || '',
      allergenData: product.allergens || [],
      rawIngredients: product.rawIngredients || '',
      fatAlert: product.fatAlert || false,
      saturatedFatAlert: product.saturatedFatAlert || false,
      sugarAlert: product.sugarAlert || false,
      sodiumAlert: product.sodiumAlert || false,
      nutritionFactData: (product.productNutritionFacts || []).map((nf: ProductNutritionFact) => ({
        nutritionFactId: nf.nutritionFactId,
        value: String(nf.value ?? ''),
        unit: nf.unit || '',
      })),
      image: product.image || '',
      inspected: product.inspected,
      isReference: product.isReference ?? false,
      source: product.source ?? '',
      isUltraProcessed: product.isUltraProcessed ?? false,
      alcoholGraduation: product.alcoholGraduation != null ? String(product.alcoholGraduation) : '',
      ingredientVariants: product.ingredientVariants ?? [],
      companyData: (product.companies || []).map(c => ({ companyId: c.companyId, role: c.role })),
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (newBarcode) setParams({}, { replace: true });
    setShowModal(false);
    setEditingProduct(null);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    // Seguridad (#11): bloquear el guardado de URLs de imagen no-https (el hint rojo del
    // formulario es solo aviso; el enforcement real es este).
    if (formData.image && !/^https:\/\/.+/.test(formData.image)) {
      setError('La URL de la imagen debe comenzar con https:// (no se permite http://).');
      return;
    }
    setIsSaving(true);

    try {
      // Flag reference explícito (checkbox del modal).
      const refFlag = formData.isReference;
      // inspected: solo se toca al crear o cuando CAMBIA el tipo. Reference => no validado;
      // dejar de ser reference (completar) => validado.
      const inspectedPatch =
        !editingProduct || refFlag !== !!editingProduct.isReference
          ? { isInspected: !refFlag }
          : {};

      const payload = {
        name: formData.name,
        brand: formData.brand,
        barcode: formData.barcode,
        categoryId: formData.categoryId,
        registrationName: formData.registrationName,
        registrationCode: formData.registrationCode,
        legalName: formData.legalName,
        servingSizeAmount: formData.servingSizeQuantity ? parseFloat(formData.servingSizeQuantity) : undefined,
        servingSizeUnit: formData.servingSizeUnit,
        allergenData: editingProduct
          ? formData.allergenData
          : formData.allergenData.length > 0
            ? formData.allergenData
            : undefined,
        rawIngredients: formData.rawIngredients || undefined,
        isFatAlert: formData.fatAlert,
        isSaturatedFatAlert: formData.saturatedFatAlert,
        isSugarAlert: formData.sugarAlert,
        isSodiumAlert: formData.sodiumAlert,
        isUltraProcessed: formData.isUltraProcessed,
        alcoholGraduation: formData.alcoholGraduation ? parseFloat(formData.alcoholGraduation) : null,
        nutritionFactData: formData.nutritionFactData.length > 0
          ? formData.nutritionFactData
              .filter(nf => nf.nutritionFactId && nf.value)
              .map(nf => ({ nutritionFactId: nf.nutritionFactId, value: parseFloat(nf.value), unit: nf.unit }))
          : undefined,
        image: formData.image,
        ingredientVariantData: formData.ingredientVariants.length > 0 ? formData.ingredientVariants : undefined,
        companyData: formData.companyData.length > 0 ? formData.companyData : undefined,
        isReference: refFlag,
        source: formData.source || null,
        ...inspectedPatch,
      };

      if (editingProduct) {
        const wasRef = !!editingProduct.isReference;
        await updateProduct(editingProduct.id, payload);
        crud.showSuccess(
          wasRef && !refFlag
            ? '✅ Producto completado y validado (ya no es reference)'
            : !wasRef && refFlag
              ? '✅ Producto marcado como reference'
              : '✅ Producto actualizado exitosamente',
        );
      } else {
        await createProduct(payload);
        crud.showSuccess('✅ Producto creado exitosamente');
      }

      closeModal();
    } catch (err: any) {
      if (import.meta.env.DEV) console.error('Error al guardar producto:', err);
      setError(err.response?.data?.message || 'Error al guardar producto');
    } finally {
      setIsSaving(false);
    }
  };

  const handleFormChange = (data: Partial<ProductFormData>) => {
    setFormData(prev => ({ ...prev, ...data }));
  };

  const handleDelete = async () => {
    if (!crud.deletingId) return;
    setIsDeleting(true);

    try {
      await deleteProduct(crud.deletingId);
      crud.completeDelete();
      crud.showSuccess('✅ Producto eliminado exitosamente');
    } catch (err: any) {
      if (import.meta.env.DEV) console.error('Error al eliminar producto:', err);
      setError(err.response?.data?.message || 'Error al eliminar producto');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleValidationFromModal = async (id: string, currentState: boolean) => {
    crud.setIsValidating(true);
    try {
      await validateProduct(id, !currentState);
      // Update the editingProduct in-place so the modal reflects the new state
      setEditingProduct(prev => prev ? { ...prev, inspected: !currentState } : null);
      crud.showSuccess(`✅ Producto ${!currentState ? 'validado' : 'marcado como no validado'} exitosamente`);
    } catch (err: any) {
      if (import.meta.env.DEV) console.error('Error al cambiar estado de validación:', err);
      setError(err.response?.data?.message || 'Error al cambiar estado de validación');
    } finally {
      crud.setIsValidating(false);
    }
  };

  const handleValidationChange = async () => {
    if (!crud.validatingItem) return;

    const newState = !crud.validatingItem.currentState;
    crud.setIsValidating(true);
    try {
      await validateProduct(crud.validatingItem.id, newState);
      crud.completeValidation();
      crud.showSuccess(`✅ Producto ${newState ? 'validado' : 'marcado como no validado'} exitosamente`);
    } catch (err: any) {
      if (import.meta.env.DEV) console.error('Error al cambiar estado de validación:', err);
      setError(err.response?.data?.message || 'Error al cambiar estado de validación');
    } finally {
      crud.setIsValidating(false);
    }
  };

  const handleRebuildSnapshots = async () => {
    setIsRebuildingSnapshots(true);
    setError('');
    try {
      const result = await rebuildAllSnapshots();
      crud.showSuccess(`✅ Snapshots reconstruidos exitosamente (${result.rebuilt} productos)`, 50000);
    } catch (err: any) {
      if (import.meta.env.DEV) console.error('Error al reconstruir snapshots:', err);
      setError(err.response?.data?.message || 'Error al reconstruir snapshots');
    } finally {
      setIsRebuildingSnapshots(false);
    }
  };

  const handleBulkScore = async (mode: 'all' | 'outdated') => {
    setShowBulkScoreDialog(false);
    setIsCalculatingBulk(true);
    setError('');
    setBulkScoreProgress(null);

    const startedAt = performance.now();
    let totalCalculated = 0;
    let totalSkipped = 0;
    let totalErrors = 0;
    let offset = 0;
    const MAX_RETRIES_PER_PAGE = 3;

    try {
      // El catálogo (25k+ productos) no entra en un solo request (Lambda/API Gateway
      // cortan a los 29s): se pide de a páginas, avanzando con el offset devuelto,
      // hasta que el backend informa done=true.
      while (true) {
        const previousOffset = offset;

        // Cada página es idempotente (recalcular un producto ya actualizado no hace
        // daño), así que ante un error de red/timeout puntual reintentamos desde el
        // mismo offset en vez de abortar todo el proceso.
        let page: Awaited<ReturnType<typeof calculateScoresBulk>> | undefined;
        let lastError: any = null;
        for (let attempt = 1; attempt <= MAX_RETRIES_PER_PAGE; attempt++) {
          try {
            page = await calculateScoresBulk(mode, offset);
            lastError = null;
            break;
          } catch (err) {
            lastError = err;
            if (attempt < MAX_RETRIES_PER_PAGE) {
              await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
            }
          }
        }
        if (!page) throw lastError ?? new Error('No se pudo calcular esta página de puntajes.');

        totalCalculated += page.calculated;
        totalSkipped += page.skipped;
        totalErrors += page.errors;
        offset = page.offset;
        setBulkScoreProgress({ offset: page.offset, total: page.total });

        if (page.done) break;
        // Salvaguarda: si una página no avanza el offset (ej. la propia consulta
        // tardó más que el presupuesto de tiempo del backend), cortar en vez de
        // quedar en un loop infinito.
        if (page.offset <= previousOffset) {
          throw new Error(`El cálculo no avanzó (offset se quedó en ${page.offset}/${page.total}). Reintentá desde el panel.`);
        }
      }

      await refetch();

      const elapsedSeconds = ((performance.now() - startedAt) / 1000).toFixed(1);
      console.log(`✅ [Calcular Puntajes] mode=${mode} calculated=${totalCalculated} skipped=${totalSkipped} errors=${totalErrors} tiempo=${elapsedSeconds}s`);
      crud.showSuccess(
        `✅ Puntajes calculados: ${totalCalculated} calculados, ${totalSkipped} omitidos, ${totalErrors} errores (${elapsedSeconds}s)`,
        10000
      );
    } catch (err: any) {
      if (import.meta.env.DEV) console.error('Error al calcular puntajes en lote:', err);
      setError(err.response?.data?.message || 'Error al calcular puntajes en lote');
    } finally {
      // No limpiamos bulkScoreProgress acá: si lo hiciéramos, la barra desaparecería
      // en el mismo instante en que termina, sin que llegue a verse en 100%. Queda
      // visible con el último estado hasta el próximo click en "Calcular Puntajes"
      // (que la reinicia a null antes de arrancar el loop).
      setIsCalculatingBulk(false);
    }
  };

  const handleCalculateScore = async (product: Product) => {
    setIsCalculating(true);
    setScoreProductName(product.name);
    setScoreProductAlcoholGraduation(product.alcoholGraduation ?? null);
    setError('');

    try {
      const result = await calculateScore(product.id);
      setScoreResult(result);
      setShowScoreModal(true);
    } catch (err: any) {
      if (import.meta.env.DEV) console.error('Error al calcular puntaje:', err);
      setError(err.response?.data?.message || 'Error al calcular puntaje');
    } finally {
      setIsCalculating(false);
    }
  };

  return (
    <AdminLayout className="page-products">
        {/* Sin descripción: el título y todo lo demás comparten una sola línea. */}
        <PageHeader
          title="Productos"
          actions={
            <div className="header-actions">
              {/* Mismas clases que usa PageHeader para su contador. */}
              <div className="header-count">
                <span className="count-number">{total}</span>
                <span className="count-label">{total === 1 ? 'producto' : 'productos'}</span>
              </div>

              <div className="header-search">
                <SearchInput
                  value={searchTerm}
                  onChange={setSearchTerm}
                  placeholder="Buscar por nombre, marca o código..."
                />
              </div>

              {/* Procesos masivos: tocan el catálogo entero, solo admin. */}
              <AdminOnly>
                <Button
                  variant="outline"
                  onClick={handleRebuildSnapshots}
                  loading={isRebuildingSnapshots}
                >
                  Snapshots
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowBulkScoreDialog(true)}
                  loading={isCalculatingBulk}
                >
                  Puntajes
                </Button>
              </AdminOnly>
              {/* Sin repetir "Producto": ya está en el título de la página. */}
              <Button variant="primary" onClick={openCreateModal}>
                + Agregar
              </Button>
            </div>
          }
        />

        {/* Barra de progreso del recálculo masivo. Se muestra mientras corre Y se
            queda visible al terminar (con el estado final en 100%) hasta el próximo
            click en "Calcular Puntajes" — si dependiera de isCalculatingBulk,
            desaparecería en el mismo instante en que termina sin llegar a verse. */}
        {bulkScoreProgress && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 13, color: '#555' }}>
              <span>{isCalculatingBulk ? 'Calculando puntajes…' : 'Último cálculo'}</span>
              <span>
                {bulkScoreProgress.offset.toLocaleString('es-UY')} / {bulkScoreProgress.total.toLocaleString('es-UY')}
                {' '}({Math.min(100, Math.round((bulkScoreProgress.offset / Math.max(1, bulkScoreProgress.total)) * 100))}%)
              </span>
            </div>
            <div style={{ width: '100%', height: 8, borderRadius: 4, background: '#e0e0e0', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.min(100, (bulkScoreProgress.offset / Math.max(1, bulkScoreProgress.total)) * 100)}%`,
                  height: '100%',
                  background: '#388E3C',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        )}

        {/* Success Message */}
        <NotificationBanner type="success" message={crud.successMessage} />

        {/* Error Message */}
        {!showModal && <NotificationBanner type="error" message={error} />}

        {/* Sin barra de filtros: tipo, categoría y validado se filtran desde el embudo
            de su propia columna. */}

        {/* Table */}
        <ProductTable
          products={products}
          categories={categories}
          loading={loading || isCalculating}
          onEdit={openEditModal}
          onDelete={crud.requestDelete}
          onCalculateScore={handleCalculateScore}
          onShowPrices={setPricesProduct}
          onValidationChange={crud.requestValidation}
          validatingId={crud.isValidating ? crud.validatingItem?.id ?? null : null}
          sort={sort}
          // Al cambiar el orden se vuelve a la página 1: seguir en la 5 con otro orden
          // muestra un tramo arbitrario de la lista.
          onSortChange={(next) => { setSort(next); setCurrentPage(1); }}
          filterInspected={filterInspected}
          // Idem al filtrar: la página 5 puede no existir con menos resultados.
          onFilterInspectedChange={(next) => { setFilterInspected(next); setCurrentPage(1); }}
          filterReference={filterReference}
          onFilterReferenceChange={(next) => { setFilterReference(next); setCurrentPage(1); }}
          filterScore={filterScore}
          onFilterScoreChange={(next) => { setFilterScore(next); setCurrentPage(1); }}
          filterCategoryValue={categoryFilterValue}
          onFilterCategoryValueChange={applyCategoryFilter}
        />

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />

        {/* Modal */}
        <ProductModal
          show={showModal}
          editingProduct={editingProduct}
          formData={formData}
          categories={categories}
          error={error}
          loading={isSaving}
          isValidating={crud.isValidating}
          onClose={closeModal}
          onSubmit={handleSubmit}
          onChange={handleFormChange}
          onValidate={handleValidationFromModal}
        />

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          show={crud.showDeleteConfirm}
          title="Confirmar eliminación"
          message="¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede deshacer."
          loading={isDeleting}
          onConfirm={handleDelete}
          onCancel={crud.cancelDelete}
        />

        {/* Validation Confirmation Dialog */}
        <ConfirmDialog
          show={crud.showValidateConfirm}
          title={crud.validatingItem?.currentState ? "Marcar como no validado" : "Validar producto"}
          message={
            crud.validatingItem?.currentState
              ? "¿Estás seguro de que deseas marcar este producto como no validado?"
              : "¿Estás seguro de que deseas validar este producto?"
          }
          loading={crud.isValidating}
          onConfirm={handleValidationChange}
          onCancel={crud.cancelValidation}
        />

        {/* Bulk Score Calculation Dialog */}
        {showBulkScoreDialog && (
          <div className="modal-overlay" onClick={() => setShowBulkScoreDialog(false)}>
            <div className="confirm-dialog bulk-score-dialog" onClick={(e) => e.stopPropagation()}>
              <div className="confirm-header">
                <h3>Calcular Puntajes</h3>
              </div>
              <div className="confirm-body">
                <p>Seleccioná qué productos recalcular:</p>
              </div>
              <div className="bulk-score-actions">
                <Button className="bulk-score-btn" variant="outline" onClick={() => setShowBulkScoreDialog(false)}>
                  Cancelar
                </Button>
                <Button className="bulk-score-btn" variant="primary" onClick={() => handleBulkScore('outdated')}>
                  Solo desactualizados
                </Button>
                <Button className="bulk-score-btn" variant="primary" onClick={() => handleBulkScore('all')}>
                  Todos los productos
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Score Breakdown Modal */}
        <ScoreBreakdownModal
          show={showScoreModal}
          productName={scoreProductName}
          result={scoreResult}
          alcoholGraduation={scoreProductAlcoholGraduation}
          onClose={() => { setShowScoreModal(false); setScoreResult(null); }}
        />

        <PricesModal
          show={!!pricesProduct}
          productId={pricesProduct?.id ?? null}
          productName={pricesProduct?.name ?? ''}
          onClose={() => setPricesProduct(null)}
        />
    </AdminLayout>
  );
}
