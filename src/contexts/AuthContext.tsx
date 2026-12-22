/**
 * Context de Autenticación
 */

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';
import { type AuthResult } from '../modules/auth/services/auth.service';
import { PANEL_ROLES, ROLES, type AuthStatus, type CurrentUser } from '../modules/auth/types';

interface AuthContextType {
  user: CurrentUser | null;
  /** Los roles con los que puede ver este panel. */
  views: string[];
  /** Con cuál lo está viendo. Es solo lo que se muestra: el backend sigue mirando todos sus roles. */
  view: string | null;
  setView: (role: string) => void;
  status: AuthStatus;
  statusError: string;
  loading: boolean;
  /** Tiene sesión Y rol para usar el panel. */
  isAuthenticated: boolean;
  /** Tiene sesión resuelta (con o sin rol). */
  hasSession: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult & { status?: AuthStatus }>;
  signInWithGoogle: (credential: string) => Promise<AuthStatus>;
  signOut: () => Promise<void>;
  checkAuth: () => Promise<AuthStatus>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const VIEW_KEY = 'panel.view';

function rememberedView(): string | null {
  try {
    return localStorage.getItem(VIEW_KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const [wanted, setWanted] = useState(rememberedView);

  // Quien administra ya puede todo lo del editor de catálogo: también puede ver el panel como lo ve él.
  const roles = auth.user?.roles ?? [];
  const views = PANEL_ROLES.filter((role) => roles.includes(role) || roles.includes(ROLES.ADMIN));
  const view = views.find((role) => role === wanted) ?? views[0] ?? null;
  const setView = useCallback((role: string) => {
    setWanted(role);
    try {
      localStorage.setItem(VIEW_KEY, role);
    } catch {
      // Sin almacenamiento (modo privado): solo no se recuerda.
    }
  }, []);

  return <AuthContext.Provider value={{ ...auth, views, view, setView }}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
