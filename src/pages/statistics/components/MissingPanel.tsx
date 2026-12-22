import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IoBarcodeOutline, IoSearchOutline } from 'react-icons/io5';
import {
  Bone, Card, Chip, count, dayMonth, Empty, Loaded, localDay, type Metric, number, Paged, RowBones, Segmented, SegmentedBones, times,
} from '../../../components/panel';
import type { MissingReport } from '../../../services/appMetrics.service';
import { splitMissing } from './missing';

export function MissingPanel({ metric }: { metric: Metric<MissingReport> }) {
  return (
    <Loaded metric={metric} skeleton={(
      <>
        <section className="vk-card vk-progress">
          <div><strong><Bone width="4.5ch" /></strong><p className="vk-sub">códigos que no teníamos ya están cargados</p></div>
          <div className="vk-track"><i className="vk-block" style={{ width: '60%' }} /></div>
          <b><Bone width="34px" /></b>
        </section>
        <div className="vk-grid two">
          <Card title="Códigos escaneados" side={<SegmentedBones />}><RowBones shape="icon" end="button" pager /></Card>
          <Card title="Lo que buscan" side={<SegmentedBones />}><RowBones shape="icon" end="chip" pager /></Card>
        </div>
      </>
    )}>
      {(data) => <Content data={data} />}
    </Loaded>
  );
}

function Content({ data }: { data: MissingReport }) {
  const { missing, loaded, scale, noMatch } = splitMissing(data);
  const total = missing.length + loaded.length;
  const part = total ? Math.round((loaded.length / total) * 100) : 0;
  return (
    <>
      <section className="vk-card vk-progress">
        <div><strong>{number(loaded.length)} de {number(total)}</strong><p className="vk-sub">códigos que no teníamos ya están cargados</p></div>
        <div className="vk-track" role="img" aria-label={`${part} % cargado`}><i style={{ width: `${part}%` }} /></div>
        <b>{part} %</b>
      </section>
      <div className="vk-grid two">
        <Codes lists={{ missing, loaded, scale }} />
        <Searches all={data.searches} noMatch={noMatch} />
      </div>
    </>
  );
}

type Barcodes = MissingReport['barcodes'];
function Codes({ lists }: { lists: { missing: Barcodes; loaded: Barcodes; scale: Barcodes } }) {
  const [show, setShow] = useState<keyof typeof lists>('missing');
  const items = lists[show];
  return (
    <Card title="Códigos escaneados" side={(
      <Segmented label="Qué códigos" value={show} onChange={setShow} options={[
        { value: 'missing', label: `Faltan ${lists.missing.length}` }, { value: 'loaded', label: `Cargados ${lists.loaded.length}` },
        ...(lists.scale.length ? [{ value: 'scale' as const, label: `De balanza ${lists.scale.length}` }] : []),
      ]} />
    )}>
      {show === 'scale' && <p className="vk-sub">Los imprime el súper al pesar: cambian en cada compra y no se pueden cargar.</p>}
      {items.length === 0 ? <Empty title="Nada por acá">No hay códigos en estas fechas.</Empty> : (
        <Paged key={show} items={items}>
          {(page) => (
            <ul className="vk-rows">
              {page.map((b) => (
                <li key={b.barcode}>
                  <span className="vk-icon" aria-hidden><IoBarcodeOutline /></span>
                  <span className="vk-grow"><b>{b.productId ? b.productName || 'Sin nombre' : b.barcode}</b><span className="vk-sub">{b.productId && `${b.barcode} · `}{times(b.times)} · {dayMonth(localDay(b.last))}</span></span>
                  {show === 'missing' && <Link className="vk-button" to={`/products?nuevo=${encodeURIComponent(b.barcode)}`}>Cargar</Link>}
                  {b.productId && <Link className="vk-button" to={`/validation/${b.productId}`}>Ver ficha</Link>}
                </li>
              ))}
            </ul>
          )}
        </Paged>
      )}
    </Card>
  );
}

type Search = MissingReport['searches'][number];
/** Qué vio la persona la última vez que se buscó. */
function Outcome({ exact, total }: Search) {
  if (total === 0) return <Chip tone="down">Nada</Chip>;
  return exact === 0 ? <Chip tone="warn">Solo parecidos</Chip> : <Chip>{count(exact, 'producto', 'productos')}</Chip>;
}

function Searches({ all, noMatch }: { all: Search[]; noMatch: Search[] }) {
  const [show, setShow] = useState<'all' | 'noMatch'>('all');
  const items = show === 'all' ? all : noMatch;
  return (
    <Card title="Lo que buscan" side={(
      <Segmented label="Qué búsquedas" value={show} onChange={setShow}
        options={[{ value: 'all', label: `Todo ${all.length}` }, { value: 'noMatch', label: `Sin resultado ${noMatch.length}` }]} />
    )}>
      {items.length === 0 ? <Empty title="Nada por acá">No hay búsquedas en estas fechas.</Empty> : (
        <Paged key={show} items={items}>
          {(page) => (
            <ul className="vk-rows">
              {page.map((s) => (
                <li key={s.term}>
                  <span className={`vk-icon ${s.exact ? '' : s.total ? 'warn' : 'bad'}`} aria-hidden><IoSearchOutline /></span>
                  <span className="vk-grow"><b>{s.term}</b><span className="vk-sub">{times(s.times)} · {dayMonth(localDay(s.last))}</span></span>
                  <Outcome {...s} />
                </li>
              ))}
            </ul>
          )}
        </Paged>
      )}
    </Card>
  );
}
