/**
 * Modal para Crear/Editar Variantes de Ingrediente
 */
import { useState, useEffect, useRef, useMemo } from 'react';
import { validatedByText } from '../../../utils/validatedBy';
import { Modal, Button, Input, Pagination, AttributeBadge } from '../../../components/ui';
import { IngredientVariantsService } from '../../../services/ingredient-variants.service';
import type { AttributeSuggestion } from '../../../services/ingredient-variants.service';
import { useGoalsAdminView } from '../../../hooks/useGoalsAdminView';
import type {
  Ingredient,
  IngredientVariant,
  IngredientVariantFormData,
  AttributeForVariant,
  AttributeTypeForVariant,
  Restriction,
  RestrictionType,
} from '../types';
import { RESTRICTION_TYPE_LABELS, RISK_LABELS, getAttributeDisplayName, MAX_NAME_LENGTH } from '../types';
import type { RiskLevel } from '../types';
import { OriginBadge } from './OriginBadge';
import { CreateStatusField } from './CreateStatusField';
import { matchesSearch } from '../../../utils/search';
import { apiService } from '../../../services/api.service';

interface VariantModalProps {
  show: boolean;
  editingVariant: IngredientVariant | null;
  formData: IngredientVariantFormData;
  ingredients: Ingredient[];
  attributes: AttributeForVariant[];
  attributeTypes: AttributeTypeForVariant[];
  error?: string;
  isValidating?: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onChange: (data: Partial<IngredientVariantFormData>) => void;
  onValidate?: (id: string, currentState: boolean) => void;
  /**
   * Si se pasa, el buscador de ingrediente base ofrece crear el que no existe (con el
   * texto ya tipeado). Sin esta prop el comportamiento es el de siempre.
   */
  onCreateIngredient?: (name: string) => void;
  /**
   * `ingredients` y `attributes` todavía están en camino. El formulario se muestra igual
   * (el nombre ya se puede escribir) y solo esas dos secciones avisan que están cargando.
   * Quien ya tiene los catálogos en memoria no pasa nada y no cambia nada.
   */
  catalogLoading?: boolean;
}

export function VariantModal({
  show,
  editingVariant,
  formData,
  ingredients,
  attributes,
  attributeTypes,
  error,
  isValidating = false,
  onClose,
  onSubmit,
  onChange,
  onValidate,
  onCreateIngredient,
  catalogLoading = false,
}: VariantModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [selectedAttributes, setSelectedAttributes] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [showIngredientDropdown, setShowIngredientDropdown] = useState(false);
  const [restrictions, setRestrictions] = useState<Restriction[]>([]);
  const autocompleteRef = useRef<HTMLDivElement>(null);
  const itemsPerPage = 15;

  // ── Atributos de metas y embarazo (los que se asignan solos) ───────────────
  // Por el NOMBRE de la variante, el backend sugiere atributos automáticos (palabras clave + IA) y
  // cuenta cuáles tienen sus hermanas (solo como dato: "jamón cocido" no tiene por qué llevar lo de
  // "jamón crudo"). Al CREAR, los de palabras clave / IA se premarcan; si la persona destilda uno,
  // no se vuelve a marcar solo. Al editar no se premarca nada: se ofrecen para agregar.
  const { describeAttribute, attributeUsedBy } = useGoalsAdminView();
  const [suggestions, setSuggestions] = useState<AttributeSuggestion[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const autoAddedRef = useRef<Set<string>>(new Set());
  const userRemovedRef = useRef<Set<string>>(new Set());
  const selectedRef = useRef(selectedAttributes);
  selectedRef.current = selectedAttributes;
  const shouldSuggest = show && !!formData.ingredientId && formData.name.trim().length > 1;
  const autoPremark = !editingVariant;

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(e.target as Node)) {
        setShowIngredientDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load restrictions once when modal opens
  useEffect(() => {
    if (show && restrictions.length === 0) {
      apiService.get<any>('/restrictions')
        .then(res => setRestrictions(res.data || []))
        .catch(() => {});
    }
  }, [show]);

  // Initialize selected attributes when modal opens
  useEffect(() => {
    if (show) {
      if (editingVariant && formData.attributeIds) {
        setSelectedAttributes(new Set(formData.attributeIds));
      } else {
        setSelectedAttributes(new Set());
      }
      setSuggestions([]);
      autoAddedRef.current = new Set();
      userRemovedRef.current = new Set();
      setCurrentPage(1);
      setSearchTerm('');
      setFilterType('ALL');
      // Initialize ingredient search with current ingredient name
      if (editingVariant && formData.ingredientId) {
        const ing = ingredients.find(i => i.id === formData.ingredientId);
        setIngredientSearch(ing ? ing.name : '');
      } else {
        setIngredientSearch('');
      }
      setShowIngredientDropdown(false);
    }
  }, [show, editingVariant]);

  // El catálogo puede llegar después de la variante (el modal abre sin esperarlo): recién
  // ahí se conoce el nombre del ingrediente ya asignado. Solo completa el campo si está
  // vacío, para no pisar lo que el usuario haya tipeado mientras tanto.
  useEffect(() => {
    if (!show || !formData.ingredientId) return;
    const ing = ingredients.find(i => i.id === formData.ingredientId);
    if (ing) setIngredientSearch(prev => prev || ing.name);
  }, [show, ingredients, formData.ingredientId]);

  // Pedir sugerencias (con espera: el nombre se va tipeando).
  useEffect(() => {
    if (!shouldSuggest) {
      setSuggestions([]);
      setSuggesting(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSuggesting(true);
      try {
        const list = await IngredientVariantsService.suggestAttributes({
          ingredientId: formData.ingredientId,
          name: formData.name,
          variantId: editingVariant?.id,
        });
        if (!cancelled) setSuggestions(list);
      } catch {
        // Sin sugerencias no se pierde nada: se pueden marcar a mano.
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setSuggesting(false);
      }
    }, 700);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [shouldSuggest, formData.ingredientId, formData.name, editingVariant?.id]);

  // Aplicar sugerencias (solo al crear y solo las de palabras clave / IA): marcar las nuevas (salvo las
  // que la persona destildó) y desmarcar las que se marcaron solas y ya no se sugieren (cambió el nombre).
  useEffect(() => {
    if (!autoPremark) return;
    const suggested = new Set(suggestions.filter((s) => s.source !== 'SIBLING').map((s) => s.attributeId));
    const next = new Set(selectedRef.current);
    let changed = false;
    for (const id of [...autoAddedRef.current]) {
      if (!suggested.has(id)) {
        autoAddedRef.current.delete(id);
        if (next.delete(id)) changed = true;
      }
    }
    for (const id of suggested) {
      if (!next.has(id) && !userRemovedRef.current.has(id)) {
        next.add(id);
        autoAddedRef.current.add(id);
        changed = true;
      }
    }
    if (changed) {
      setSelectedAttributes(next);
      onChange({ attributeIds: Array.from(next) });
    }
    // onChange cambia en cada render del padre: solo importa cuando llegan sugerencias nuevas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestions]);

  /** ¿Se asigna solo (criterio para la IA o palabras clave)? */
  const isAuto = (attr?: AttributeForVariant) => !!attr && (!!attr.aiCriterion || (attr.keywords?.length ?? 0) > 0);
  /**
   * ¿Cuenta para metas o embarazo? Los que se asignan solos, y también cualquiera que una meta o el
   * embarazo tenga vinculado (ej. "Subtipo › Miel" en "Fuentes de azúcar"), aunque se cargue a mano.
   */
  const isGoalsAttribute = (attr?: AttributeForVariant) => !!attr && (isAuto(attr) || attributeUsedBy(attr.id).length > 0);

  /** Atributos de metas / embarazo marcados (con la sugerencia, si se marcaron solos). */
  const selectedAuto = useMemo(() => {
    const out: { attr: AttributeForVariant; suggestion?: AttributeSuggestion }[] = [];
    for (const attrId of selectedAttributes) {
      const attr = attributes.find((a) => a.id === attrId);
      if (!attr || !isGoalsAttribute(attr)) continue;
      const suggestion = autoAddedRef.current.has(attrId) ? suggestions.find((s) => s.attributeId === attrId) : undefined;
      out.push({ attr, suggestion });
    }
    return out;
    // isGoalsAttribute depende de attributeUsedBy (cambia cuando carga la vista de metas).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAttributes, attributes, suggestions, attributeUsedBy]);

  /** Sugerencias que no están marcadas (para agregar con un clic). */
  const pendingSuggestions = useMemo(
    () => suggestions.filter((s) => !selectedAttributes.has(s.attributeId)),
    [suggestions, selectedAttributes],
  );

  // Compute inherited restrictions from selected attributes
  const inheritedRestrictions = useMemo(() => {
    const restrictionIds = new Set<string>();
    for (const attrId of selectedAttributes) {
      const attr = attributes.find(a => a.id === attrId);
      if (attr?.restrictionIds) {
        for (const rId of attr.restrictionIds) {
          restrictionIds.add(rId);
        }
      }
    }
    return restrictions.filter(r => restrictionIds.has(r.id));
  }, [selectedAttributes, attributes, restrictions]);

  const getRestrictionBadgeClass = (type: RestrictionType): string => {
    const typeMap: Record<string, string> = {
      'ALLERGY': 'allergy',
      'ILLNESS': 'illness',
      'VOLUNTARY': 'voluntary',
      'INVOLUNTARY': 'involuntary',
    };
    return typeMap[type] || 'voluntary';
  };

  const getTypeName = (typeId: string): string => {
    const t = attributeTypes.find(at => at.id === typeId);
    if (!t) return 'Desconocido';
    
    // Transform type names to be more readable
    const typeNameMap: Record<string, string> = {
      'CATEGORY': 'Categoría',
      'ORIGIN': 'Origen',
      'SUBTYPE': 'Subtipo',
      'TECHNOLOGICAL_FUNCTION': 'Función Tecnológica',
      'COOKING_METHOD': 'Método de Cocción',
      'Contiene': 'Contiene',
    };
    
    return typeNameMap[t.type] || t.type;
  };

  // Filter attributes
  const filteredAttributes = attributes.filter(attr => {
    const matchesName = matchesSearch(attr.name, searchTerm) || matchesSearch(getAttributeDisplayName(attr.name), searchTerm);
    const matchesType = filterType === 'ALL' || attr.typeId === filterType;
    return matchesName && matchesType;
  });

  // Reset page on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterType]);

  // Ordenar: seleccionados primero
  const sortedAttributes = [...filteredAttributes].sort((a, b) => {
    const aSelected = selectedAttributes.has(a.id) ? 0 : 1;
    const bSelected = selectedAttributes.has(b.id) ? 0 : 1;
    return aSelected - bSelected
      || getAttributeDisplayName(a.name).localeCompare(getAttributeDisplayName(b.name), 'es');
  });

  // Pagination
  const totalPages = Math.ceil(sortedAttributes.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedAttributes = sortedAttributes.slice(startIndex, startIndex + itemsPerPage);

  const handleAttributeToggle = (attributeId: string) => {
    const newSelected = new Set(selectedAttributes);
    if (newSelected.has(attributeId)) {
      newSelected.delete(attributeId);
      // Una sugerencia destildada a mano no se vuelve a marcar sola.
      userRemovedRef.current.add(attributeId);
      autoAddedRef.current.delete(attributeId);
    } else {
      newSelected.add(attributeId);
      userRemovedRef.current.delete(attributeId);
    }
    setSelectedAttributes(newSelected);
    onChange({ attributeIds: Array.from(newSelected) });
  };

  // Filter ingredients for autocomplete
  const filteredIngredients = ingredients
    .filter(ing => matchesSearch(ing.name, ingredientSearch))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 20);

  const handleIngredientSelect = (ing: Ingredient) => {
    onChange({ ingredientId: ing.id });
    setIngredientSearch(ing.name);
    setShowIngredientDropdown(false);
  };

  const handleIngredientSearchChange = (value: string) => {
    setIngredientSearch(value);
    setShowIngredientDropdown(true);
    // Clear selection if text doesn't match any ingredient
    if (!ingredients.some(ing => ing.name.toLowerCase() === value.toLowerCase())) {
      onChange({ ingredientId: '' });
    }
  };

  if (!show) return null;

  return (
    <Modal
      show={show}
      title={editingVariant ? 'Editar Variante de Ingrediente' : 'Agregar Variante de Ingrediente'}
      onClose={onClose}
      error={error}
      maxWidth="1100px"
      className="page-ingredients"
    >
      <div className="modal-body">
        <form className="modal-form" onSubmit={onSubmit} id="variant-form">
          <div className="modal-form-columns">
            {/* Left Column - Basic Info */}
            <div className="modal-form-left">
              <h3 className="modal-column-title">Información básica</h3>
              <div className="form-group">
                <label className="form-label">Ingrediente Base *</label>
                <div className="autocomplete-container" ref={autocompleteRef}>
                  <Input
                    type="text"
                    placeholder={catalogLoading ? 'Cargando ingredientes…' : 'Buscar ingrediente...'}
                    value={ingredientSearch}
                    onChange={(e) => handleIngredientSearchChange(e.target.value)}
                    onFocus={() => setShowIngredientDropdown(true)}
                    fullWidth
                    disabled={catalogLoading}
                    required={!formData.ingredientId}
                  />
                  {catalogLoading && <span className="field-spinner" aria-hidden />}
                  {showIngredientDropdown && ingredientSearch && filteredIngredients.length > 0 && (
                    <div className="autocomplete-dropdown">
                      {filteredIngredients.map(ing => (
                        <div
                          key={ing.id}
                          className={`autocomplete-item ${formData.ingredientId === ing.id ? 'selected' : ''}`}
                          onClick={() => handleIngredientSelect(ing)}
                        >
                          <span className="autocomplete-item-row">
                            <span className="autocomplete-item-name">{ing.name}</span>
                            <span className="autocomplete-item-meta">
                              {ing.score ?? '—'} · {RISK_LABELS[ing.toxicityLevel as RiskLevel] ?? '—'}
                            </span>
                            <OriginBadge createdByAi={ing.createdByAi} inspected={ing.isInspected} approved={ing.inValidatedProduct} />
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {showIngredientDropdown && ingredientSearch && filteredIngredients.length === 0 && (
                    <div className="autocomplete-dropdown">
                      <div className="autocomplete-empty">No se encontraron ingredientes</div>
                      {/* Sin salida: la variante necesita un padre. Se ofrece crearlo acá. */}
                      {onCreateIngredient && (
                        <button
                          type="button"
                          className="autocomplete-create"
                          onClick={() => {
                            setShowIngredientDropdown(false);
                            onCreateIngredient(ingredientSearch.trim());
                          }}
                        >
                          + Crear «{ingredientSearch.trim()}»
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {formData.ingredientId && (
                  <small className="form-hint" style={{ color: '#5B8806' }}>
                    ✓ Ingrediente seleccionado
                  </small>
                )}
                {!formData.ingredientId && ingredientSearch && (
                  <small className="form-hint" style={{ color: '#F57C00' }}>
                    Selecciona un ingrediente de la lista
                  </small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="variant-name">Nombre de la Variante *</label>
                <textarea
                  id="variant-name"
                  className="textarea textarea-autosize"
                  placeholder="Ej: Azúcar blanca"
                  value={formData.name}
                  onChange={(e) => onChange({ name: e.target.value.replace(/\s*\n\s*/g, ' ') })}
                  onKeyDown={(e) => {
                    // Es un nombre, no un texto libre: Enter guarda como en un input, no agrega renglones.
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                  rows={2}
                  maxLength={MAX_NAME_LENGTH}
                  required
                />
              </div>
              <small className="form-hint">
                {formData.name.length}/{MAX_NAME_LENGTH} caracteres
              </small>

              {!editingVariant && (
                <CreateStatusField
                  noun="variante"
                  validated={formData.isInspected}
                  disabled={isValidating}
                  onChange={(isInspected) => onChange({ isInspected })}
                />
              )}
            </div>

            {/* Right Column - Attributes + Inherited Restrictions */}
            <div className="modal-form-right variant-modal-right">
              <h3 className="modal-column-title">Restricciones heredadas</h3>
              <div className="inherited-restrictions-section">
                {selectedAttributes.size === 0 ? (
                  <p className="inherited-restrictions-empty">
                    Selecciona atributos para ver las restricciones asociadas
                  </p>
                ) : inheritedRestrictions.length === 0 ? (
                  <p className="inherited-restrictions-empty">
                    Los atributos seleccionados no tienen restricciones asociadas
                  </p>
                ) : (
                  <div className="inherited-restrictions-list">
                    {inheritedRestrictions.map(r => (
                      <div key={r.id} className="inherited-restriction-item">
                        <span className="inherited-restriction-name">{r.name}</span>
                        <span className={`restriction-badge ${getRestrictionBadgeClass(r.type)}`}>
                          {RESTRICTION_TYPE_LABELS[r.type]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <h3 className="modal-column-title">Metas y embarazo</h3>
              <div className="inherited-restrictions-section variant-signals-section">
                {selectedAuto.length === 0 && pendingSuggestions.length === 0 ? (
                  <p className="inherited-restrictions-empty">
                    {suggesting ? 'Buscando atributos sugeridos…' : 'No tiene atributos de metas ni de embarazo.'}
                  </p>
                ) : (
                  <>
                    {selectedAuto.length > 0 && (
                      <div className="variant-signals-list">
                        {selectedAuto.map(({ attr, suggestion }) => (
                          <AttributeBadge
                            key={attr.id}
                            label={getAttributeDisplayName(attr.name)}
                            tone={suggestion ? 'suggested' : 'default'}
                            note={suggestion ? `sugerido, ${suggestion.detail}` : undefined}
                            hint={describeAttribute(attr.id)}
                          />
                        ))}
                      </div>
                    )}
                    {pendingSuggestions.length > 0 && (
                      <div className="variant-suggestions">
                        <span className="variant-suggestions-label">Sugeridos:</span>
                        {pendingSuggestions.map((sug) => (
                          <button
                            key={sug.attributeId}
                            type="button"
                            className="variant-suggestion-add"
                            onClick={() => handleAttributeToggle(sug.attributeId)}
                            title={describeAttribute(sug.attributeId)}
                          >
                            + {getAttributeDisplayName(sug.attributeName)} <span className="variant-suggestion-detail">({sug.detail})</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
                {selectedAuto.some((s) => s.suggestion) && (
                  <p className="variant-signals-hint">
                    Los sugeridos ya quedaron marcados abajo: destildalos si no corresponden.
                  </p>
                )}
              </div>

              <div className="restrictions-section">
                <h3 className="section-title">Atributos de la Variante</h3>
                
                {/* Search */}
                <div className="restrictions-search">
                  <Input
                    type="text"
                    label=""
                    placeholder="Buscar atributos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    fullWidth
                    disabled={catalogLoading}
                  />
                </div>

                {/* Type filter chips */}
                <div className="restrictions-filters">
                  <button
                    type="button"
                    className={`restriction-filter-chip ${filterType === 'ALL' ? 'active' : ''}`}
                    onClick={() => setFilterType('ALL')}
                  >
                    Todos
                  </button>
                  {attributeTypes.map(at => (
                    <button
                      key={at.id}
                      type="button"
                      className={`restriction-filter-chip ${filterType === at.id ? 'active' : ''}`}
                      onClick={() => setFilterType(at.id)}
                    >
                      {getTypeName(at.id)}
                    </button>
                  ))}
                </div>

                {/* Scrollable list */}
                <div className="restrictions-list-container">
                  {catalogLoading ? (
                    /* Sin esto diría "No hay atributos disponibles", que mientras cargan es falso. */
                    <div className="restrictions-loading">
                      <span className="field-spinner" aria-hidden />
                      Cargando atributos…
                    </div>
                  ) : attributes.length === 0 ? (
                    <div className="restrictions-empty">
                      No hay atributos disponibles
                    </div>
                  ) : filteredAttributes.length === 0 ? (
                    <div className="restrictions-empty">
                      No se encontraron atributos con los filtros aplicados
                    </div>
                  ) : (
                    <div className="restrictions-list">
                      {paginatedAttributes.map((attr) => (
                        <div
                          key={attr.id}
                          className={`restriction-item ${selectedAttributes.has(attr.id) ? 'selected' : ''}`}
                          onClick={() => handleAttributeToggle(attr.id)}
                        >
                          <input
                            type="checkbox"
                            className="restriction-checkbox"
                            checked={selectedAttributes.has(attr.id)}
                            onChange={() => handleAttributeToggle(attr.id)}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <div className="restriction-info">
                            <div className="restriction-name">{getAttributeDisplayName(attr.name)}</div>
                            <div className="restriction-meta">
                              <span className="restriction-badge voluntary">
                                {getTypeName(attr.typeId)}
                              </span>
                              {attr.score !== undefined && attr.score !== null && (
                                <span className="attribute-score-badge" style={{
                                  backgroundColor: `${getScoreColor(attr.score)}20`,
                                  color: getScoreColor(attr.score),
                                  border: `1px solid ${getScoreColor(attr.score)}`,
                                  borderRadius: '8px',
                                  padding: '2px 8px',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                }}>
                                  {attr.score}/10
                                </span>
                              )}
                              {isAuto(attr) && (
                                <span className="attr-auto-tag" title={describeAttribute(attr.id)}>
                                  {autoAddedRef.current.has(attr.id) && selectedAttributes.has(attr.id) ? 'Auto · sugerido' : 'Auto'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Pagination */}
                {filteredAttributes.length > itemsPerPage && (
                  <div className="restrictions-pagination">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={setCurrentPage}
                    />
                  </div>
                )}

                {/* Selected count */}
                <div className="restrictions-selected-count">
                  <strong>{selectedAttributes.size}</strong> atributo{selectedAttributes.size !== 1 ? 's' : ''} seleccionado{selectedAttributes.size !== 1 ? 's' : ''}
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      <div className="modal-footer">
        <Button type="button" variant="outline" onClick={onClose} disabled={isValidating}>
          Cancelar
        </Button>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {editingVariant?.isInspected && (
            <span style={{ fontSize: 12, color: '#065f46' }}>✔ {validatedByText(editingVariant.validatedByEmail, editingVariant.validatedAt)}</span>
          )}
          {editingVariant && onValidate && (
            <Button
              type="button"
              variant={editingVariant.isInspected ? 'outline' : 'primary'}
              loading={isValidating}
              onClick={() => onValidate(editingVariant.id, editingVariant.isInspected)}
            >
              {editingVariant.isInspected ? '✖ Desvalidar' : '✔ Validar'}
            </Button>
          )}
          <Button type="submit" variant="primary" form="variant-form" disabled={isValidating}>
            {editingVariant ? 'Guardar Cambios' : 'Crear variante'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function getScoreColor(score: number): string {
  if (score >= 8) return '#388E3C';
  if (score >= 5) return '#FBC02D';
  if (score >= 3) return '#F57C00';
  return '#D32F2F';
}
