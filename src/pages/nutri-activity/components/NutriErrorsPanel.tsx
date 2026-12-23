import { IoDesktopOutline } from 'react-icons/io5';
import { Card, Chip, Empty, lastTime, Loaded, type Metric, Paged, RowBones, times } from '../../../components/panel';
import type { ErrorsReport, Period } from '../../../services/appMetrics.service';
import type { BrowserErrorsReport } from '../../../services/nutriMetrics.service';
import { Problem, ServerErrors } from '../../statistics/components/ErrorsPanel';
import { DEVICES, screenName } from '../labels';

const BROWSER = { title: 'Qué falló en el navegador', note: 'Primero lo que más se repite' };

export function NutriErrorsPanel({ server, browser, period }: { server: Metric<ErrorsReport>; browser: Metric<BrowserErrorsReport>; period: Period }) {
  return (
    <>
      <ServerErrors metric={server} period={period} />
      <Card className="vk-below" {...BROWSER}>
        <Loaded metric={browser} skeleton={<RowBones rows={3} shape="icon" />}>
          {({ groups }) => (groups.length === 0 ? <Empty title="Ningún error en estas fechas" /> : (
            <Paged items={groups} size={6}>
              {(page) => (
                <ul className="vk-rows">
                  {page.map((g) => (
                    <Problem key={g.id} icon={<IoDesktopOutline />} title={g.message} side={g.kind === 'render' && <Chip tone="down">No muestra la pantalla</Chip>}
                      note={`${g.screen ? screenName(g.screen) : 'Pantalla desconocida'} · ${times(g.times)}${lastTime(g.last)}`}>
                      <p className="vk-sub">{[...g.browsers, ...g.devices.map((d) => DEVICES[d])].join(' · ')}</p>
                      {g.stack && <pre className="vk-code">{g.stack}</pre>}
                    </Problem>
                  ))}
                </ul>
              )}
            </Paged>
          ))}
        </Loaded>
      </Card>
    </>
  );
}
