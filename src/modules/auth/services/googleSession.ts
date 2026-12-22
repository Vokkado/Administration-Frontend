/**
 * Sesión de quien entra con Google. No pasa por Cognito: el backend verifica la cuenta de Google y devuelve un
 * token propio que dura 7 días. No se renueva: al vencer se vuelve a entrar.
 */
const KEY = 'vokkado_admin_google_token';

interface GoogleSession {
  token: string;
  sub: string;
  email: string;
}

function decode(token: string): { sub?: string; email?: string; exp?: number } | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export function setGoogleToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage bloqueado: Cognito tampoco guarda la sesión en ese caso.
  }
}

/** La sesión guardada, si existe. Vencida también se devuelve: quien llama decide (ver isExpired). */
export function getGoogleSession(): (GoogleSession & { isExpired: boolean }) | null {
  let token: string | null = null;
  try {
    token = localStorage.getItem(KEY);
  } catch {
    return null;
  }
  const payload = token ? decode(token) : null;
  if (!token || !payload?.sub) return null;
  return { token, sub: payload.sub, email: payload.email ?? '', isExpired: (payload.exp ?? 0) * 1000 <= Date.now() };
}
