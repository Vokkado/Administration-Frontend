/**
 * Modal para Crear/Editar Productos (Orchestrator)
 */
import { IoClose } from 'react-icons/io5';
import { useState, useEffect } from 'react';
import { Button } from '../../../components/ui';
import { useBodyScrollLock } from '../../../components/ui/useBodyScrollLock';
import { apiService } from '../../../services/api.service';
import type { Product, AllergenPresence } from '../types';
import {
  ProductBasicInfoSection,
  ProductSourceImagesSection,
  ProductAllergensSection,
  ProductRegistrationSection,
  ProductCompaniesSection,
  ProductNutritionSection,
  ProductIngredientsSection,
  ProductTagsSection,
} from './product-modal';
import type {
  ProductFormData,
  Category,
  Allergen,
  Company,
  IngredientVariant,
  NutritionFactOption,
} from './product-modal';

interface ProductModalProps {
  show: boolean;
  editingProduct: Product | null;
  formData: ProductFormData;
  categories: Category[];
  error?: string;
  loading?: boolean;
  isValidating?: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onChange: (data: Partial<ProductFormData>) => void;
  onValidate?: (id: string, currentState: boolean) => void;
}

type TabId = 'basic' | 'registration' | 'manufacturer' | 'nutrition' | 'ingredients' | 'allergens' | 'tags' | 'origen';

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'basic', label: 'Información Básica' },
  { id: 'registration', label: 'Registro y Legal' },
  { id: 'manufacturer', label: 'Fabricante y Distribución' },
  { id: 'nutrition', label: 'Información Nutricional' },
  { id: 'ingredients', label: 'Ingredientes' },
  { id: 'allergens', label: 'Alérgenos' },
  // Necesita el producto ya creado (los tags se guardan al momento): solo al editar.
  { id: 'tags', label: 'Tags' },
  { id: 'origen', label: 'Origen' },
];

const SOURCE_OPTIONS = ['', 'pos', 'eldorado', 'disco', 'tiendainglesa', 'manual'];

export function ProductModal({
  show,
  editingProduct,
  formData,
  categories,
  error,
  loading = false,
  isValidating = false,
  onClose,
  onSubmit,
  onChange,
  onValidate,
}: ProductModalProps) {
  const [activeTab, setActiveTab] = useState<TabId>('basic');
  // Categorías creadas desde la sugerencia de la IA (pestaña Tags), hasta que se recargue la lista.
  const [createdCategories, setCreatedCategories] = useState<Category[]>([]);
  const allCategories = [...categories, ...createdCategories.filter((c) => !categories.some((x) => x.id === c.id))];
  const tabs = TABS.filter((t) => t.id !== 'tags' || !!editingProduct);

  // Ingredient variants
  const [ingredientVariants, setIngredientVariants] = useState<IngredientVariant[]>([]);
  const [loadingIngredients, setLoadingIngredients] = useState(false);
  const [selectedIngredients, setSelectedIngredients] = useState<Set<string>>(new Set());
  const [ingredientPositions, setIngredientPositions] = useState<Record<string, number>>({});

  // Allergens
  const [allAllergens, setAllAllergens] = useState<Allergen[]>([]);
  const [loadingAllergens, setLoadingAllergens] = useState(false);

  // Companies
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState({
    manufacturer: '',
    distributor: '',
    importer: '',
  });

  // Nutrition facts
  const [allNutritionFacts, setAllNutritionFacts] = useState<NutritionFactOption[]>([]);
  const [loadingNutritionFacts, setLoadingNutritionFacts] = useState(false);

  // Bloquea el scroll de fondo. El contador compartido evita que un modal anidado
  // (crear variante, ingrediente o alérgeno) libere el candado al cerrarse.
  useBodyScrollLock(show);

  // ── Load data when modal opens ──
  useEffect(() => {
    if (!show) return;
    loadIngredientVariants();
    loadAllergens();
    loadCompanies();
    loadNutritionFacts();

    if (formData.ingredientVariants && formData.ingredientVariants.length > 0) {
      const normalizedIds = formData.ingredientVariants
        .map((variant: any) => (typeof variant === 'string' ? variant : (variant.ingredientVariantId ?? variant.id)))
        .filter((id: any) => !!id)
        .map((id: any) => String(id));
      setSelectedIngredients(new Set(normalizedIds));

      const positions: Record<string, number> = {};
      formData.ingredientVariants.forEach((variant: any, index: number) => {
        const id = typeof variant === 'string' ? variant : (variant.ingredientVariantId ?? variant.id);
        if (id) positions[String(id)] = variant.position ?? (index + 1);
      });
      setIngredientPositions(positions);
    } else {
      setSelectedIngredients(new Set());
      setIngredientPositions({});
    }
  }, [show]);

  // Pre-select companies from editing product
  useEffect(() => {
    if (!show || companies.length === 0) return;
    if (editingProduct?.companies?.length) {
      const sel: Record<string, string> = { manufacturer: '', distributor: '', importer: '' };
      for (const pc of editingProduct.companies) {
        const role = pc.role.toLowerCase() as 'manufacturer' | 'distributor' | 'importer';
        if (role in sel) sel[role] = pc.companyId;
      }
      setSelectedCompanyIds(sel as any);
    } else {
      setSelectedCompanyIds({ manufacturer: '', distributor: '', importer: '' });
    }
  }, [show, companies, editingProduct]);

  // ── Data loaders ──
  const loadIngredientVariants = async () => {
    setLoadingIngredients(true);
    try {
      const response = await apiService.get<any>('/ingredient-variants');
      const data = response?.data?.data || response?.data || response;
      setIngredientVariants(Array.isArray(data) ? data : []);
    } catch (err) {
      if (import.meta.env.DEV) console.error('Error loading ingredient variants:', err);
    } finally {
      setLoadingIngredients(false);
    }
  };

  const loadAllergens = async () => {
    setLoadingAllergens(true);
    try {
      const response = await apiService.get<any>('/allergens');
      const data = response?.data?.data || response?.data || response;
      setAllAllergens(Array.isArray(data) ? data : []);
    } catch (err) {
      if (import.meta.env.DEV) console.error('Error loading allergens:', err);
    } finally {
      setLoadingAllergens(false);
    }
  };

  const loadCompanies = async () => {
    setLoadingCompanies(true);
    try {
      const response = await apiService.get<any>('/companies');
      const data = response?.data?.data || response?.data || response;
      setCompanies(Array.isArray(data) ? data : []);
    } catch (err) {
      if (import.meta.env.DEV) console.error('Error loading companies:', err);
    } finally {
      setLoadingCompanies(false);
    }
  };

  const loadNutritionFacts = async () => {
    setLoadingNutritionFacts(true);
    try {
      const response = await apiService.get<any>('/nutrition-facts');
      const data = response?.data?.data || response?.data || response;
      setAllNutritionFacts(
        Array.isArray(data)
          ? data.map((nf: any) => ({ id: nf.id, name: nf.name, baseUnit: nf.baseUnit || 'g', isBeneficial: nf.isBeneficial || false }))
          : []
      );
    } catch (err) {
      if (import.meta.env.DEV) console.error('Error loading nutrition facts:', err);
    } finally {
      setLoadingNutritionFacts(false);
    }
  };

  // ── Nutrition fact handlers ──
  const handleAddNutritionFact = () => {
    const current = formData.nutritionFactData || [];
    onChange({ nutritionFactData: [...current, { nutritionFactId: '', value: '', unit: '' }] });
  };

  const handleRemoveNutritionFact = (index: number) => {
    const current = formData.nutritionFactData || [];
    onChange({ nutritionFactData: current.filter((_, i) => i !== index) });
  };

  const handleNutritionFactChange = (index: number, field: 'nutritionFactId' | 'value' | 'unit', val: string) => {
    const current = [...(formData.nutritionFactData || [])];
    current[index] = { ...current[index], [field]: val };
    if (field === 'nutritionFactId' && val) {
      const selected = allNutritionFacts.find(nf => nf.id === val);
      if (selected && !current[index].unit) current[index].unit = selected.baseUnit;
    }
    onChange({ nutritionFactData: current });
  };

  // ── Ingredient handlers ──
  /** Guarda el orden dado como posiciones 1..N, sin huecos ni repetidos. */
  const commitIngredientOrder = (orderedIds: string[]) => {
    const newPositions: Record<string, number> = {};
    orderedIds.forEach((id, index) => { newPositions[id] = index + 1; });
    setSelectedIngredients(new Set(orderedIds));
    setIngredientPositions(newPositions);
    onChange({
      ingredientVariants: orderedIds.map(id => ({ ingredientVariantId: id, position: newPositions[id] })),
    });
  };

  /** Ids elegidos en su orden actual (por posición; los que no tienen número, al final). */
  const currentIngredientOrder = () =>
    Array.from(selectedIngredients).sort(
      (a, b) => (ingredientPositions[a] ?? Infinity) - (ingredientPositions[b] ?? Infinity),
    );

  const handleIngredientToggle = (variantId: string) => {
    const id = String(variantId);
    const order = currentIngredientOrder();
    commitIngredientOrder(order.includes(id) ? order.filter(x => x !== id) : [...order, id]);
  };

  /** Cambia una variante por otra conservando su posición. */
  const handleIngredientReplace = (oldId: string, newId: string) => {
    const order = currentIngredientOrder();
    if (order.includes(newId)) return;
    commitIngredientOrder(order.map(id => (id === oldId ? newId : id)));
  };

  /**
   * Recibe el nuevo orden de la lista visible. Si hay elegidas que todavía no están en el
   * catálogo cargado (no se muestran), se conservan al final en su orden previo.
   */
  const handleIngredientsReorder = (orderedIds: string[]) => {
    const visible = new Set(orderedIds);
    const hidden = currentIngredientOrder().filter(id => !visible.has(id));
    commitIngredientOrder([...orderedIds, ...hidden]);
  };

  // ── Allergen handlers ──
  const handleAllergenToggle = (allergenId: string, allergenName: string) => {
    const current = formData.allergenData || [];
    const exists = current.find(a => a.allergenId === allergenId);
    if (exists) {
      onChange({ allergenData: current.filter(a => a.allergenId !== allergenId) });
    } else {
      onChange({ allergenData: [...current, { allergenId, name: allergenName, presence: 'CONTAINS' }] });
    }
  };

  const handleAllergenPresenceChange = (allergenId: string, presence: AllergenPresence) => {
    const current = formData.allergenData || [];
    onChange({ allergenData: current.map(a => (a.allergenId === allergenId ? { ...a, presence } : a)) });
  };

  // ── Company handler ──
  const handleCompanySelect = (role: 'manufacturer' | 'distributor' | 'importer', companyId: string) => {
    const newIds = { ...selectedCompanyIds, [role]: companyId };
    setSelectedCompanyIds(newIds);
    const companyData: Array<{ companyId: string; role: string }> = [];
    if (newIds.manufacturer) companyData.push({ companyId: newIds.manufacturer, role: 'MANUFACTURER' });
    if (newIds.distributor) companyData.push({ companyId: newIds.distributor, role: 'DISTRIBUTOR' });
    if (newIds.importer) companyData.push({ companyId: newIds.importer, role: 'IMPORTER' });
    onChange({ companyData });
  };

  if (!show) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content product-modal">
        <div className="modal-header">
          <h3>{editingProduct ? 'Editar producto' : 'Agregar producto'}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar"><IoClose aria-hidden /></button>
        </div>

        <div className="modal-body">
          {/* Tabs */}
          <div className="product-tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                className={`product-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={(e) => {
                  setActiveTab(tab.id);
                  // En celular la tira de pestañas se desplaza: la elegida queda a la vista.
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form className="modal-form product-form" onSubmit={onSubmit} id="product-form">
            {error && (
              <div className="modal-error">
                <span>{error}</span>
              </div>
            )}

            {activeTab === 'basic' && (
              <>
                <ProductBasicInfoSection
                  formData={formData}
                  categories={allCategories}
                  onChange={onChange}
                />
                <ProductSourceImagesSection productId={editingProduct?.id} />
              </>
            )}

            {activeTab === 'registration' && (
              <ProductRegistrationSection formData={formData} onChange={onChange} />
            )}

            {activeTab === 'manufacturer' && (
              <ProductCompaniesSection
                companies={companies}
                loadingCompanies={loadingCompanies}
                selectedCompanyIds={selectedCompanyIds}
                onCompanySelect={handleCompanySelect}
              />
            )}

            {activeTab === 'nutrition' && (
              <ProductNutritionSection
                formData={formData}
                allNutritionFacts={allNutritionFacts}
                loadingNutritionFacts={loadingNutritionFacts}
                onChange={onChange}
                onAddNutritionFact={handleAddNutritionFact}
                onRemoveNutritionFact={handleRemoveNutritionFact}
                onNutritionFactChange={handleNutritionFactChange}
              />
            )}

            {activeTab === 'ingredients' && (
              <ProductIngredientsSection
                formData={formData}
                ingredientVariants={ingredientVariants}
                loadingIngredients={loadingIngredients}
                selectedIngredients={selectedIngredients}
                ingredientPositions={ingredientPositions}
                onChange={onChange}
                onIngredientToggle={handleIngredientToggle}
                onIngredientsReorder={handleIngredientsReorder}
                onIngredientReplace={handleIngredientReplace}
                onVariantsChanged={loadIngredientVariants}
              />
            )}

            {activeTab === 'allergens' && (
              <ProductAllergensSection
                allergenData={formData.allergenData || []}
                allAllergens={allAllergens}
                loadingAllergens={loadingAllergens}
                onAllergenToggle={handleAllergenToggle}
                onPresenceChange={handleAllergenPresenceChange}
                onAllergensChanged={loadAllergens}
              />
            )}

            {activeTab === 'origen' && (
              <div className="form-section" style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: '4px 2px' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={!!formData.isReference}
                    onChange={(e) => onChange({ isReference: e.target.checked })}
                    style={{ marginTop: 3 }}
                  />
                  <span>
                    <strong>Producto de referencia</strong>
                    <br />
                    <span style={{ fontSize: 12, color: 'var(--vk-soft)' }}>
                      Ficha liviana sin información nutricional (no se analiza). Desmarcalo para completar
                      los datos y que el producto quede validado y analizable.
                    </span>
                  </span>
                </label>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                    Fuente del dato (source)
                  </label>
                  <select
                    value={formData.source ?? ''}
                    onChange={(e) => onChange({ source: e.target.value })}
                    style={{ width: '100%', padding: 9, borderRadius: 12, border: '1px solid var(--vk-line)' }}
                  >
                    {SOURCE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s === '' ? '— sin definir —' : s}
                      </option>
                    ))}
                  </select>
                  <span style={{ fontSize: 12, color: 'var(--vk-soft)' }}>
                    De dónde salió la ficha (POS, El Dorado, Disco, Tienda Inglesa, o manual).
                  </span>
                </div>
              </div>
            )}
          </form>

          {/* Fuera del <form>: sus botones (Sugerir, Agregar…) no son de envío y se guardan solos. */}
          {activeTab === 'tags' && editingProduct && (
            <ProductTagsSection
              productId={editingProduct.id}
              categoryId={formData.categoryId}
              onUseCategory={(categoryId) => onChange({ categoryId })}
              onCategoryCreated={(c) => {
                setCreatedCategories((list) => [...list, { id: c.id, name: c.name, parentCategoryId: c.parentId, isAssignable: true }]);
                onChange({ categoryId: c.id });
              }}
            />
          )}

        </div>

        <div className="modal-footer">
          <Button type="button" variant="outline" onClick={onClose} disabled={loading || isValidating}>
            Cancelar
          </Button>
          <div style={{ display: 'flex', gap: '8px' }}>
            {editingProduct && onValidate && (
              <Button
                type="button"
                variant={editingProduct.inspected ? 'outline' : 'primary'}
                loading={isValidating}
                disabled={loading}
                onClick={() => onValidate(editingProduct.id, editingProduct.inspected)}
              >
                {editingProduct.inspected ? 'Desvalidar' : 'Validar'}
              </Button>
            )}
            <Button type="submit" variant="primary" form="product-form" loading={loading} disabled={isValidating}>
              {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
