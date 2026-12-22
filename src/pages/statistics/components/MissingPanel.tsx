import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IoBarcodeOutline, IoSearchOutline } from 'react-icons/io5';
import type { MissingReport } from '../../../services/appMetrics.service';
import { Card, Chip, Empty, Loaded, Paged, Segmented } from './ActivityBits';
import { splitMissing } from './missing';
import { dayMonth, localDay } from './period';
import { count, number, times } from './text';
import type { Metric } from './useMetric';

export function MissingPanel({ metric }: { metric: Metric<MissingReport> }) {
  return <Loaded metric={metric}>{(data) => <Content data={data} />}</Loaded>;
}

function Content({ data }: { data: MissingReport }) {
  const { missing, loaded, scale, noMatch } = splitMissing(data);
  const total = missing.length + loaded.length;
  const part = total ? Math.round((loaded.length / total) * 100) : 0;
  return (
    <>
      <section className="act-card act-progress">
        <div><strong>{number(loaded.length)} de {number(total)}</strong><p className="act-sub">códigos que no teníamos ya están cargados</p></div>
        <div className="act-track" role="img" aria-label={`${part} % cargado`}><i style={{ width: `${part}%` }} /></div>
        <b>{part} %</b>
      </section>
      <div className="act-grid two">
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
      {show === 'scale' && <p className="act-sub">Los imprime el súper al pesar: cambian en cada compra y no se pueden cargar.</p>}
      {items.length === 0 ? <Empty title="Nada por acá">No hay códigos en estas fechas.</Empty> : (
        <Paged key={show} items={items}>
          {(page) => (
            <ul className="act-rows">
              {page.map((b) => (
                <li key={b.barcode}>
                  <span className="act-icon" aria-hidden><IoBarcodeOutline /></span>
                  <span className="act-grow"><b>{b.productId ? b.productName || 'Sin nombre' : b.barcode}</b><span className="act-sub">{b.productId && `${b.barcode} · `}{times(b.times)} · {dayMonth(localDay(b.last))}</span></span>
                  {show === 'missing' && <Link className="act-button" to={`/products?nuevo=${encodeURIComponent(b.barcode)}`}>Cargar</Link>}
                  {b.productId && <Link className="act-button" to={`/validation/${b.productId}`}>Ver ficha</Link>}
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
            <ul className="act-rows">
              {page.map((s) => (
                <li key={s.term}>
                  <span className={`act-icon ${s.exact ? '' : s.total ? 'warn' : 'bad'}`} aria-hidden><IoSearchOutline /></span>
                  <span className="act-grow"><b>{s.term}</b><span className="act-sub">{times(s.times)} · {dayMonth(localDay(s.last))}</span></span>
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
