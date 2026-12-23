import { IoSparkles, IoTimeOutline } from 'react-icons/io5';
import { GiWineBottle } from 'react-icons/gi';
import { SCORE_COLORS, scoreColor } from '../../constants/scoreColors';
import './ScoreBadge.css';

/** Desde 0,5 % vol, como el backend: una cerveza "sin alcohol" de 0,3 % sí tiene puntaje. */
const hasAlcohol = (graduation: number | string | null | undefined): boolean => Number(graduation ?? 0) >= 0.5;

interface ScoreBadgeProps {
  score: number | null | undefined;
  /** Le faltan datos a la etiqueta: el número lleva ≈. */
  approximate?: boolean;
  alcohol?: number | string | null;
  /** Lo cargó la IA y todavía nadie lo validó: destellos en la esquina, como en la app. */
  ai?: boolean;
  /** Se calculó antes del último cambio de reglas: reloj en la esquina. */
  outdated?: boolean;
  size?: 'normal' | 'big';
}

/** El puntaje, igual en todo el panel: un círculo con los colores de la app. Con alcohol, la botella y la graduación. */
export function ScoreBadge({ score, approximate, alcohol, ai, outdated, size = 'normal' }: ScoreBadgeProps) {
  const className = `score-badge${size === 'big' ? ' big' : ''}`;
  if (hasAlcohol(alcohol)) {
    const graduation = `${String(Number(alcohol)).replace('.', ',')}%`;
    return <span className={`${className} alcohol`} title={`Con alcohol (${graduation}): no lleva puntaje`}><GiWineBottle aria-hidden /><small>{graduation}</small></span>;
  }
  const missing = score === null || score === undefined;
  const color = scoreColor(score);
  const title = [
    missing ? 'Todavía sin puntaje' : approximate ? 'Puntaje aproximado: a la etiqueta le faltan datos' : 'Puntaje',
    ai && 'Lo cargó la IA y falta validarlo',
    outdated && 'Se calculó con las reglas anteriores: se actualiza solo cuando alguien abre el producto',
  ].filter(Boolean).join('. ');
  return (
    <span className={`${className}${missing ? ' none' : color === SCORE_COLORS.medium ? ' dark' : ''}`} style={missing ? undefined : { background: color }} title={title}>
      {missing ? '–' : <>{approximate && <i>≈</i>}{Math.round(score)}</>}
      {ai && <span className="score-badge-mark ai"><IoSparkles aria-label="Cargado por IA, sin validar" /></span>}
      {outdated && !missing && <span className="score-badge-mark old"><IoTimeOutline aria-label="Calculado con las reglas anteriores" /></span>}
    </span>
  );
}
