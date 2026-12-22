interface Option { value: string; label: string }
interface ControlProps { label: string; value: string; options: Option[]; onChange: (value: string) => void }

/** Dos o tres opciones a la vista, una elegida. */
export function Segmented({ label, value, options, onChange }: ControlProps) {
  return (
    <div className="activity-segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} className={o.value === value ? 'active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function MetricSelect({ label, value, options, onChange }: ControlProps) {
  return (
    <label className="activity-select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** Pasos de un recorrido, con su parte del total. El tercer número es cuántos son socios. */
export function Steps({ steps, total }: { steps: [string, number, number?][]; total: number }) {
  return steps.map(([label, n, team = 0]) => {
    const part = total ? Math.round((n / total) * 100) : 0;
    return (
      <div key={label} className="activity-step">
        <div><span>{label}</span><strong>{n} · {part}%</strong></div>
        <div className="activity-track">
          <span style={{ width: `${total ? ((n - team) / total) * 100 : 0}%` }} />
          {team > 0 && <span className="team" style={{ width: `${(team / total) * 100}%` }} />}
        </div>
        {team > 0 && <small className="activity-team-note">{team} {team === 1 ? 'socio' : 'socios'}</small>}
      </div>
    );
  });
}

/** team: qué parte del número es de los socios, con la marca amarilla. */
export function Tile({ label, value, detail, team }: { label: string; value: string | number; detail: string; team?: string }) {
  return (
    <div className="activity-card activity-tile">
      <span className="activity-tile-label">{label}</span>
      <span className="activity-tile-value">{value}</span>
      {team && <span className="activity-team-note">{team}</span>}
      <span className="activity-tile-detail">{detail}</span>
    </div>
  );
}
