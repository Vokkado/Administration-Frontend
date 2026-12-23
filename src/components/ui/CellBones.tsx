/** Lo que va en una celda mientras carga la tabla: gris, con la forma y el largo del dato que va a llegar. */
import { TextBone } from '../panel/Skeleton';
import './CellBones.css';

/** Un texto parecido al de verdad, o la forma de lo que lleva la celda. */
export type CellBone = string | {
  /** Imagen o ícono adelante, en píxeles. */
  photo?: number;
  title?: string;
  /** Segundo renglón, más chico. */
  note?: string;
  badge?: string;
  /** Un círculo, como el puntaje. */
  circle?: number;
  /** Las cuatro fotos de la etiqueta. */
  thumbs?: number;
  icons?: number;
  buttons?: string[];
};

const several = (n = 0) => Array.from({ length: n }, (_, i) => i);

export function CellBones({ bone }: { bone: CellBone }) {
  if (typeof bone === 'string') return <TextBone like={bone} />;
  const { photo, title, note, badge, circle, thumbs, icons, buttons } = bone;
  return (
    <span className="cell-bones" aria-hidden="true">
      {photo && <i className="vk-bone cell-photo" style={{ width: photo, height: photo }} />}
      {title && <span><b><TextBone like={title} /></b>{note && <small><TextBone like={note} /></small>}</span>}
      {badge && <span className="badge cell-bone">{badge}</span>}
      {circle && <i className="vk-bone cell-circle" style={{ width: circle, height: circle }} />}
      {several(thumbs).map((i) => <i key={i} className="vk-bone cell-thumb" />)}
      {several(icons).map((i) => <span key={i} className="action-btn"><i className="vk-bone" /></span>)}
      {buttons?.map((label) => <span key={label} className="btn btn-small cell-bone">{label}</span>)}
    </span>
  );
}
