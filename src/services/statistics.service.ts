/** Estadísticas → Usuarios, Productos e Insignias (solo administradores). Backend: `/admin/metrics` y `/engagement/admin/badges`. */
import { apiService } from './api.service';
import type { Period, SeriesGroup } from './appMetrics.service';

export interface StatsFilters { period: Period; includeTeam: boolean; gender: string; ageBucket: string; provider: string }

/** now: todo, con la parte de los socios (team) incluida. before: el mismo tramo del período anterior. */
export interface StatsReport<K extends string> {
  from: string;
  to: string;
  group: SeriesGroup;
  now: Record<K, number>;
  before: Record<K, number>;
  team: Record<K, number>;
  series: { start: string; end: string; now: Record<K, number>; before: Record<K, number>; team: Record<K, number> }[];
}
export interface WhoReport { total: number; ages: { age: string; female: number; male: number }[]; unknown: number }
export interface MonthCount { month: string; n: number }
export interface Page<T> { total: number; items: T[] }

export type Provider = 'credentials' | 'google' | 'apple';
export type UserMeasure = 'total' | 'signups' | 'active' | 'uploaders' | 'points';
export interface UsersReport extends StatsReport<UserMeasure> {
  people: WhoReport;
  /** Hace cuánto entraron por última vez: 7 días, de 8 a 30, de 1 a 3 meses, más. */
  access: { week: number; month: number; quarter: number; older: number };
  signups: { byProvider: { provider: Provider; n: number }[]; incomplete: number };
}

export type BadgeMetric = 'scans' | 'uploads' | 'carts' | 'days';
export type BadgeTier = 'iron' | 'bronze' | 'silver' | 'gold' | 'diamond' | 'titanium' | 'green';

export type UserSort = 'points' | 'scans' | 'approved' | 'carts' | 'last';
export interface RankedUser {
  id: string; place: number; name: string | null; email: string | null; isTeam: boolean; createdAt: string; last: string | null;
  points: number; scans: number; uploads: number; approved: number; carts: number;
  badges: { metric: BadgeMetric; tier: BadgeTier; name: string }[];
}
export interface UserDetail {
  user: {
    id: string; name: string | null; email: string | null; isTeam: boolean; createdAt: string; last: string | null;
    provider: Provider; gender: string | null; age: string | null; profiled: boolean;
  };
  stats: { points: number; scans: number; uploads: number; approved: number; carts: number; reports: number };
  months: MonthCount[];
  last: { id: string; name: string; brand: string | null; image: string | null; at: string }[];
  badges: {
    metric: BadgeMetric; currentValue: number; nextThreshold: number | null; highestEarnedTier: BadgeTier | null;
    tiers: { tier: BadgeTier; name: string; threshold: number; earned: boolean; iconUrl: string | null }[];
  }[];
}

export type ProductMeasure = 'scans' | 'people' | 'products' | 'toCart' | 'carts';
/** pending: sin veredicto, porque le faltaba contestar algo. Falta si el servidor es anterior. */
export interface Verdicts { recommended: number; suitable: number; caution: number; unsuitable: number; pending?: number }
export interface ScanPoint { lat: number; lng: number; n: number }
export interface ProductsReport extends StatsReport<ProductMeasure> {
  types: { count: number; top: { name: string; n: number }[] };
  scores: { veryHigh: number; high: number; medium: number; low: number; veryLow: number; none: number };
  verdicts: Verdicts;
  map: { points: ScanPoint[]; zones: { name: string; n: number }[] };
}
export type ProductSort = 'scans' | 'people' | 'toCart' | 'score';
interface ProductSummary {
  id: string; name: string; brand: string | null; image: string | null; type: string | null;
  score: number | null; approximate: boolean; alcohol: number | null; validated: boolean;
}
export interface RankedProduct extends ProductSummary { scans: number; people: number; toCart: number }
export interface ProductDetail {
  product: ProductSummary & { barcode: string | null };
  stats: { scans: number; people: number; toCart: number };
  verdicts: Verdicts;
  people: WhoReport;
  months: MonthCount[];
}

export interface Badge {
  id: string; code: string; name: string; iconUrl: string | null; metric: BadgeMetric; threshold: number; tier: BadgeTier; isActive: boolean;
  people: number;
}
export interface BadgesReport {
  people: number;
  withBadge: number;
  /** Cuántas personas tienen ese nivel como el más alto. */
  ladder: Record<BadgeTier, number>;
  badges: Badge[];
  /** Cuánto lleva cada persona en cada familia, sin decir quién. */
  values: Record<BadgeMetric, number[]>;
  near: { id: string; name: string | null; isTeam: boolean; badgeId: string; value: number; missing: number }[];
}
export interface BadgeChanges { name: string; threshold: number; iconUrl: string | null; isActive: boolean }

export interface AiCostReport {
  totalUsd: number;
  calls: number;
  byDay: { day: string; usd: number; calls: number }[];
  byCaller: { caller: string; usd: number; calls: number }[];
}

type Extra = Record<string, string | number | boolean>;
const query = ({ period, ...filters }: Partial<StatsFilters> & { period: Period }, extra: Extra = {}) => {
  const values: Extra = { ...period, ...filters, ...extra };
  return new URLSearchParams(Object.entries(values).filter(([, v]) => v !== '' && v !== false).map(([k, v]) => [k, String(v)])).toString();
};
const get = async <T>(path: string) => (await apiService.get<{ data: T }>(path)).data;

interface PageOf<S> { sort: S; search: string; offset: number; limit: number }

export const StatisticsService = {
  getUsers: (f: StatsFilters, group: SeriesGroup) => get<UsersReport>(`/admin/metrics/user-stats?${query(f, { group })}`),
  getUserRanking: (f: StatsFilters, page: PageOf<UserSort>) => get<Page<RankedUser>>(`/admin/metrics/user-stats/ranking?${query(f, { ...page })}`),
  getUser: (id: string, period: Period) => get<UserDetail>(`/admin/metrics/user-stats/${id}?${query({ period })}`),
  getProducts: (f: StatsFilters, group: SeriesGroup) => get<ProductsReport>(`/admin/metrics/product-stats?${query(f, { group })}`),
  getProductRanking: (f: StatsFilters, page: PageOf<ProductSort> & { pending: boolean }) =>
    get<Page<RankedProduct>>(`/admin/metrics/product-stats/ranking?${query(f, { ...page })}`),
  getProduct: (id: string, f: StatsFilters) => get<ProductDetail>(`/admin/metrics/product-stats/${id}?${query(f)}`),
  getAiCosts: (period: Period) => get<AiCostReport>(`/admin/ai-costs?${query({ period })}`),

  getBadges: (includeTeam: boolean) => get<BadgesReport>(`/admin/metrics/badge-stats${includeTeam ? '?includeTeam=true' : ''}`),
  updateBadge: (id: string, changes: BadgeChanges) => apiService.patch(`/engagement/admin/badges/${id}`, changes),
  /** Sube la foto de una insignia y devuelve su dirección. */
  uploadBadgeImage: async (imageBase64: string, contentType: string) =>
    (await apiService.post<{ data: { url: string } }>('/engagement/admin/badges/image', { imageBase64, contentType }, { timeout: 60000 })).data.url,
};
