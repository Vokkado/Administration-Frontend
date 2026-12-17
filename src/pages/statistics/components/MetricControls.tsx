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

/** Pasos de un recorrido, con su parte del total. */
export function Steps({ steps, total }: { steps: [string, number][]; total: number }) {
  return steps.map(([label, n]) => {
    const part = total ? Math.round((n / total) * 100) : 0;
    return (
      <div key={label} className="activity-step">
        <div><span>{label}</span><strong>{n} · {part}%</strong></div>
        <div className="activity-track"><span style={{ width: `${part}%` }} /></div>
      </div>
    );
  });
}

export function Tile({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return (
    <div className="activity-card activity-tile">
      <span className="activity-tile-label">{label}</span>
      <span className="activity-tile-value">{value}</span>
      <span className="activity-tile-detail">{detail}</span>
    </div>
  );
}
