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

interface SeriesCounts { active: number; scans: number; opened: number; signups: number; uploads?: number }
/** team: la parte de los socios. adminScans: lo del escáner admin, que no suma en scans. Los dos, solo con socios. */
/** uploads: un backend anterior al 2026-12-22 no lo manda. */
export interface SeriesPoint extends SeriesCounts { start: string; team?: SeriesCounts | null; adminScans?: number | null }
export interface Funnel { signups: number; profiled: number; scanned: number; repeated: number; active: number }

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
  funnel: Funnel;
  /** week1 / month1 en null: todavía no pasaron los días para saberlo. */
  cohorts: { month: string; signups: number; scanned: number; week1: number | null; month1: number | null }[];
  /** Solo con socios (un backend anterior a 2026-12-22 no los manda). */
  team?: { week: number; active: number; scans: number; noScan: number; funnel: Funnel };
  adminScanner?: {
    scans: number; products: number; withPhotos: number;
    people: { id: string; name: string | null; scans: number; products: number; withPhotos: number }[];
  };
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
  /** Se cuentan personas, no teléfonos. ignored = le llegó y no lo tocó; unknown = su versión de la app no lo informa. */
  types: { type: string; notices: number; sent: number; failed: number; noPhone: number; opened: number; ignored: number; unknown: number; last: string }[];
  people: { id: string; type: string; title: string | null; at: string; openedAt: string | null; name: string | null; email: string | null; status: string }[];
  reach: { people: number; on: number; off: number; none: number; android: number; ios: number };
}

export interface PermissionCount { granted: number; denied: number; undetermined: number }

export interface DevicesReport {
  days: number;
  permissions: { platform: string; devices: number; camera: PermissionCount; notifications: PermissionCount }[];
  versions: { version: string; devices: number }[];
  firstUse: { opened: number; signedIn: number; cameraScreen: number; cameraGranted: number; codeRead: number; result: number };
  /** Registro de las instalaciones nuevas (desde la app de 2026-12-20; antes llega vacío o no llega). */
  signup?: {
    opened: number; welcome: number; emailForm: number; emailSent: number; emailConfirmed: number; emailSignedIn: number;
    socialStarted: number; socialSignedIn: number; loginScreen: number; signedIn: number; profileDone: number;
    onboardingDone: number; stuckOnCode: number;
  };
  /** Fallas de registro e inicio de sesión: paso, motivo, en cuántos teléfonos y cuántas veces. */
  authFailures?: { step: string; reason: string; devices: number; times: number }[];
  blocked: { id: string; name: string | null; email: string | null; platform: string; camera: string | null; notifications: string | null; appVersion: string | null; last: string }[];
}

export interface UserActivity {
  user: { id: string; name: string | null; email: string | null; createdAt: string; lastAccess: string | null };
  days: number;
  events: { kind: 'scan' | 'search' | 'miss' | 'open' | 'push' | 'adminScan'; at: string; text: string | null; detail: string | null; found: number | null }[];
  phones: { platform: string; osVersion: string | null; deviceModel: string | null; appVersion: string | null; notifications: string | null; camera: string | null; last: string }[];
  /** false: esta persona todavía no aceptó la política que permite guardar su actividad. */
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
  async getNotifications(days: string, includeTeam: boolean): Promise<NotificationsReport> {
    return (await apiService.get<Envelope<NotificationsReport>>(`/admin/metrics/notifications?days=${days}&includeTeam=${includeTeam}`)).data;
  },
  async getDevices(days: string, includeTeam: boolean): Promise<DevicesReport> {
    return (await apiService.get<Envelope<DevicesReport>>(`/admin/metrics/devices?days=${days}&includeTeam=${includeTeam}`)).data;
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
