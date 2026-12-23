/**
 * Lo que se ve mientras carga: la misma pantalla con los datos en gris. Los títulos ya se saben, así que van de verdad,
 * y cada hueso va adentro de la misma etiqueta que después lleva el dato: mide lo mismo y nada salta al llegar.
 */
import type { ReactNode } from 'react';

/** Un dato que falta. Toma el alto de la letra de donde está. width: un ancho de CSS. */
export function Bone({ width }: { width: string }) {
  return <i className="vk-bone" style={{ width }} />;
}

/** Un texto que falta y puede ocupar más de un renglón: uno parecido, tapado, para que corte donde va a cortar el de verdad. */
export function TextBone({ like }: { like: string }) {
  return <i className="vk-bone text" aria-hidden="true">{like}</i>;
}

/** Envuelve los huesos: los hace brillar y avisa a los lectores de pantalla. */
export function Skeleton({ children }: { children: ReactNode }) {
  return (
    <div className="vk-skeleton" role="status" aria-busy="true">
      <span className="vk-hidden">Cargando…</span>
      {children}
    </div>
  );
}

const TITLES = ['62%', '48%', '70%', '55%', '66%', '44%', '58%', '50%'];
const NOTES = ['38%', '46%', '32%', '42%', '36%', '50%', '40%', '34%'];
const several = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Dos renglones de texto: el nombre y su aclaración. */
export function LineBones({ i = 0 }: { i?: number }) {
  return (
    <span className="vk-grow">
      <b><Bone width={TITLES[i % TITLES.length]} /></b>
      <span className="vk-sub"><Bone width={NOTES[i % NOTES.length]} /></span>
    </span>
  );
}

/** Una lista. shape: lo que va adelante de cada fila; end: lo que va al final. */
export function RowBones({ rows = 8, shape, end, pager = false }: { rows?: number; shape?: 'icon' | 'avatar' | 'photo'; end?: 'number' | 'chip' | 'button'; pager?: boolean }) {
  return (
    <>
      <ul className="vk-rows">
        {several(rows).map((i) => (
          <li key={i}>
            {shape && <span className={`vk-${shape} vk-block`} />}
            <LineBones i={i} />
            {end === 'number' ? <b><Bone width="38px" /></b> : end && <span className={`vk-${end} vk-block`} />}
          </li>
        ))}
      </ul>
      {pager && <PagerBones />}
    </>
  );
}

export function PagerBones() {
  return <div className="vk-pager"><span className="vk-sub"><Bone width="88px" /></span></div>;
}

/** Los botones de opciones cuando todavía no se sabe qué dicen. */
export function SegmentedBones() {
  return <span className="vk-seg vk-block" />;
}

export function StepBones({ labels }: { labels: string[] }) {
  return labels.map((label, i) => (
    <div key={label} className="vk-step">
      <div><span>{label}</span><b><Bone width="62px" /></b></div>
      <div className="vk-track"><i className="vk-block" style={{ width: `${100 - (i * 78) / labels.length}%` }} /></div>
    </div>
  ));
}

/** Barras acostadas. names: los que ya se saben, o cuántas van a ser. */
export function BarBones({ names }: { names: string[] | number }) {
  const total = typeof names === 'number' ? names : names.length;
  return several(total).map((i) => (
    <div key={i} className="vk-bar">
      <div><span>{typeof names === 'number' ? <Bone width={`${96 + ((i * 37) % 60)}px`} /> : names[i]}</span><b><Bone width="56px" /></b></div>
      <div className="vk-track thin"><i className="vk-block" style={{ width: `${100 - (i * 74) / total}%` }} /></div>
    </div>
  ));
}

/** La barra partida en colores y su lista. */
export function StackBones({ names }: { names: string[] }) {
  return (
    <>
      <div className="vk-stack"><i className="vk-block" style={{ flex: 1 }} /></div>
      <ul className="vk-stack-list">{names.map((name) => <li key={name}><i className="vk-block" /><span>{name}</span><b><Bone width="56px" /></b></li>)}</ul>
    </>
  );
}

const AGES = ['< 18', '18 a 24', '25 a 34', '35 a 44', '45 a 54', '55 o más'];
const AGE_WIDTHS = [8, 78, 64, 44, 46, 26];

export function PyramidBones() {
  return (
    <table className="vk-pyramid">
      <thead><tr><th scope="col"><i className="vk-block" />Mujeres</th><td /><th scope="col"><i className="vk-block" />Hombres</th></tr></thead>
      <tbody>
        {AGES.map((age, i) => (
          <tr key={age}>
            <td><div><i className="vk-block" style={{ width: `${AGE_WIDTHS[i]}%` }} /></div></td>
            <th scope="row">{age}</th>
            <td><div><i className="vk-block" style={{ width: `${AGE_WIDTHS[i] * 0.7}%` }} /></div></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function FigureBones({ names }: { names: string[] }) {
  return <dl className="vk-figures">{names.map((name) => <div key={name}><dd><Bone width="1.8ch" /></dd><dt>{name}</dt></div>)}</dl>;
}

/** Las líneas de la grilla van donde las dibuja LineChart. */
export function ChartBones({ small = false }: { small?: boolean }) {
  return (
    <div className={`vk-chart${small ? ' small' : ''}`}>
      <div className="vk-chart-bones">
        {several(5).map((i) => <span key={i}><Bone width="20px" /></span>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path vectorEffect="non-scaling-stroke" d="M1 84C10 84 14 66 24 66S38 74 48 58S62 22 72 26S88 50 99 40" />
        </svg>
        <p>{several(6).map((i) => <Bone key={i} width="30px" />)}</p>
      </div>
    </div>
  );
}

/** Un formulario: el nombre de cada campo y su casillero. */
export function FormBones({ fields = 5 }: { fields?: number }) {
  return several(fields).map((i) => <div key={i} className="vk-field-bones"><Bone width={`${90 + ((i * 37) % 60)}px`} /><i /></div>);
}
