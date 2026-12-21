/** Las 4 fotos de la etiqueta, en el orden en que se muestran en la cola. */
import type { QueueLabelPhotoKey } from '../../services/validation.service';

export const LABEL_PHOTO_PARTS: { key: QueueLabelPhotoKey; label: string; short: string }[] = [
  { key: 'cover', label: 'Portada', short: 'Port.' },
  { key: 'ingredients', label: 'Ingredientes', short: 'Ingr.' },
  { key: 'nutritionFacts', label: 'Tabla nutricional', short: 'Tabla' },
  { key: 'seals', label: 'Sellos', short: 'Sellos' },
];
