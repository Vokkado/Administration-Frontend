/**
 * Validation API service (Admin) — cola "Validar productos".
 */
import type { ScorePhotoLite } from './score-photos.service';
import { apiService } from './api.service';

export type LinkColor = 'green' | 'yellow' | 'red';

/** Quien carga productos desde la app (filtro de la cola). */
export interface UploaderSummary {
  userId: string;
  email: string;
  name: string | null;
  total: number;
  pending: number;
  validated: number;
}

/**
 * Cuántos validó y cuántos marcó como "Falta información" cada persona. `reviewed` = productos distintos entre las dos
 * cosas. `unknown` = validados antes de que se guardara quién (sin persona ni fecha).
 */
export interface ValidatorCounts {
  totals: { validated: number; needsPhotos: number; reviewed: number; unknown: number };
  items: Array<{
    userId: string; email: string; name: string | null;
    validated: number; needsPhotos: number; reviewed: number; lastAt: string | null;
  }>;
  /** Marcas de "Falta información" del Agentic Validator (sin persona), ya sumadas en `totals.needsPhotos`. */
  agents?: { needsPhotos: number; lastAt: string | null };
}

/** Id del detalle para ver los productos que marcaron los agentes. */
export const AGENTS_VALIDATOR_ID = 'agents';

/** Un producto que validó o marcó una persona. `at` es null en los validados antes del 9/11/2026. */
export interface ValidatorProduct {
  id: string; name: string; brand: string | null; image: string | null;
  kind: 'validated' | 'needsPhotos'; at: string | null; stillNeedsPhotos: boolean; isRejected: boolean;
}

export interface ValidationQueueItem {
  /** Mail de quien lo cargó desde la app (null = importado o del equipo). */
  uploaderEmail?: string | null;
  id: string;
  name: string;
  brand: string | null;
  image: string | null;
  barcode: string | null;
  createdAt: string;
  /** Última modificación: para un producto enriquecido, cuándo se completó. */
  updatedAt: string;
  counts: { green: number; yellow: number; red: number };
  /** "Info insuficiente": marcado en el wizard; espera que un usuario saque las 3 fotos. */
  needsPhotos?: boolean;
  needsPhotosNote?: string | null;
  needsPhotosParts?: NeedsPhotoPart[] | null;
  /** Fotos que quien cargó salteó en la app porque el envase NO tiene esa parte. */
  skippedLabelPhotos?: SkippedLabelPhoto[] | null;
  /** Rechazado: solo aparece con el filtro "Rechazados". */
  isRejected?: boolean;
  rejectedAt?: string | null;
  rejectedReason?: string | null;
  rejectedByEmail?: string | null;
  /** Quién lo validó y cuándo (filtro "Validados"). */
  validatedAt?: string | null;
  validatedByEmail?: string | null;
  /** Fotos de tabla que mandaron usuarios (puntaje aproximado) y nadie revisó todavía. */
  pendingScorePhotos?: number;
  /** Las 4 fotos de la etiqueta: cuál está y cuál falta. */
  labelPhotos?: QueueLabelPhotos;
}

/**
 * Estado de una foto de la etiqueta en la cola:
 * ok = está · missing = se revisó y no está · skipped = el envase no trae esa parte ·
 * none = no hay foto de sellos (no es una falta) · unknown = nunca se revisó.
 */
export type QueuePhotoState = 'ok' | 'missing' | 'skipped' | 'none' | 'unknown';
export interface QueueLabelPhoto { state: QueuePhotoState; at: string | null }
export type QueueLabelPhotoKey = 'cover' | 'ingredients' | 'nutritionFacts' | 'seals';
export type QueueLabelPhotos = Record<QueueLabelPhotoKey, QueueLabelPhoto>;

export interface ValidationIngredient {
  variantId: string;
  variantName: string;
  ingredientId: string;
  ingredientName: string;
  position: number | null;
  matchTier: string | null;
  linkInspected: boolean;
  ingredientInspected: boolean;
  /** La IA creó el ingrediente al cargar un producto (rojo si además nadie lo validó). */
  ingredientCreatedByAi?: boolean;
  score: number | null;
  toxicityLevel: string | null;
  reason: string | null;
  isNutritive: boolean;
  color: LinkColor;
  /**
   * Atributos automáticos de la variante (Metas, Embarazo…). `inspected` false = los puso la IA o
   * el clasificador y nadie los validó; se validan en la pantalla del ingrediente (aprobar el producto no).
   */
  autoAttributes?: ValidationAutoAttribute[];
  /** false = la variante no tiene atributos ni el ingrediente restricciones: ningún veredicto lo ve. */
  hasVerdictData?: boolean;
}

export interface ValidationAutoAttribute {
  attributeId: string;
  attributeName: string;
  typeName: string;
  inspected: boolean;
}

export interface ValidationAllergen {
  allergenId: string;
  allergenName: string;
  presence: string | null;
  matchTier: string | null;
  color: LinkColor;
}

export interface ValidationNutrition {
  nutritionFactId: string;
  name: string;
  value: number | null;
  unit: string | null;
  /** Unidad base del nutriente en el catálogo (kcal, g, mg…): define qué unidades tienen sentido. */
  baseUnit?: string | null;
  matchTier: string | null;
  color: LinkColor;
}

/** Qué súper/fuente aportó qué campo durante el enriquecimiento IA. Ver Backend aiResultToProductUpdate.ts. */
export interface EnrichmentSourceSummary {
  store: string;
  url: string | null;
  usedCover: boolean;
  usedNutritionText: boolean;
  usedIngredientsText: boolean;
  galleryCount: number;
}

export interface ValidationProduct {
  id: string; name: string; brand: string | null; image: string | null; barcode: string | null;
  rawIngredients: string | null; rawNutritionFacts: any; rawAllergens: string | null;
  isInspected?: boolean;
  categoryId: string | null; registrationName: string | null; registrationCode: string | null;
  legalName: string | null; alcoholGraduation: number | null; source: string | null;
  /** País donde se elaboró (ISO de 2 letras), lo lee el Lector de Agentic Validator. */
  originCountry?: string | null;
  isUltraProcessed: boolean | null;
  isFatAlert: boolean | null; isSaturatedFatAlert: boolean | null; isSugarAlert: boolean | null; isSodiumAlert: boolean | null;
  /** Sellos frontales de otros países que trae el envase (hoy AR). Los de UY son los is_*_alert. */
  frontSeals?: Record<string, string[]> | null;
  /** Lo cargó un usuario de la app (hay a quién avisarle al validar). */
  hasUploader?: boolean;
  /** Cuándo se le avisó que su producto fue validado (una sola vez). */
  approvalNotifiedAt?: string | null;
  servingSizeAmount: number | null; servingSizeUnit: string | null;
  /** null = no pasó por enriquecimiento IA (foto de portada solo, o cargado a mano). */
  enrichmentSources: EnrichmentSourceSummary[] | null;
  /** Fotos y textos de cada fuente, guardados (botón "Traer fotos y textos" o "Completar con IA"). */
  labelSources?: LabelSources | null;
  /** Lo último que propuso "Completar con IA (Beta)". */
  aiCompositionDraft?: AiCompositionDraft | null;
  needsPhotos?: boolean;
  needsPhotosNote?: string | null;
  needsPhotosAt?: string | null;
  needsPhotosParts?: NeedsPhotoPart[] | null;
  /** Fotos que quien cargó salteó en la app porque el envase NO tiene esa parte. */
  skippedLabelPhotos?: SkippedLabelPhoto[] | null;
  isRejected?: boolean;
  rejectedAt?: string | null;
  rejectedReason?: string | null;
  rejectedByEmail?: string | null;
  /** Agentic Validator: la última corrida sugiere rechazarlo (motivo). Lo confirma una persona. */
  agentRejectSuggestion?: string | null;
  validatedAt?: string | null;
  validatedByEmail?: string | null;
  /** Producto con partes: si este producto ES una parte, el id del producto principal. */
  parentProductId?: string | null;
  /** Orden de la parte dentro del producto principal (1, 2…). */
  partPosition?: number | null;
  /** Cuánto de esta parte trae el envase (gramos o ml); pondera la tabla de la mezcla. */
  partAmount?: number | null;
  partUnit?: string | null;
  /** Producto con partes: 'each' = una tabla por parte (la del producto se calcula); 'one' = una sola tabla a mano. */
  partsNutrition?: PartsNutrition | null;
}

/** Cómo es la tabla de un producto con partes. */
export type PartsNutrition = 'one' | 'each';
export type PartUnit = 'g' | 'ml' | 'u';

/** Una parte de un producto (ej. "Nachos" y "Salsa"): producto oculto con su propia composición. */
export interface ProductPart {
  id: string;
  name: string;
  position: number;
  amount: number | null;
  unit: string | null;
  servingSizeAmount: number | null;
  servingSizeUnit: string | null;
  isInspected: boolean;
  score: number | null;
  /** Puntaje aproximado (a la parte le falta la tabla): se muestra con ≈. */
  scoreApproximate?: boolean;
  /** Cuántos ingredientes, filas de la tabla y alérgenos tiene cargados. */
  ingredients: number;
  nutrition: number;
  allergens: number;
}

/** Los números pueden venir como texto (numeric de Postgres). */
const num = (v: unknown): number | null => (v == null || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const toPart = (r: any): ProductPart => ({
  id: r.id, name: r.name ?? '', position: Number(r.position ?? 0), amount: num(r.amount), unit: r.unit ?? null,
  servingSizeAmount: num(r.servingSizeAmount), servingSizeUnit: r.servingSizeUnit ?? null,
  isInspected: !!r.isInspected, score: num(r.score),
  ingredients: Number(r.ingredients ?? 0), nutrition: Number(r.nutrition ?? 0), allergens: Number(r.allergens ?? 0),
});

/** Fotos que se pueden pedir con "Falta información". */
export type NeedsPhotoPart = 'cover' | 'nutrition' | 'ingredients';
export const NEEDS_PHOTO_LABELS: Record<NeedsPhotoPart, string> = { cover: 'portada', nutrition: 'tabla nutricional', ingredients: 'ingredientes' };
/** Para etiquetas: "Ingredientes", "Tabla · Ingredientes"… (vacío = las 3). */
export function needsPhotosShort(parts?: NeedsPhotoPart[] | null): string {
  const short: Record<NeedsPhotoPart, string> = { cover: "Portada", nutrition: "Tabla", ingredients: "Ingredientes" };
  return (parts?.length ? parts : (["cover", "nutrition", "ingredients"] as NeedsPhotoPart[])).map((p) => short[p]).filter(Boolean).join(" · ");
}

/** "ingredientes", "tabla nutricional e ingredientes"… (vacío = las 3). */
/** Las notas viejas y las del servidor empiezan con el nombre anterior del workflow: se muestran con el de hoy. */
export const shownNote = (note: string) => note.replace(/^Agentic Validator:/, 'Workflow de validación:');

export function needsPhotosText(parts?: NeedsPhotoPart[] | null): string {
  const list = (parts?.length ? parts : (['cover', 'nutrition', 'ingredients'] as NeedsPhotoPart[])).map((p) => NEEDS_PHOTO_LABELS[p]);
  return list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`;
}

/** Fotos que se pueden saltear en la app ("este producto no tiene…"). */
export type SkippedLabelPhoto = 'ingredients' | 'nutritionFacts';
/** El NeedsPhotoPart que corresponde a cada foto salteada. */
export const SKIPPED_TO_PART: Record<SkippedLabelPhoto, NeedsPhotoPart> = { ingredients: 'ingredients', nutritionFacts: 'nutrition' };
/** "tabla nutricional", "lista de ingredientes y tabla nutricional"… */
export function skippedPhotosText(skipped?: SkippedLabelPhoto[] | null): string {
  const label: Record<SkippedLabelPhoto, string> = { ingredients: 'lista de ingredientes', nutritionFacts: 'tabla nutricional' };
  const list = (skipped ?? []).map((s) => label[s]).filter(Boolean);
  return list.join(' ni ');
}

export interface LabelSource {
  store: string; url: string | null; name: string | null;
  coverUrl: string | null; labelImageUrls: string[];
  ingredientsText: string | null; nutritionText: string | null;
  /** true = el súper devolvió este código de barras; false = solo por nombre (puede ser otro producto). */
  matchedByEan?: boolean;
}
export interface ScoreHighlightItem { name: string; valuePer100: number; unit: string }
/** Respuesta de "Ver posible puntaje" (mismo motor que el puntaje real, sin guardar). */
export interface ScorePreview {
  score: number | null;
  highlights: {
    beneficials: ScoreHighlightItem[]; notBeneficials: ScoreHighlightItem[]; excesses: ScoreHighlightItem[];
    neutrals: ScoreHighlightItem[]; neutralExcesses: ScoreHighlightItem[];
  } | null;
  breakdown: {
    scoreFinal: number | null;
    penaltyIngredientes: number; penaltyToxicidad: number; penaltyRedFlags: number;
    nutritionNegativeImpact: number; nutritionPositiveImpact: number; penaltyUltraProcessed: number;
    penaltyPobrezaNutricional: number; penaltyAmortiguacion: number;
  };
  /** Puntaje nuevo en modo sombra (solo para comparar; no se guarda). */
  scoreV4?: import('../pages/products/components/ScoreV4Panel').ScoreV4Result | null;
}

export interface LabelSources {
  fetchedAt: string;
  userPhotos: { cover: string | null; ingredients: string | null; nutritionFacts: string | null };
  sources: LabelSource[];
}

export interface AiProposedIngredient {
  labelText: string; variantId: string | null; variantName: string | null; ingredientName: string | null;
  validated: boolean; status: 'igual' | 'nuevo' | 'crear'; newVariant: string | null;
  confidence: 'alta' | 'media' | 'baja'; reason: string;
}
export interface AiProposal {
  ingredients: AiProposedIngredient[];
  removeIngredients: { variantId: string; variantName: string }[];
  allergens: { allergenId: string; name: string; presence: 'CONTAINS' | 'MAY_CONTAIN'; status: 'igual' | 'nuevo' | 'cambia' }[];
  removeAllergens: { allergenId: string; name: string }[];
  nutrition: { nutritionFactId: string | null; name: string; value: number | null; unit: string | null; unitWarning?: string; suspect?: string; current: { value: number | null; unit: string | null } | null; status: 'igual' | 'cambia' | 'nuevo' | 'falta en catálogo' }[];
  removeNutrition: { nutritionFactId: string; name: string }[];
  portion: { amount: number | null; unit: string | null; basis: string | null; current: { amount: number | null; unit: string | null } };
  doubts: string[];
  sourceUsed: string;
  labelReadable: boolean;
}
export interface AiCompositionDraft {
  proposal?: AiProposal;
  /** usd: costo de cada paso en dólares (lo calcula el backend; los borradores viejos no lo traen). */
  usage: { step: string; promptTokens: number; completionTokens: number; model: string; ms: number; usd?: number | null }[];
  updatedAt: string;
}

export interface ValidationCompany {
  companyId: string;
  companyName: string;
  role: string;
}

export interface CategorySuggestion {
  match: { categoryId: string; categoryName: string; confidence: 'HIGH' | 'MEDIUM' } | null;
  proposal: { name: string; parentId: string | null; parentName: string | null } | null;
}

export interface ValidationTag {
  tagId: string;
  tagName: string;
  tagGroupId: string;
  tagGroupName: string;
  isInspected: boolean;
  source: 'ai' | 'admin';
  color: LinkColor;
}

/** Control de coherencia de la etiqueta (backend shared/domain/labelChecks). */
export interface LabelCheck { code: string; message: string; severity: 'error' | 'warning' | 'info' }

export interface ValidationDetail {
  product: ValidationProduct;
  ingredients: ValidationIngredient[];
  allergens: ValidationAllergen[];
  nutrition: ValidationNutrition[];
  companies: ValidationCompany[];
  tags: ValidationTag[];
  /** Fotos de la tabla que mandaron usuarios porque el puntaje quedó aproximado (pendientes primero). */
  scorePhotos?: ScorePhotoLite[];
  /** Aviso (no frena): el tipo elegido no lo reconoce el puntaje y el producto cae en "Sin clasificar". */
  typeWarning?: string | null;
  /** Sellos de asociación (ACELU, ADU…) que marcó el usuario o confirmó el admin. */
  seals?: { id: string; code: string; name: string; source: string; isInspected: boolean }[];
  /** Controles de coherencia sobre lo guardado (kJ como kcal, azúcares > carbohidratos, coma perdida…). */
  checks?: LabelCheck[];
  /** Partes del producto (vacío si no tiene o si él mismo es una parte). */
  parts?: ProductPart[];
  /** Si este producto es una parte: el producto principal. */
  parent?: { id: string; name: string } | null;
}

export interface CategoryOption { id: string; name: string }
export interface CompanyOption { id: string; name: string }

const BASE = '/products/validation';

export class ValidationService {
  /** Los que más productos cargaron (5) o, con search, los que coinciden por mail/nombre. */
  static async topUploaders(search?: string): Promise<UploaderSummary[]> {
    const params = new URLSearchParams({ limit: '5' });
    if (search) params.append('search', search);
    const res: any = await apiService.get(`${BASE}/uploaders?${params.toString()}`);
    return res?.data?.data ?? res?.data ?? [];
  }

  /** Cuántos validó y marcó como "Falta información" cada persona; con rango, por fecha de cada acción. */
  static async validatorCounts(from?: Date, to?: Date): Promise<ValidatorCounts> {
    const params = new URLSearchParams();
    if (from) params.append('from', from.toISOString());
    if (to) params.append('to', to.toISOString());
    const res = await apiService.get<{ data?: ValidatorCounts }>(`${BASE}/validators?${params.toString()}`);
    return res?.data ?? { totals: { validated: 0, needsPhotos: 0, reviewed: 0, unknown: 0 }, items: [] };
  }

  static async validatorProducts(userId: string, kind?: ValidatorProduct['kind'], from?: Date, to?: Date): Promise<ValidatorProduct[]> {
    const params = new URLSearchParams();
    if (kind) params.append('kind', kind);
    if (from) params.append('from', from.toISOString());
    if (to) params.append('to', to.toISOString());
    const res = await apiService.get<{ data?: ValidatorProduct[] }>(`${BASE}/validators/${encodeURIComponent(userId)}/products?${params.toString()}`);
    return res?.data ?? [];
  }

  static async getQueue(
    limit = 30,
    offset = 0,
    search?: string,
    /** Default en el backend: createdAt desc (más nuevos primero). */
    sortBy?: 'name' | 'createdAt' | 'updatedAt' | 'links' | 'validatedAt',
    sortDir?: 'asc' | 'desc',
    /** true = solo "info insuficiente"; false = sin esa marca; undefined = todos. */
    needsPhotos?: boolean,
    /** true = solo los rechazados (para revisarlos o devolverlos a la cola). */
    rejected?: boolean,
    /** true = los ya validados (quién y cuándo). */
    validated?: boolean,
    /** Mail de quien lo cargó. */
    uploader?: string,
    /** true = mail exacto (elegido de la lista o tocado en la cola). */
    uploaderExact?: boolean,
    /** true = los que tienen una foto de tabla nueva (puntaje aproximado), validados o no. */
    scorePhotos?: boolean,
  ): Promise<{ items: ValidationQueueItem[]; total: number }> {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (uploader) params.append('uploader', uploader);
    if (uploader && uploaderExact) params.append('uploaderExact', 'true');
    if (rejected) params.append('rejected', 'true');
    if (validated) params.append('validated', 'true');
    if (scorePhotos) params.append('scorePhotos', 'true');
    if (needsPhotos !== undefined) params.append('needsPhotos', String(needsPhotos));
    if (search) params.append('search', search);
    if (sortBy) params.append('sortBy', sortBy);
    if (sortDir) params.append('sortDir', sortDir);
    const res = await apiService.get<any>(`${BASE}/queue?${params.toString()}`);
    return res.data ?? { items: [], total: 0 };
  }

  /** Completar con IA (Beta): 1) fuentes, 2) leer etiqueta, 3) elegir del catálogo. Solo propone. */
  static async aiSources(id: string): Promise<LabelSources> {
    const res = await apiService.post<{ success: boolean; data: LabelSources }>(`${BASE}/${id}/ai/sources`, {});
    return res.data;
  }
  static async aiOrient(id: string): Promise<void> {
    await apiService.post(`${BASE}/${id}/ai/orient`, {});
  }
  static async aiExtract(id: string): Promise<void> {
    await apiService.post(`${BASE}/${id}/ai/extract`, {});
  }
  static async aiMap(id: string): Promise<AiProposal> {
    const res = await apiService.post<{ success: boolean; data: AiProposal }>(`${BASE}/${id}/ai/map`, {});
    return res.data;
  }

  static async getDetail(id: string): Promise<ValidationDetail> {
    const res = await apiService.get<any>(`${BASE}/${id}`);
    const d = res.data;
    if (d?.product) {
      d.product.partAmount = num(d.product.partAmount);
      d.product.partPosition = num(d.product.partPosition);
    }
    if (d) d.parts = Array.isArray(d.parts) ? d.parts.map(toPart) : [];
    return d;
  }

  // ── Productos con partes ───────────────────────────────────────────────────
  static async getParts(id: string): Promise<ProductPart[]> {
    const res = await apiService.get<any>(`${BASE}/${id}/parts`);
    return Array.isArray(res.data) ? res.data.map(toPart) : [];
  }
  /** La PRIMERA parte se lleva todo lo cargado en el producto (ingredientes, alérgenos, tipo y, con 'each', la tabla). */
  static async createPart(id: string, data: { name: string; amount?: number | null; unit?: PartUnit; nutrition?: PartsNutrition }): Promise<{ part: ProductPart; notes: string[] }> {
    const res = await apiService.post<any>(`${BASE}/${id}/parts`, data);
    return { part: toPart(res.data?.part ?? {}), notes: res.data?.notes ?? [] };
  }
  /** Orden de las partes: todos los ids, de la primera a la última. */
  static async reorderParts(id: string, partIds: string[]): Promise<void> {
    await apiService.put(`${BASE}/${id}/parts/order`, { partIds });
  }
  static async setPartsMode(id: string, mode: PartsNutrition): Promise<void> {
    await apiService.put(`${BASE}/${id}/parts/mode`, { mode });
  }
  static async updatePart(partId: string, data: { name?: string; amount?: number | null; unit?: PartUnit }): Promise<{ notes: string[] }> {
    const res = await apiService.patch<any>(`${BASE}/parts/${partId}`, data);
    return { notes: res.data?.notes ?? [] };
  }
  /** Borrar la última parte deja el producto como uno normal. */
  static async deletePart(partId: string): Promise<{ notes: string[] }> {
    const res = await apiService.delete<any>(`${BASE}/parts/${partId}`);
    return { notes: res.data?.notes ?? [] };
  }

  /** "Falta información: pedir fotos" (el producto sigue pendiente). */
  static async setNeedsPhotos(id: string, note?: string, parts?: NeedsPhotoPart[]): Promise<void> {
    await apiService.post(`${BASE}/${id}/needs-photos`, { note: note || null, parts: parts ?? null });
  }
  static async clearNeedsPhotos(id: string): Promise<void> {
    await apiService.delete(`${BASE}/${id}/needs-photos`);
  }

  /** Puntaje estimado con lo cargado hasta ahora (no guarda nada). */
  static async previewScore(id: string): Promise<ScorePreview> {
    const res = await apiService.get<{ data: ScorePreview }>(`${BASE}/${id}/score-preview`);
    return res.data;
  }

  /** Valida. notifyUploader (por defecto true) le manda un push a quien lo cargó, una sola vez. */
  static async approve(id: string, opts: { notifyUploader?: boolean; notifyMessage?: string } = {}): Promise<{ notification?: string }> {
    const res: any = await apiService.post(`${BASE}/${id}/approve`, opts);
    return res?.data?.data ?? res?.data ?? {};
  }

  /** Descarta (soft-reject) el producto: lo marca rechazado, no otorga puntos al uploader. */
  static async reject(id: string, reason?: string): Promise<void> {
    await apiService.post(`${BASE}/${id}/reject`, reason ? { reason } : {});
  }

  /** Deshace el rechazo: el producto vuelve a la cola como pendiente. */
  static async unreject(id: string): Promise<void> {
    await apiService.post(`${BASE}/${id}/unreject`, {});
  }

  static async confirmIngredient(id: string, variantId: string): Promise<void> {
    await apiService.patch(`${BASE}/${id}/ingredient/${variantId}/confirm`);
  }

  static async removeIngredient(id: string, variantId: string): Promise<void> {
    await apiService.delete(`${BASE}/${id}/ingredient/${variantId}`);
  }

  static async reassignIngredient(id: string, oldVariantId: string, newVariantId: string): Promise<void> {
    await apiService.put(`${BASE}/${id}/ingredient/reassign`, { oldVariantId, newVariantId });
  }

  /** Guarda el orden de la etiqueta: todas las variantes vinculadas, de la primera a la última. */
  static async reorderIngredients(id: string, variantIds: string[]): Promise<void> {
    await apiService.put(`${BASE}/${id}/ingredients/order`, { variantIds });
  }

  static async validateIngredient(
    ingredientId: string,
    edits?: { score?: number; toxicityLevel?: string; reason?: string; isNutritive?: boolean },
  ): Promise<void> {
    await apiService.patch(`${BASE}/ingredient/${ingredientId}/validate`, edits ?? {});
  }

  // ── Edición directa ────────────────────────────────────────────────────────
  static async updateBasics(id: string, data: { name?: string; brand?: string | null; image?: string | null }): Promise<void> {
    await apiService.patch(`${BASE}/${id}/product`, data);
  }
  /** Edita campos escalares (básicos + registro/categoría/alcohol/serving/alertas). */
  static async updateMeta(id: string, data: Record<string, any>): Promise<void> {
    await apiService.patch(`${BASE}/${id}/meta`, data);
  }
  /**
   * Categoría que propone la IA (una llamada a la IA, no guarda nada): una de la lista (`match`) o,
   * si ninguna encaja, una nueva con la sección donde iría (`proposal`). Los dos null = no está segura.
   */
  static async suggestCategory(id: string): Promise<CategorySuggestion> {
    const res = await apiService.post<any>(`${BASE}/${id}/suggest-category`, {});
    return { match: res.data?.match ?? null, proposal: res.data?.proposal ?? null };
  }
  /** Crea una categoría asignable (la que propuso la IA y aceptó el admin). */
  static async createCategory(data: { name: string; parentCategoryId: string | null }): Promise<CategoryOption> {
    const res = await apiService.post<any>('/categories', data);
    return { id: res.data.id, name: res.data.name };
  }
  static async getCategories(): Promise<CategoryOption[]> {
    const res = await apiService.get<any>('/categories');
    return (res.data ?? []).map((c: any) => ({ id: c.id, name: c.name }));
  }
  static async getCompanies(): Promise<CompanyOption[]> {
    const res = await apiService.get<any>('/companies');
    return (res.data ?? []).map((c: any) => ({ id: c.id, name: c.name }));
  }
  static async addIngredient(id: string, variantId: string): Promise<void> {
    await apiService.post(`${BASE}/${id}/ingredient`, { variantId });
  }
  static async addAllergen(id: string, allergenId: string, presence: 'CONTAINS' | 'MAY_CONTAIN' = 'CONTAINS'): Promise<void> {
    await apiService.post(`${BASE}/${id}/allergen`, { allergenId, presence });
  }
  static async removeAllergen(id: string, allergenId: string): Promise<void> {
    await apiService.delete(`${BASE}/${id}/allergen/${allergenId}`);
  }
  static async addTag(id: string, tagId: string): Promise<void> {
    await apiService.post(`${BASE}/${id}/tag`, { tagId });
  }
  static async removeTag(id: string, tagId: string): Promise<void> {
    await apiService.delete(`${BASE}/${id}/tag/${tagId}`);
  }
  static async upsertNutrition(id: string, nutritionFactId: string, value: number, unit: string | null): Promise<void> {
    await apiService.post(`${BASE}/${id}/nutrition`, { nutritionFactId, value, unit });
  }
  static async removeNutrition(id: string, nutritionFactId: string): Promise<void> {
    await apiService.delete(`${BASE}/${id}/nutrition/${nutritionFactId}`);
  }

  /** Sube una imagen (file → base64) al bucket y devuelve la URL pública. */
  static async uploadImage(file: File): Promise<string> {
    const dataUrl: string = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const res = await apiService.post<any>('/products/cover-image', { imageBase64: dataUrl, contentType: file.type });
    return res.data.url;
  }
}
