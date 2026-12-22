/**
 * Modal "Calcular puntaje" de Productos: muestra SOLO el puntaje v4 (el que guarda y ve la app) con su desglose.
 * El puntaje viejo (v2/v3: tabla "Paso 1…8" y el detalle del cálculo) se sacó el 2026-11-29: ya no se usa.
 */
import { IoClose } from 'react-icons/io5';
import { GiWineBottle } from 'react-icons/gi';
import { useBodyScrollLock } from '../../../components/ui/useBodyScrollLock';
import { ScoreV4Panel, type ScoreV4Result } from './ScoreV4Panel';
import { scoreColor } from '../../../constants/scoreColors';

interface ScoreBreakdown {
  scoreFinal: number | null;
  penaltyIngredientes: number;
  penaltyToxicidad: number;
  penaltyRedFlags: number;
  nutritionNegativeImpact: number;
  nutritionPositiveImpact: number;
  penaltyUltraProcessed: number;
  penaltyPobrezaNutricional: number;
  penaltyAmortiguacion?: number;
}

interface ScoreCalculationResult {
  score: {
    score: number | null;
    scoreVersion: string;
    scoreCalculatedAt: string;
    highlights: any;
  };
  breakdown: ScoreBreakdown;
  logs: string[];
  /** Puntaje v4 (el que guarda y ve la app) con su desglose. */
  scoreV4?: ScoreV4Result | null;
}

interface ScoreBreakdownModalProps {
  show: boolean;
  productName: string;
  result: ScoreCalculationResult | null;
  alcoholGraduation?: number | null;
  onClose: () => void;
}

/** Mismos colores que la app (constants/scoreColors). */
const getScoreColor = (score: number | null): string => scoreColor(score);

/** Filled circular score badge */
function ScoreCircle({ score, alcoholGraduation }: { score: number | null; alcoholGraduation?: number | null }) {
  if (Number(alcoholGraduation ?? 0) >= 0.5) {
    // Alcohol no se puntúa (no hay nivel de consumo libre de riesgo, OMS):
    // color fijo rojo, botella + graduación en vez del número.
    return (
      <div className="score-circle-filled" style={{ background: '#D32F2F', flexDirection: 'column', gap: 2 }}>
        <GiWineBottle size={22} color="#fff" />
        <span className="score-circle-number" style={{ fontSize: 12 }}>
          {String(alcoholGraduation).replace('.', ',')}%
        </span>
      </div>
    );
  }

  const color = getScoreColor(score);

  return (
    <div className="score-circle-filled" style={{ background: color }}>
      <span className="score-circle-number">{score !== null ? score : '—'}</span>
    </div>
  );
}

export function ScoreBreakdownModal({ show, productName, result, alcoholGraduation, onClose }: ScoreBreakdownModalProps) {
  // Bloquea el scroll de fondo (contador compartido con el resto de los modales).
  useBodyScrollLock(show);

  if (!show || !result) return null;

  const finalScore = result.scoreV4?.score ?? result.score?.score ?? null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content score-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <h3>Cálculo de Puntaje</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar"><IoClose aria-hidden /></button>
        </div>

        {/* Body */}
        <div className="modal-body">
          {/* Product name + score circle */}
          <div className="score-header">
            <ScoreCircle score={finalScore} alcoholGraduation={alcoholGraduation} />
            <div className="score-header-info">
              <div className="score-product-name">{productName}</div>
              <div className="score-version">Puntaje v4 (el que ve la app)</div>
            </div>
          </div>

          <ScoreV4Panel result={result.scoreV4} />
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
