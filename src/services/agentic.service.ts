/**
 * Agentic Validator (2026-11-30): agentes que prevalidan productos; la persona valida en el asistente.
 * Backend: /api/admin/agentic/* (Backend/src/modules/agentic/AgenticService.ts).
 */
import { apiService } from './api.service';
import type { NeedsPhotoPart, SkippedLabelPhoto } from './validation.service';

/** Qué lista de productos: la cola de validación o los "de referencia" para enriquecer. */
export type ProductScope = 'validar' | 'enriquecer';
export type RunStatus = 'queued' | 'running' | 'done' | 'error' | 'cancelled';
export type Confidence = 'alto' | 'medio' | 'bajo';

export interface AgentStepDef { step: string; nombre: string; modelo: string }
export interface AgenticSummary {
  counts: Record<RunStatus, number>;
  /** Última corrida terminada y el producto todavía sin validar. */
  readyToValidate: number;
  running: { id: string; productId: string; productName: string; currentStep: string | null; startedAt: string; worker: string | null }[];
  activity: { step: string; model: string | null; status: string; summary: string | null; at: string; productName: string; runId: string }[];
  next: { id: string; productName: string }[];
  steps: AgentStepDef[];
  monthCostUsd: number;
  budget: AgenticBudget;
  worker: WorkerState;
}
/** api = API de Anthropic (Claude) · openai = API de OpenAI (ChatGPT) · claude-code = Claude Code con la cuenta. */
export type Engine = 'api' | 'openai' | 'claude-code';
/** Nombre corto de cada motor para mostrar. */
export const ENGINE_LABEL: Record<Engine, string> = { api: 'Claude (API de Anthropic)', openai: 'OpenAI (ChatGPT)', 'claude-code': 'Claude Code (cuenta)' };
/** Motor elegido y gasto de la API en el mes (medido paso por paso con los tokens). */
export interface AgenticBudget {
  engine: Engine; openaiModel?: string; openaiModels?: string[]; monthlyBudgetUsd: number; spentUsd: number; calls: number; apiRunsDone: number; avgPerProductUsd: number | null;
}
export interface WorkerState {
  running: boolean; mode: 'lambda' | 'local'; processed: number; currentRunId: string | null;
  lastStop: string | null; lastStopAt: string | null; lastError: string | null; configured: boolean;
}
export interface AgenticProduct {
  id: string; name: string; brand: string | null; barcode: string | null; image: string | null; createdAt: string;
  needsPhotos: boolean; fromApp: boolean; hasTable: boolean; hasList: boolean; enriched: boolean;
  needsPhotosNote: string | null; needsPhotosParts: NeedsPhotoPart[] | null; skippedLabelPhotos: SkippedLabelPhoto[] | null;
  uploaderEmail: string | null; pendingScorePhotos: number;
  /** Producto "de referencia" (para enriquecer): código, nombre y foto, sin lista ni tabla. */
  isReference: boolean; searched: boolean; lastEnrichAttemptAt: string | null;
  ready: 'alto' | 'medio' | 'bajo';
  runId: string | null; runStatus: RunStatus | null; runConfidence: Confidence | null; runStep: string | null;
}
export interface RunListItem {
  id: string; productId: string; productName: string; barcode: string | null; image: string | null; status: RunStatus;
  confidence: Confidence | null; doubts: string[]; errors: { campo: string; detalle: string }[]; costUsd: number | null;
  worker: string | null; engine?: Engine | null; currentStep: string | null; createdAt: string; startedAt: string | null; finishedAt: string | null;
  productValidated: boolean;
  /** Era "para enriquecer" y no se encontró la etiqueta: quedó marcado "faltan fotos". */
  isReference?: boolean; noInfo?: boolean;
  /** Los agentes sugieren rechazarlo (lo confirma una persona) y por qué. */
  suggestReject?: string | null; productRejected?: boolean;
  /** "Listo para validar": todo coincide (Revisor alto, dos lecturas de acuerdo, nada que pedir). Si no, por qué. */
  ready?: boolean | null; readyWhy?: string[] | null;
}
export interface RunStep {
  step: string; model: string | null; status: string; summary: string | null; output: any; ms: number | null;
  usd: number | null; error: string | null; startedAt: string; finishedAt: string | null;
  tokens: { input: number; output: number; cacheRead: number; cacheWrite: number; calls: number } | null;
}
export interface RunDetail extends RunListItem { proposal: any; steps: RunStep[] }
/** Paso de /live: sin lo que leyó el agente; parts = cuántos ítems leyó cada especialista del Lector (si los hubo). */
export interface LiveStep {
  step: string; model: string | null; status: string; summary: string | null; ms: number | null; usd: number | null;
  calls: number | null; error: string | null; startedAt: string | null; finishedAt: string | null;
  parts: { ingredientes: number; filas: number; nombre: string | null } | null;
}
export interface LiveRun {
  id: string; productId: string; productName: string; image: string | null; status: RunStatus; currentStep: string | null;
  confidence: Confidence | null; doubtCount: number; ready: boolean | null; costUsd: number | null; engine: Engine | null;
  startedAt: string | null; finishedAt: string | null; steps: LiveStep[];
  /** Corrida del banco de medición (no de la cola real). */
  bench?: boolean;
}
export interface LiveData { serverTime: string; running: number; queued: number; run: LiveRun | null }
export interface AgentCard {
  id: string; nombre: string; modelo: string | null; version: number | null; fecha: string | null; cambios: string | null;
  herramientas: string | null; prohibido: string | null; reglas: string[]; huellaReglas: string; largo: number;
}
export interface BenchRun { id: string; name: string; fichas: Record<string, number | null>; results: any[]; notes: string | null; createdAt: string }

export interface DupVariant { id: string; name: string; ingredient: string; validated: boolean; uses: number }
export interface DupPlan { key: string; keep: DupVariant; merge: DupVariant[]; skip?: string }
export interface CatalogChange { id: string; kind: string; title: string; reason: string | null; result: any; appliedAt: string; revertedAt: string | null }

const BASE = '/admin/agentic';
const data = <T,>(r: any): T => r.data as T;

export const AgenticService = {
  summary: async () => data<AgenticSummary>(await apiService.get(`${BASE}/summary`)),
  /** En vivo, liviano (~3 KB): la corrida que trabaja o la última, sin lo que leyó cada agente. */
  live: async () => data<LiveData>(await apiService.get(`${BASE}/live`)),
  products: async (search = '', offset = 0, info: 'todos' | 'falta' | 'con' = 'todos', scope: ProductScope = 'validar', limit = 30) =>
    data<{ items: AgenticProduct[]; total: number }>(await apiService.get(`${BASE}/products`, { params: { search: search || undefined, offset, limit, info: info === 'todos' ? undefined : info, scope } })),
  /** force = "Forzar con los agentes": cargan el producto aunque una persona ya lo haya empezado a editar. */
  enqueue: async (productIds: string[], force = false) => data<{ queued: number; skipped: number }>(await apiService.post(`${BASE}/queue`, { productIds, force })),
  runs: async (status?: RunStatus) => data<RunListItem[]>(await apiService.get(`${BASE}/runs`, { params: { status } })),
  run: async (id: string) => data<RunDetail>(await apiService.get(`${BASE}/runs/${id}`)),
  cancel: async (id: string) => data<{ ok: boolean }>(await apiService.post(`${BASE}/runs/${id}/cancel`)),
  agents: async () => data<{ agents: AgentCard[]; reglasTotales: number; reglasFuera: Record<string, string> }>(await apiService.get(`${BASE}/agents`)),
  agentText: async (id: string) => data<{ id: string; texto: string }>(await apiService.get(`${BASE}/agents/${id}`)),
  settings: async (body: { engine?: Engine; openaiModel?: string; monthlyBudgetUsd?: number }) =>
    data<AgenticBudget & { worker: WorkerState }>(await apiService.put(`${BASE}/settings`, body)),
  startWorker: async () => data<WorkerState>(await apiService.post(`${BASE}/worker/start`, {})),
  stopWorker: async () => data<WorkerState>(await apiService.post(`${BASE}/worker/stop`, {})),
  // Catalogador: duplicados, unificar (con registro) y deshacer.
  duplicates: async () => data<DupPlan[]>(await apiService.get(`${BASE}/catalog/duplicates`)),
  mergeDuplicates: async () => data<{ unificados: number }>(await apiService.post(`${BASE}/catalog/merge-duplicates`, {})),
  catalogChanges: async () => data<CatalogChange[]>(await apiService.get(`${BASE}/catalog/changes`)),
  revertChange: async (id: string) => data<{ ok: boolean; productos: number }>(await apiService.post(`${BASE}/catalog/changes/${id}/revert`, {})),
  bench: async () => data<BenchRun[]>(await apiService.get(`${BASE}/bench`)),
};
