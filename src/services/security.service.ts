/** Registro de seguridad (solo administradores). Backend: `/admin/security`. */
import { apiService } from './api.service';
import type { Period } from './appMetrics.service';

export type SecurityKind = 'panel_login' | 'panel_denied' | 'password_fail' | 'login_fail' | 'bad_token' | 'forbidden' | 'closed_session' | 'catalog_copy' | 'many_accounts' | 'probe' | 'rate_limited';

export interface SecurityEvent {
  id: string; kind: SecurityKind; ip: string; times: number; paths: string[]; userAgent: string | null;
  first: string; last: string; alerted: boolean; name: string | null; email: string | null;
}
export interface SecurityReport {
  totals: { kind: SecurityKind; times: number; places: number; people: number; alerts: number }[];
  days: { day: string; kind: SecurityKind; times: number }[];
  /** Los más recientes, hasta 200. */
  events: SecurityEvent[];
  roles: { id: string; action: 'grant' | 'revoke'; role: string; at: string; target: string | null; by: string | null }[];
  /** Desde cuándo se registra. */
  since: string | null;
}

export const SecurityService = {
  getReport: async ({ from, to }: Period, kinds: SecurityKind[]): Promise<SecurityReport> =>
    (await apiService.get<{ data: SecurityReport }>(`/admin/security?${new URLSearchParams({ from, to, kinds: kinds.join(',') })}`)).data,
};
