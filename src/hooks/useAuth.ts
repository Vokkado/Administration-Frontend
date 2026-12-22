/**
 * Hook de Autenticación
 *
 * Identidad: sesión de Cognito (Amplify) o de Google (token propio).
 * Autorización: roles de la DB que devuelve GET /users/me. El panel ya no lee los grupos de
 * Cognito del token.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { AuthService, type AuthResult } from '../modules/auth/services/auth.service';
import { AccessService } from '../modules/auth/services/access.service';
import { SessionsService } from '../modules/auth/services/sessions.service';
import { PANEL_ROLES, type AuthStatus, type CurrentUser } from '../modules/auth/types';
import { FORBIDDEN_EVENT } from '../services/api.service';
import { getApiErrorName, getApiMessage, getApiStatus } from '../services/apiError';

const isDev = import.meta.env.DEV;

const statusFor = (user: CurrentUser): AuthStatus =>
  user.roles.some((role) => PANEL_ROLES.includes(role)) ? 'authorized' : 'no-access';

/** Al volver a la pestaña, los permisos se vuelven a mirar si pasó este rato. */
const RECHECK_MS = 60_000;
/** Varios pedidos rechazados juntos son una sola revisión. */
const FORBIDDEN_RECHECK_MS = 5_000;

export function useAuth() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [statusError, setStatusError] = useState('');

  const resolveStatus = useCallback(async (): Promise<AuthStatus> => {
    setStatusError('');

    const identity = await AuthService.getIdentity();
    if (!identity) {
      setUser(null);
      setStatus('unauthenticated');
      return 'unauthenticated';
    }

    try {
      let current: CurrentUser;
      try {
        current = await AccessService.getCurrentUser();
      } catch (err) {
        // Identidad verificada en Cognito pero sin fila en `users` (p.ej. un registro que se
        // abandonó antes de terminar): se crea y se reintenta.
        if (getApiStatus(err) !== 404 || !identity.email) throw err;
        await AccessService.registerCurrentIdentity(identity.email);
        current = await AccessService.getCurrentUser();
      }

      setUser(current);
      const next = statusFor(current);
      // Registrar este navegador en "Sesiones y dispositivos" (una vez por login, best-effort).
      if (next === 'authorized') SessionsService.ensureDeviceSession();
      setStatus(next);
      return next;
    } catch (err) {
      setUser(null);
      if (getApiStatus(err) === 403 && getApiErrorName(err) === 'AccountDeactivatedError') {
        setStatus('deactivated');
        return 'deactivated';
      }
      if (isDev) console.error('Error resolviendo la sesión:', err);
      setStatusError(getApiMessage(err, 'No se pudo verificar tu acceso. Intentá de nuevo.'));
      setStatus('error');
      return 'error';
    }
  }, []);

  useEffect(() => {
    resolveStatus();
  }, [resolveStatus]);

  const checkAuth = useCallback(async () => {
    setStatus('loading');
    return resolveStatus();
  }, [resolveStatus]);

  /**
   * Con el panel abierto le pueden sacar (o dar) un rol, o desactivarle la cuenta. El backend corta el acceso en el
   * momento; esto hace que la pantalla acompañe en vez de quedar mostrando errores. Sin red no cambia nada.
   */
  const lastCheck = useRef(0);
  const signedIn = status === 'authorized' || status === 'no-access';
  useEffect(() => {
    if (!signedIn) return;
    lastCheck.current = Date.now();
    let stopped = false;
    const recheck = async (minMs: number) => {
      if (Date.now() - lastCheck.current < minMs) return;
      lastCheck.current = Date.now();
      try {
        const current = await AccessService.getCurrentUser();
        if (stopped) return;
        setUser((prev) => (JSON.stringify(prev) === JSON.stringify(current) ? prev : current));
        setStatus(statusFor(current));
      } catch (err) {
        if (!stopped && getApiErrorName(err) === 'AccountDeactivatedError') {
          setUser(null);
          setStatus('deactivated');
        }
      }
    };
    const onVisible = () => { if (document.visibilityState === 'visible') void recheck(RECHECK_MS); };
    const onForbidden = () => void recheck(FORBIDDEN_RECHECK_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(FORBIDDEN_EVENT, onForbidden);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(FORBIDDEN_EVENT, onForbidden);
    };
  }, [signedIn]);

  /** Inicia sesión en Cognito y resuelve los roles. `status` indica a dónde navegar. */
  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult & { status?: AuthStatus }> => {
      const result = await AuthService.signIn({ email, password });
      if (!result.success) return result;
      const next = await resolveStatus();
      return { ...result, status: next };
    },
    [resolveStatus]
  );

  const signInWithGoogle = useCallback(
    async (credential: string): Promise<AuthStatus> => {
      await AccessService.signInWithGoogle(credential);
      return resolveStatus();
    },
    [resolveStatus]
  );

  const signOut = useCallback(async () => {
    // Marcar la sesión de este navegador como cerrada antes de borrar los tokens.
    await SessionsService.logoutCurrent();
    await AuthService.signOut();
    setUser(null);
    setStatusError('');
    setStatus('unauthenticated');
  }, []);

  return {
    user,
    status,
    statusError,
    loading: status === 'loading',
    isAuthenticated: status === 'authorized',
    hasSession: status !== 'loading' && status !== 'unauthenticated',
    signIn,
    signInWithGoogle,
    signOut,
    checkAuth,
  };
}
