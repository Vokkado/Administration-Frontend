/** Métricas de uso y errores de la app (solo administradores). Backend: `/admin/metrics`. */
import { apiService } from './api.service';

export interface Compared { value: number; previous: number }
export type SeriesGroup = 'day' | 'week' | 'month';

/** De día a día en hora de Uruguay ("AAAA-MM-DD"), con los dos incluidos. */
export interface Period { from: string; to: string }

export interface PeopleFilters {
  period: Period;
  includeTeam: boolean;
  platform: string;
  gender: string;
  ageBucket: string;
}

interface SeriesCounts { active: number; scans: number; signups: number; uploads: number }
/** team: la parte de los socios. adminScans: lo del escáner admin, que no suma en scans. Los dos, solo con socios. */
/** opened en null: todavía no se registraban las aperturas. previous: el mismo tramo del período anterior. */
export interface SeriesPoint extends SeriesCounts {
  start: string;
  end: string;
  opened: number | null;
  previous: SeriesCounts;
  team?: SeriesCounts & { opened: number };
  adminScans?: number;
}
/** answered: miraron un producto y contestaron condiciones, alergias y dietas. Falta si el servidor es anterior. */
export interface Funnel { signups: number; profiled: number; scanned: number; answered?: number; repeated: number }
/** Cuántos contestaron, por dónde: con "No tengo", cargando algo o al registrarse. */
type Answered = Record<'button' | 'section' | 'other', number>;

export interface ActivityReport {
  days: number;
  group: SeriesGroup;
  teamAccounts: number;
  active: Compared;
  scans: Compared;
  signups: Compared;
  uploads: Compared;
  /** De los activos del período anterior, cuántos no volvieron a mirar un producto en este. */
  churn: { before: number; lost: number };
  /** Abrieron la app. since: desde qué día se registra. value en null: el período es anterior. */
  opens: { value: number | null; noScan: number; since: string | null };
  series: SeriesPoint[];
  funnel: Funnel;
  /** Falta si el servidor es anterior. opened, back y dismissed son veces; since en null: la app todavía no los avisa. */
  health?: { sections: Record<'conditions' | 'allergies' | 'diets', Answered>; opened: number; back: number; dismissed: number; since: string | null };
  /** week1 / month1 en null: todavía no pasaron los días para saberlo. */
  cohorts: { month: string; signups: number; scanned: number; week1: number | null; month1: number | null }[];
  /** Solo con socios. */
  team?: { active: number; scans: number; signups: number; uploads: number; opened: number; noScan: number; funnel: Funnel };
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
  /** product y action: qué hizo va en detail (ver components/actions.ts). scan: el backend anterior al 2026-12-23. */
  events: { kind: 'product' | 'action' | 'scan' | 'search' | 'miss' | 'open' | 'push' | 'adminScan'; at: string; text: string | null; detail: string | null; found: number | null }[];
  phones: { platform: string; osVersion: string | null; deviceModel: string | null; appVersion: string | null; notifications: string | null; camera: string | null; last: string }[];
  /** false: esta persona todavía no aceptó la política que permite guardar su actividad. */
  linked: boolean;
}

/** Cuántas veces se hizo cada cosa. since: desde qué día se registran las acciones (los productos abiertos, desde antes). */
export interface UsageReport { since: string | null; actions: { action: string; times: number }[]; screens: { screen: string; times: number }[] }

export interface PhoneErrorsReport {
  days: number;
  groups: {
    id: string; message: string; stack: string | null; screen: string | null; fatal: boolean; times: number; users: number;
    versions: string[]; systems: string[]; devices: string[]; first: string; last: string;
  }[];
  versions: { version: string; times: number; fatal: number }[];
}

export interface Person { id: string; name: string | null; email: string | null; isTeam: boolean; last: string | null; scans: number }

export interface TeamAccount { id: string; name: string | null; email: string | null; isTeam: boolean; scans: number }

interface Envelope<T> { data: T }

const inPeriod = ({ from, to }: Period, more: Record<string, string | boolean> = {}) => {
  const qs = new URLSearchParams({ from, to });
  for (const [key, value] of Object.entries(more)) if (value !== '') qs.set(key, String(value));
  return qs;
};

export const AppMetricsService = {
  async getActivity({ period, ...filters }: PeopleFilters, group: SeriesGroup): Promise<ActivityReport> {
    return (await apiService.get<Envelope<ActivityReport>>(`/admin/metrics/activity?${inPeriod(period, { ...filters, group })}`)).data;
  },
  async getUsage(period: Period, includeTeam: boolean): Promise<UsageReport> {
    return (await apiService.get<Envelope<UsageReport>>(`/admin/metrics/usage?${inPeriod(period, { includeTeam })}`)).data;
  },
  async getErrors(period: Period): Promise<ErrorsReport> {
    return (await apiService.get<Envelope<ErrorsReport>>(`/admin/metrics/errors?${inPeriod(period)}`)).data;
  },
  async getMissing(period: Period, includeTeam: boolean): Promise<MissingReport> {
    return (await apiService.get<Envelope<MissingReport>>(`/admin/metrics/missing?${inPeriod(period, { includeTeam })}`)).data;
  },
  async getNotifications(period: Period, includeTeam: boolean): Promise<NotificationsReport> {
    return (await apiService.get<Envelope<NotificationsReport>>(`/admin/metrics/notifications?${inPeriod(period, { includeTeam })}`)).data;
  },
  async getDevices(period: Period, includeTeam: boolean): Promise<DevicesReport> {
    return (await apiService.get<Envelope<DevicesReport>>(`/admin/metrics/devices?${inPeriod(period, { includeTeam })}`)).data;
  },
  /** Los que usaron la app en el período. Buscando, cualquier cuenta. */
  async getPeople({ period, ...filters }: PeopleFilters, search: string): Promise<Person[]> {
    return (await apiService.get<Envelope<Person[]>>(`/admin/metrics/people?${inPeriod(period, { ...filters, search })}`)).data;
  },
  async getUserActivity(id: string, period: Period): Promise<UserActivity> {
    return (await apiService.get<Envelope<UserActivity>>(`/admin/metrics/users/${id}/activity?${inPeriod(period)}`)).data;
  },
  async getPhoneErrors(period: Period, version: string): Promise<PhoneErrorsReport> {
    return (await apiService.get<Envelope<PhoneErrorsReport>>(`/admin/metrics/phone-errors?${inPeriod(period, { version })}`)).data;
  },
  async getTeamAccounts(search: string): Promise<TeamAccount[]> {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return (await apiService.get<Envelope<TeamAccount[]>>(`/admin/metrics/team-accounts${qs}`)).data;
  },
  async setTeamAccount(id: string, isTeam: boolean): Promise<void> {
    await apiService.put(`/admin/metrics/team-accounts/${id}`, { isTeam });
  },
};
