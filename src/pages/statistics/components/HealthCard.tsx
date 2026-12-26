import { Bars, BarBones, Card, dayMonth, Empty, number, percent } from '../../../components/panel';
import type { ActivityReport } from '../../../services/appMetrics.service';

const CARD = { title: 'Preguntas de salud', note: 'De los que se registraron en estas fechas y miraron un producto. Se cuenta si contestaron, nunca qué.' };
const SECTIONS = [{ key: 'conditions', label: 'Condiciones' }, { key: 'allergies', label: 'Alergias' }, { key: 'diets', label: 'Dietas' }] as const;
const SOURCES = [{ key: 'section', text: 'cargando algo' }, { key: 'button', text: 'con “No tengo”' }, { key: 'other', text: 'al registrarse' }] as const;
const STEPS = ['Tocaron “Completar mi perfil”', 'Volvieron al producto', 'Cerraron el recordatorio'];

/** Cuántos contestan cada pregunta de salud, por dónde, y qué tocan en el camino. */
export function HealthCard({ health, scanned }: { health: NonNullable<ActivityReport['health']>; scanned: number }) {
  return (
    <Card className="vk-below" {...CARD}>
      <div className="vk-grid two top">
        <div>
          {scanned === 0 ? <Empty title="Ninguno miró un producto todavía" /> : SECTIONS.map(({ key, label }) => {
            const by = health.sections[key];
            const total = by.button + by.section + by.other;
            const detail = SOURCES.filter((s) => by[s.key] > 0).map((s) => `${number(by[s.key])} ${s.text}`).join(' · ');
            return (
              <div key={key} className="vk-bar">
                <div><span>{label}</span><b>{number(total)} · {percent(total, scanned)}</b></div>
                <div className="vk-track thin">{total > 0 && <i style={{ width: `${(total / scanned) * 100}%` }} />}</div>
                {detail && <p className="vk-sub vk-under">{detail}</p>}
              </div>
            );
          })}
        </div>
        <div>
          {health.since === null ? <Empty title="En el camino">Se mide desde la próxima versión de la app.</Empty> : (
            <>
              <Bars items={[health.opened, health.back, health.dismissed].map((value, i) => ({ label: STEPS[i], value }))} />
              <p className="vk-sub vk-after">Son veces, no personas: no se guarda quién. No cambian con los filtros de edad, género y teléfono. Se miden desde el {dayMonth(health.since)}.</p>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

export function HealthBones() {
  return (
    <Card className="vk-below" {...CARD}>
      <div className="vk-grid two top">
        <div><BarBones names={SECTIONS.map((s) => s.label)} /></div>
        <div><BarBones names={STEPS} /></div>
      </div>
    </Card>
  );
}
