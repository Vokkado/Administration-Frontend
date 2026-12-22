/**
 * Botón oficial de Google (Google Identity Services). Si no se puede cargar, no se muestra: queda entrar con email.
 */
import { useEffect, useRef, useState } from 'react';
import { AccessService } from '../../../modules/auth/services/access.service';
import { useTheme } from '../../../theme/useTheme';

interface GoogleIdentity {
  initialize(options: { client_id: string; callback: (response: { credential?: string }) => void; ux_mode: 'popup' }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdentity } };
  }
}

/** Lo más ancho que permite Google. */
const MAX_WIDTH = 400;

let loading: Promise<GoogleIdentity> | null = null;

function loadGoogle(): Promise<GoogleIdentity> {
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      const id = window.google?.accounts?.id;
      if (id) resolve(id);
      else reject(new Error('Google Identity Services no disponible'));
    };
    script.onerror = () => reject(new Error('No se pudo cargar Google Identity Services'));
    document.head.appendChild(script);
  }).catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}

interface GoogleButtonProps {
  onCredential: (credential: string) => void;
}

export function GoogleButton({ onCredential }: GoogleButtonProps) {
  const { theme } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const [google, setGoogle] = useState<GoogleIdentity | null>(null);
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState(0);
  const callback = useRef(onCredential);
  useEffect(() => { callback.current = onCredential; }, [onCredential]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadGoogle(), AccessService.getGoogleClientId()])
      .then(([id, clientId]) => {
        if (cancelled) return;
        if (!clientId) return setFailed(true);
        id.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          callback: ({ credential }) => { if (credential) callback.current(credential); },
        });
        setGoogle(id);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, []);

  // Google lo dibuja con un ancho fijo: se vuelve a pedir si cambia el lugar disponible.
  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.min(MAX_WIDTH, Math.floor(entry.contentRect.width))));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!google || !box.current || !width) return;
    box.current.replaceChildren();
    google.renderButton(box.current, {
      type: 'standard',
      theme: theme === 'dark' ? 'filled_black' : 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'center',
      locale: 'es',
      width,
    });
  }, [google, theme, width]);

  if (failed) return null;
  return (
    <>
      <div ref={box} className="auth-google" />
      <div className="auth-divider">o con tu email</div>
    </>
  );
}
