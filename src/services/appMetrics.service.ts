/** Métricas de uso y errores de la app (solo administradores). Backend: `/admin/metrics`. */
import { apiService } from './api.service';

export interface Compared { value: number; previous: number }
export type SeriesGroup = 'day' | 'week' | 'month';

export interface ActivityFilters {
  includeTeam: boolean;
  days: string;
  group: SeriesGroup;
  platform: string;
  gender: string;
  ageBucket: string;
}

export interface SeriesPoint { start: string; active: number; scans: number; opened: number; signups: number }

export interface ActivityReport {
  days: number;
  group: SeriesGroup;
  teamAccounts: number;
  week: Compared;
  active: Compared;
  products: Compared & { scans: number };
  churn: { before: number; lost: number };
  /** Abrieron la app. since: desde qué día se registra (null = todavía no hay datos). */
  opens: { value: number; noScan: number; since: string | null };
  series: SeriesPoint[];
  funnel: { signups: number; scanned: number; repeated: number; active: number };
  /** week1 / month1 en null: todavía no pasaron los días para saberlo. */
  cohorts: { month: string; signups: number; scanned: number; week1: number | null; month1: number | null }[];
}

export interface ErrorsReport {
  days: number;
  requests: number;
  errors: number;
  p50: number;
  p95: number;
  byDay: { day: string; requests: number; errors: number }[];
  problems: { method: string; path: string; message: string; count: number; users: number; last: string | null }[];
  slow: { method: string; route: string; count: number; p95: number }[];
}

export interface MissingReport {
  days: number;
  totals: { codes: number; loaded: number; searches: number; noMatch: number };
  barcodes: { barcode: string; times: number; last: string; productId: string | null; productName: string | null }[];
  /** exact: coincidencias con lo escrito. total: lo que vio el usuario, con los parecidos. */
  searches: { term: string; times: number; last: string; exact: number; total: number }[];
}

export interface NotificationsReport {
  days: number;
  types: { type: string; notices: number; sent: number; failed: number; noPhone: number; last: string }[];
  reach: { android: number; ios: number; off: number };
}

export interface UserActivity {
  user: { id: string; name: string | null; email: string | null; createdAt: string; lastAccess: string | null };
  days: number;
  events: { kind: 'scan' | 'search' | 'miss' | 'open'; at: string; text: string | null; detail: string | null; found: number | null }[];
  /** false: la política de privacidad vigente todavía no permite guardar búsquedas, códigos ni aperturas con el usuario. */
  linked: boolean;
}

export interface PhoneErrorsReport {
  days: number;
  groups: {
    id: string; message: string; stack: string | null; screen: string | null; fatal: boolean; times: number; users: number;
    versions: string[]; systems: string[]; devices: string[]; first: string; last: string;
  }[];
  versions: { version: string; times: number; fatal: number }[];
}

export interface TeamAccount { id: string; name: string | null; email: string | null; isTeam: boolean; scans: number }

interface Envelope<T> { data: T }

export const AppMetricsService = {
  async getActivity(f: ActivityFilters): Promise<ActivityReport> {
    const qs = new URLSearchParams({ includeTeam: String(f.includeTeam), days: f.days, group: f.group });
    if (f.platform) qs.set('platform', f.platform);
    if (f.gender) qs.set('gender', f.gender);
    if (f.ageBucket) qs.set('ageBucket', f.ageBucket);
    return (await apiService.get<Envelope<ActivityReport>>(`/admin/metrics/activity?${qs}`)).data;
  },
  async getErrors(days: string): Promise<ErrorsReport> {
    return (await apiService.get<Envelope<ErrorsReport>>(`/admin/metrics/errors?days=${days}`)).data;
  },
  async getMissing(days: string, includeTeam: boolean): Promise<MissingReport> {
    return (await apiService.get<Envelope<MissingReport>>(`/admin/metrics/missing?days=${days}&includeTeam=${includeTeam}`)).data;
  },
  async getNotifications(days: string): Promise<NotificationsReport> {
    return (await apiService.get<Envelope<NotificationsReport>>(`/admin/metrics/notifications?days=${days}`)).data;
  },
  async getUserActivity(id: string, days: string): Promise<UserActivity> {
    return (await apiService.get<Envelope<UserActivity>>(`/admin/metrics/users/${id}/activity?days=${days}`)).data;
  },
  async getPhoneErrors(days: string, version: string): Promise<PhoneErrorsReport> {
    const qs = new URLSearchParams({ days });
    if (version) qs.set('version', version);
    return (await apiService.get<Envelope<PhoneErrorsReport>>(`/admin/metrics/phone-errors?${qs}`)).data;
  },
  async getTeamAccounts(search: string): Promise<TeamAccount[]> {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return (await apiService.get<Envelope<TeamAccount[]>>(`/admin/metrics/team-accounts${qs}`)).data;
  },
  async setTeamAccount(id: string, isTeam: boolean): Promise<void> {
    await apiService.put(`/admin/metrics/team-accounts/${id}`, { isTeam });
  },
};
