import { useState, type ReactNode } from 'react';
import { IoChevronDown, IoPhonePortraitOutline, IoWarningOutline } from 'react-icons/io5';
import {
  agoText, Bone, Card, ChartBones, Chip, count, dayMonth, duration, Empty, lastTime, LineChart, Loaded, longDay, type Metric, number, Paged,
  rangeText, RowBones, times, today, useMetric,
} from '../../../components/panel';
import { AppMetricsService, type ErrorsReport, type Period } from '../../../services/appMetrics.service';

/** Los errores más comunes, en palabras. El resto se muestra como lo escribió el servidor. */
const PROBLEMS: [RegExp, string][] = [
  [/registrar dispositivo/i, 'No se pudo registrar un teléfono para los avisos'],
  [/connection slots|too many clients/i, 'La base se quedó sin conexiones'],
  [/invalid input syntax for type uuid/i, 'Llegó un código interno inválido'],
  [/not allowed by cors/i, 'Un sitio no autorizado quiso usar el servidor'],
  [/operator does not exist|syntax error at/i, 'Una consulta a la base estaba mal escrita'],
  [/timeout|timed out/i, 'Tardó demasiado y se cortó'],
];
const SLOW = { title: 'Lo que más demora', note: '1 de cada 20 veces tarda más que esto. Solo lo que se usó 10 veces o más.' };
const REQUESTS: [RegExp, string][] = [
  [/analyze-images$/, 'Leer las fotos de un producto'],
  [/analyze-enriched$/, 'Analizar un producto con más datos'],
  [/analyze-from-cover$/, 'Analizar desde la portada'],
  [/generate-text$/, 'Escribir el texto del veredicto'],
  [/ai\/extract$/, 'Leer la etiqueta al validar'],
  [/ai\/orient$/, 'Enderezar las fotos al validar'],
  [/ai\/map$/, 'Buscar los ingredientes en el catálogo al validar'],
  [/ai\/sources$/, 'Buscar fuentes al validar'],
  [/suggest-category$/, 'Sugerir la categoría al validar'],
  [/validation\/[^/]+\/approve$/, 'Validar un producto'],
  [/suggest-attributes$/, 'Sugerir atributos de un ingrediente'],
  [/metrics\/errors$/, 'Leer los errores de esta pantalla'],
  [/alternatives$/, 'Buscar alternativas a un producto'],
  [/\/prices/, 'Ver precios'],
  // Los de la web de nutricionistas. El orden importa: primero los más específicos.
  [/\/dashboard\/?$/, 'Abrir el inicio'],
  [/api\/statistics\/?$/, 'Abrir las estadísticas'],
  [/billing\/me$/, 'Ver el plan de la cuenta'],
  [/audit-logs/, 'Ver el historial de cambios'],
  [/profile\/branding$/, 'Datos para documentos'],
  [/profile\/(preferences|seen-notices)$/, 'Preferencias de la cuenta'],
  [/consultations\/:id\/assessment/, 'Evaluación de la consulta'],
  [/consultations\/:id\/intervention$/, 'Intervención de la consulta'],
  [/consultations\/:id\/prescription$/, 'Plan alimentario de la consulta'],
  [/anthropometry$/, 'Antropometría'],
  [/\/labs$/, 'Análisis de laboratorio'],
  [/diagnoses$/, 'Diagnósticos'],
  [/api\/patients\/?$/, 'Lista de pacientes'],
  [/api\/patients\/:id$/, 'Ficha de un paciente'],
  [/api\/appointments\/?$/, 'Turnos'],
  [/pes-taxonomy/, 'Lista de diagnósticos para elegir'],
];
const inWords = (list: [RegExp, string][], text: string) => list.find(([pattern]) => pattern.test(text))?.[1];
/** Los ids largos no dicen nada: se muestran como "…". */
const shortPath = (path: string) => path.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, '…').replace(/^\/api/, '') || '/';
/** Se redondea para abajo: con un solo error no puede decir 100 %. */
const okRate = (errors: number, requests: number) => (requests
  ? `${(Math.floor((1 - errors / requests) * 10000) / 100).toFixed(2).replace('.', ',')} %` : '–');

export function ErrorsPanel({ server, period }: { server: Metric<ErrorsReport>; period: Period }) {
  return (
    <>
      <ServerErrors metric={server} period={period} />
      <Phones period={period} />
    </>
  );
}

/** Qué respondió mal el servidor y qué demora. También la usa la actividad de Vokkado Nutri, con sus propios pedidos. */
export function ServerErrors({ metric, period }: { metric: Metric<ErrorsReport>; period: Period }) {
  return (
    <Loaded metric={metric} skeleton={(
      <>
        <div className="vk-grid two">
          <Card title="El servidor respondió bien">
            <p className="vk-big"><Bone width="4.4ch" /></p>
            <p className="vk-sub"><Bone width="72%" /></p>
            <p className="vk-sub vk-speed"><Bone width="64%" /></p>
          </Card>
          <Card title="Errores por día"><ChartBones small /></Card>
        </div>
        <div className="vk-grid two top vk-below">
          <Card title="Qué falló en el servidor"><RowBones rows={6} shape="icon" pager /></Card>
          <Card {...SLOW}>
            {[88, 80, 72, 66, 52, 44, 36, 30].map((w) => (
              <div key={w} className="vk-slow"><span><Bone width={`${w / 2 + 30}%`} /></span><div className="vk-track"><i className="vk-block" style={{ width: `${w}%` }} /></div><b><Bone width="40px" /></b></div>
            ))}
          </Card>
        </div>
      </>
    )}>
      {(data) => <Server data={data} period={period} />}
    </Loaded>
  );
}

function Server({ data, period }: { data: ErrorsReport; period: Period }) {
  // A veces el servidor contesta mal sin guardar el motivo: se dice, para que la lista sume lo mismo que el total.
  const unexplained = data.errors - data.problems.reduce((sum, p) => sum + p.count, 0);
  const slowest = Math.max(1, ...data.slow.map((s) => s.p95));
  return (
    <>
      <div className="vk-grid two">
        <Card title="El servidor respondió bien">
          <p className="vk-big">{okRate(data.errors, data.requests)}</p>
          <p className="vk-sub">{count(data.errors, 'error', 'errores')} en {count(data.requests, 'pedido', 'pedidos')} · {rangeText(period)}</p>
          {data.requests > 0 && <p className="vk-sub vk-speed">Lo normal tarda {duration(data.p50)}. 1 de cada 20 pedidos tarda más de {duration(data.p95)}.</p>}
        </Card>
        <Card title="Errores por día">
          {data.byDay.length === 0 ? <Empty title="No hay pedidos en estas fechas" /> : (
            <LineChart small name="Errores por día" live={period.to === today()} points={data.byDay.map((d) => ({
              key: d.day, label: dayMonth(d.day), value: d.errors,
              tip: <><span>{longDay(d.day)}</span><b>{count(d.errors, 'error', 'errores')}</b><span>en {number(d.requests)} pedidos</span></>,
            }))} />
          )}
        </Card>
      </div>
      <div className="vk-grid two top vk-below">
        <Card title="Qué falló en el servidor">
          {data.problems.length === 0 ? <Empty title={data.errors ? 'Los errores de estas fechas no guardaron el motivo' : 'Ningún error en estas fechas'} /> : (
            <Paged items={data.problems} size={6}>
              {(page) => (
                <ul className="vk-rows">
                  {page.map((p) => (
                    <Problem key={`${p.method}-${p.path}-${p.message}`} icon={<IoWarningOutline />} title={inWords(PROBLEMS, p.message) ?? p.message}
                      note={`${times(p.count)}${p.users ? ` · ${count(p.users, 'persona', 'personas')}` : ''}${lastTime(p.last)}`}>
                      <p className="vk-code">{p.method} {shortPath(p.path)}<br />{p.message}</p>
                    </Problem>
                  ))}
                </ul>
              )}
            </Paged>
          )}
          {data.problems.length > 0 && data.problems.length < 30 && unexplained > 0 && <p className="vk-sub vk-after">Y {count(unexplained, 'error más, que no guardó', 'errores más, que no guardaron')} el motivo.</p>}
        </Card>
        <Card {...SLOW}>
          {data.slow.length === 0 ? <Empty title="Nada se usó tanto en estas fechas" /> : data.slow.slice(0, 8).map((s) => (
            <div key={`${s.method}-${s.route}`} className="vk-slow" title={`${s.method} ${shortPath(s.route)} · ${times(s.count)}`}>
              <span>{inWords(REQUESTS, s.route) ?? shortPath(s.route)}</span>
              <div className="vk-track"><i style={{ width: `${(s.p95 / slowest) * 100}%` }} /></div>
              <b>{duration(s.p95)}</b>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}

export function Problem({ icon, title, note, side, children }: { icon: ReactNode; title: string; note: string; side?: ReactNode; children: ReactNode }) {
  return (
    <li>
      <details className="vk-details">
        <summary>
          <span className="vk-icon bad" aria-hidden>{icon}</span>
          <span className="vk-grow"><b>{title}</b><span className="vk-sub">{note}</span></span>
          {side}<IoChevronDown aria-hidden className="vk-caret" />
        </summary>
        {children}
      </details>
    </li>
  );
}

/** Lo que falló dentro del teléfono, agrupado: el mismo mensaje en la misma pantalla es un solo error. */
function Phones({ period }: { period: Period }) {
  const [version, setVersion] = useState('');
  const report = useMetric(`${period.from}|${period.to}|${version}`, () => AppMetricsService.getPhoneErrors(period, version), 'No se pudieron cargar los errores del teléfono. Probá de nuevo en unos segundos.');
  const versions = report.data?.versions ?? [];
  return (
    <Card className="vk-below" title="Qué falló en el teléfono" note="Primero los que cierran la app. Los mandan las versiones que ya traen este registro." side={versions.length > 1 && (
      <select className="vk-select" aria-label="Versión de la app" value={version} onChange={(e) => setVersion(e.target.value)}>
        <option value="">Todas las versiones</option>
        {versions.map((v) => <option key={v.version} value={v.version}>{v.version} ({v.times})</option>)}
      </select>
    )}>
      <Loaded metric={report} skeleton={<div className="vk-shine"><RowBones rows={3} shape="icon" /></div>}>
        {({ groups }) => (groups.length === 0 ? <Empty title="Ningún error en estas fechas" /> : (
          <Paged key={version} items={groups} size={6}>
            {(page) => (
              <ul className="vk-rows">
                {page.map((g) => (
                  <Problem key={g.id} icon={<IoPhonePortraitOutline />} title={g.message} side={g.fatal && <Chip tone="down">Cierra la app</Chip>}
                    note={`${g.screen ? `Pantalla ${g.screen}` : 'Pantalla desconocida'} · ${times(g.times)}${lastTime(g.last)}`}>
                    <p className="vk-sub">{[g.versions.length > 0 && `Versión ${g.versions.join(', ')}`, g.systems.join(', '), g.devices.join(', '), g.users > 0 && count(g.users, 'persona', 'personas'), `primera vez: ${agoText(g.first)}`].filter(Boolean).join(' · ')}</p>
                    {g.stack && <pre className="vk-code">{g.stack}</pre>}
                  </Problem>
                ))}
              </ul>
            )}
          </Paged>
        ))}
      </Loaded>
    </Card>
  );
}
