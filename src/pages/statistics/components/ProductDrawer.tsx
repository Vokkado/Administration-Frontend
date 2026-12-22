import { Link } from 'react-router-dom';
import {
  ChartBones, Drawer, FigureBones, Figures, Loaded, MonthChart, ProductPhoto, Pyramid, PyramidBones, rangeText, Stack,
  StackBones, useMetric,
} from '../../../components/panel';
import { SCORE_COLORS, scoreColor } from '../../../constants/scoreColors';
import { StatisticsService, type ProductDetail, type RankedProduct, type StatsFilters } from '../../../services/statistics.service';
import { VERDICT_NAMES, verdictParts } from './scores';

export function Score({ score, approximate }: Pick<RankedProduct, 'score' | 'approximate'>) {
  const color = scoreColor(score);
  return (
    <span className={`vk-score${color === SCORE_COLORS.medium ? ' dark' : ''}`} style={{ background: color }} title={score === null ? 'Sin puntaje' : approximate ? 'Puntaje aproximado' : 'Puntaje'}>
      {score === null ? '–' : `${approximate ? '≈' : ''}${Math.round(score)}`}
    </span>
  );
}

export function ProductDrawer({ product, filters, onClose }: { product: RankedProduct; filters: StatsFilters; onClose: () => void }) {
  const detail = useMetric(`${product.id}|${JSON.stringify(filters)}`, () => StatisticsService.getProduct(product.id, filters), 'No se pudo cargar este producto. Probá de nuevo en unos segundos.');
  return (
    <Drawer label={product.name} onClose={onClose}>
      <div className="vk-drawer-head">
        <ProductPhoto src={product.image} big />
        <div><h2>{product.name}</h2><p className="vk-sub">{[product.brand, detail.data?.product.barcode].filter(Boolean).join(' · ')}</p></div>
      </div>
      <div className="vk-facts">
        <Score {...product} />
        {product.type && <span>{product.type}</span>}
        <span className={product.validated ? undefined : 'warn'}>{product.validated ? 'Validado' : 'Sin validar'}</span>
      </div>
      <p className="vk-sub">{rangeText(filters.period)}</p>
      <Loaded metric={detail} skeleton={(
        <div className="vk-shine">
          <FigureBones names={['Escaneos', 'Personas', 'Veces al carrito']} />
          <h3>Escaneos por mes</h3>
          <ChartBones small />
          <h3>Qué les dijo la app</h3>
          <StackBones names={VERDICT_NAMES} />
          <h3>Quiénes lo escanearon</h3>
          <PyramidBones />
        </div>
      )}>
        {(data) => <Detail data={data} />}
      </Loaded>
      <div className="vk-actions"><Link className="vk-button main" to={`/validation/${product.id}`}>{product.validated ? 'Ver ficha' : 'Validar'}</Link></div>
    </Drawer>
  );
}

function Detail({ data: { stats, months, verdicts, people } }: { data: ProductDetail }) {
  return (
    <>
      <Figures items={[[stats.scans, 'Escaneos'], [stats.people, stats.people === 1 ? 'Persona' : 'Personas'], [stats.toCart, 'Veces al carrito']]} />
      <h3>Escaneos por mes</h3>
      <MonthChart months={months} />
      <h3>Qué les dijo la app</h3>
      <Stack items={verdictParts(verdicts)} />
      <h3>Quiénes lo escanearon</h3>
      <Pyramid data={people} />
    </>
  );
}
