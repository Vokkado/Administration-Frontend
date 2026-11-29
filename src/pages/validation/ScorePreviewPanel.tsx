/**
 * "Ver POSIBLE PUNTAJE" (paso Finalizar): calcula el puntaje con lo cargado hasta ahora, con el
 * mismo motor que usa la app, pero sin guardarlo. Sirve para ver antes de validar si el número
 * tiene sentido (si sale raro, casi siempre es un dato mal cargado: porción, unidad, una fila).
 * Muestra SOLO el puntaje v4 con su desglose (ScoreV4Panel). El desglose del puntaje viejo ("Base 100, Ingredientes…")
 * se sacó el 2026-11-29: ya no es el que ve la app.
 */
import { useState } from 'react';
import { Button } from '../../components/ui';
import { ValidationService, type ScorePreview } from '../../services/validation.service';
import { ScoreV4Panel } from '../products/components/ScoreV4Panel';

interface Props {
  productId: string;
  /** Guarda lo que está en pantalla antes de calcular (porción, ultraprocesado, alcohol…). */
  beforeCalc: () => Promise<void>;
  isAlcoholic: boolean;
}

export function ScorePreviewPanel({ productId, beforeCalc, isAlcoholic }: Props) {
  const [data, setData] = useState<ScorePreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      await beforeCalc();
      setData(await ValidationService.previewScore(productId));
    } catch {
      setError('No pudimos calcular el puntaje. Revisá tu conexión e intentá de nuevo.');
    } finally { setLoading(false); }
  };


  return (
    <div className="vw-score-preview">
      <div className="vw-score-preview-head">
        <Button variant="outline" onClick={run} disabled={loading}>
          {loading ? 'Calculando…' : data ? '↻ Recalcular' : '🔢 Ver POSIBLE PUNTAJE'}
        </Button>
        <span className="vw-score-preview-note">Estimado con lo cargado ahora. No se guarda ni se publica.</span>
      </div>
      {error && <div className="vw-score-preview-error">{error}</div>}
      {data && data.scoreV4 == null && data.score == null && (
        <p className="vw-score-preview-none">
          {isAlcoholic
            ? 'Sin puntaje: los productos con alcohol (0,5% o más) no llevan número en la app.'
            : 'Sin puntaje: faltan datos para calcularlo (ingredientes o tabla nutricional).'}
        </p>
      )}
      {data && <ScoreV4Panel result={data.scoreV4} productId={productId} />}
    </div>
  );
}
