/** Uso de la web de nutricionistas (solo administradores). Backend: `/admin/nutri-metrics`. Nunca trae datos de un paciente. */
import { apiService } from './api.service';
import type { ErrorsReport, Period, SeriesGroup } from './appMetrics.service';
import type { StatsReport } from './statistics.service';

export type NutriMeasure = 'working' | 'closed' | 'appointments' | 'patients' | 'signups';
export interface NutriFunnel { signups: number; patient: number; started: number; closed: number; delivered: number }

export interface NutriActivityReport extends StatsReport<NutriMeasure> {
  accounts: number;
  /** daysToClose: del registro a la primera consulta cerrada, el valor del medio. */
  funnel: NutriFunnel & { daysToClose: number | null };
  teamFunnel: NutriFunnel;
  /** week1 / month1 en null: todavía no pasaron los días para saberlo. */
  cohorts: { month: string; signups: number; attended: number; week1: number | null; month1: number | null }[];
  /** Lo que espera hoy, sin importar las fechas. */
  todo: { verifications: number; stale: number; stalePeople: number; payments: number };
}

export interface PracticeReport {
  consultations: {
    started: number; first: number; open: number; closed: number; withControl: number; withPlan: number; delivered: number; sameDay: number;
    minutes: number | null; phases: { phase: string; n: number }[];
  };
  appointments: {
    total: number; completed: number; cancelled: number; noShow: number; ahead: number; unmarked: number; fromApp: number; virtual: number;
    waitlist: number; waitlistBooked: number;
  };
  patients: { total: number; invited: number; linked: number; recommended: number };
  forms: { answered: number; read: number; used: number };
}

export interface NutriUsageReport {
  /** Desde qué día se registran las pantallas. */
  since: string | null;
  features: { feature: string; days: number; people: number }[];
  screens: { screen: string; visits: number }[];
  visits: { total: number; phone: number; tablet: number; computer: number };
  signup: { register: number; code: number; license: number; plan: number; inside: number };
}

export interface NutriPerson {
  id: string; name: string | null; email: string | null; isTeam: boolean; since: string; last: string | null; license: 'pending' | 'approved' | 'rejected' | null;
  days: number; patients: number; linked: number; started: number; closed: number; appointments: number; deliveries: number;
  plan: { name: string; source: string } | null;
}

export interface NutriEvent { kind: 'work' | 'screen'; at: string; what: string; action: string | null }

export interface NutriBillingReport {
  payments: { status: string; currency: string | null; n: number; amount: number }[];
  started: number; cancelled: number; unfinished: number; coupons: number;
  plans: { name: string; source: string; people: number }[];
}

export interface BrowserErrorsReport {
  groups: {
    id: string; message: string; stack: string | null; kind: 'render' | 'js' | 'promise' | 'request'; screen: string | null; times: number;
    browsers: string[]; devices: string[]; last: string;
  }[];
}

async function get<T>(path: string, { from, to }: Period, more: Record<string, string> = {}): Promise<T> {
  return (await apiService.get<{ data: T }>(`/admin/nutri-metrics/${path}?${new URLSearchParams({ from, to, ...more })}`)).data;
}
const team = (includeTeam: boolean) => ({ includeTeam: String(includeTeam) });

export const NutriMetricsService = {
  getActivity: (period: Period, includeTeam: boolean, group: SeriesGroup) => get<NutriActivityReport>('activity', period, { ...team(includeTeam), group }),
  getPractice: (period: Period, includeTeam: boolean) => get<PracticeReport>('practice', period, team(includeTeam)),
  getUsage: (period: Period, includeTeam: boolean) => get<NutriUsageReport>('usage', period, team(includeTeam)),
  getPeople: (period: Period, includeTeam: boolean) => get<NutriPerson[]>('people', period, team(includeTeam)),
  getPerson: (id: string, period: Period) => get<{ events: NutriEvent[] }>(`people/${id}`, period),
  getBilling: (period: Period, includeTeam: boolean) => get<NutriBillingReport>('billing', period, team(includeTeam)),
  getErrors: (period: Period) => get<ErrorsReport>('errors', period),
  getBrowserErrors: (period: Period, includeTeam: boolean) => get<BrowserErrorsReport>('browser-errors', period, team(includeTeam)),
};
