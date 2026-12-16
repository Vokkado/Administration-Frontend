import { useEffect, useState } from 'react';
import { useToast } from '../../../components/ui';
import type { CouponCode } from '../types';

/** Cuánto se ve el "Copiado" antes de volver al ícono de copiar. */
const COPIED_FEEDBACK_MS = 1500;

interface CouponCodeChipProps {
  code: CouponCode;
  /** Cupón de códigos únicos: cada código se usa una vez, y uno usado ya no sirve (se tacha). */
  singleUse: boolean;
}

/** Un código del cupón en su propia casilla, con botón para copiarlo. Un código único ya canjeado se ve tachado. */
export function CouponCodeChip({ code, singleUse }: CouponCodeChipProps) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const used = singleUse && code.redemptions > 0;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code.code);
      setCopied(true);
    } catch {
      toast.error('No se pudo copiar el código', `Copialo a mano: ${code.code}`);
    }
  };

  const usage = used ? 'Usado' : code.redemptions === 0 ? 'Sin usar' : `${code.redemptions} ${code.redemptions === 1 ? 'uso' : 'usos'}`;

  return (
    <li className={`coupon-code${used ? ' is-used' : ''}`}>
      <span className="coupon-code-text">
        {/* Un código largo se corta con "…": completo al pasar el mouse. */}
        <code className="coupon-code-value" title={code.code}>
          {code.code}
        </code>
        <span className="coupon-code-usage">{usage}</span>
      </span>
      <button
        type="button"
        className={`coupon-code-copy${copied ? ' is-copied' : ''}`}
        onClick={copy}
        disabled={used}
        aria-label={used ? `${code.code} ya se usó` : copied ? `${code.code} copiado` : `Copiar ${code.code}`}
        title={used ? 'Ya se usó' : copied ? 'Copiado' : 'Copiar'}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {copied ? (
            <path d="M20 6 9 17l-5-5" />
          ) : (
            <>
              <rect x="9" y="9" width="12" height="12" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </>
          )}
        </svg>
      </button>
      <span className="coupon-code-live" aria-live="polite">
        {copied ? 'Código copiado' : ''}
      </span>
    </li>
  );
}
