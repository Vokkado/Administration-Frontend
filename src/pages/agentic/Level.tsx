import { Chip } from '../../components/panel';
import type { Confidence } from '../../services/agentic.service';
import { levelText } from './parts';

/** Cuánto confían los agentes en lo que dejaron. */
export function Level({ value }: { value: Confidence }) {
  return <Chip tone={value === 'alto' ? 'up' : value === 'medio' ? 'warn' : 'down'}>{levelText(value)}</Chip>;
}
