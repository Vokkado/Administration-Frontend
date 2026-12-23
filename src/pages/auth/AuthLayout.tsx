/**
 * Layout compartido de las pantallas de autenticación (login, solicitar acceso, recuperar
 * contraseña, estado de acceso).
 */

import { ThemeToggle } from '../../components/ui/ThemeToggle';
import vokkadoIcon from '../../../assets/images/logo.png';
import './AuthPages.css';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Tarjeta más ancha para formularios largos. */
  wide?: boolean;
}

export function AuthLayout({ title, subtitle, children, footer, wide = false }: AuthLayoutProps) {
  return (
    <div className="auth-page">
      <header className="auth-top">
        <span className="auth-brand">
          <img src={vokkadoIcon} alt="" />
          Vokkado
        </span>
        <ThemeToggle />
      </header>

      <main className={wide ? 'auth-box auth-box-wide' : 'auth-box'}>
        <div className="auth-header">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>

        {children}

        {footer && <div className="auth-footer">{footer}</div>}
      </main>
    </div>
  );
}

interface AuthMessageProps {
  type: 'error' | 'info' | 'success' | 'warning';
  children: React.ReactNode;
}

export function AuthMessage({ type, children }: AuthMessageProps) {
  return (
    <div className={`auth-message auth-message-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
