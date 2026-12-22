import { IoOptionsOutline } from 'react-icons/io5';
import type { PeopleFilters } from '../../../services/appMetrics.service';
import { usePopover } from './usePopover';

const FIELDS = [
  { key: 'platform', label: 'Teléfono', options: [['', 'Todos'], ['ios', 'iPhone'], ['android', 'Android']] },
  { key: 'gender', label: 'Género', options: [['', 'Todos'], ['female', 'Femenino'], ['male', 'Masculino'], ['prefer-not-to-say', 'Prefiere no decirlo']] },
  { key: 'ageBucket', label: 'Edad', options: [['', 'Todas'], ['<18', 'Menos de 18'], ['18-24', '18 a 24'], ['25-34', '25 a 34'], ['35-44', '35 a 44'], ['45-54', '45 a 54'], ['55+', '55 o más']] },
] as const;

export function FiltersMenu({ value, onChange, onChooseTeam }: {
  value: PeopleFilters; onChange: (patch: Partial<PeopleFilters>) => void; onChooseTeam: () => void;
}) {
  const { open, setOpen, box, button } = usePopover();
  const active = FIELDS.filter((f) => value[f.key]).length;
  return (
    <div className="act-anchor" ref={box}>
      <button type="button" ref={button} className="act-control" aria-expanded={open} onClick={() => setOpen(!open)}>
        <IoOptionsOutline aria-hidden />Filtros{active > 0 && <span className="act-count">{active}</span>}
      </button>
      {open && (
        <>
          <div className="act-scrim" onClick={() => setOpen(false)} />
          <div className="act-pop act-filters-pop" role="dialog" aria-label="Filtros">
            {FIELDS.map((f) => (
              <label key={f.key}>{f.label}
                <select value={value[f.key]} onChange={(e) => onChange({ [f.key]: e.target.value })}>
                  {f.options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                </select>
              </label>
            ))}
            {value.platform && <p className="act-sub">Quedan afuera las cuentas de las que no sabemos el teléfono (sobre todo las viejas).</p>}
            <div className="act-filters-foot">
              <button type="button" className="act-button" onClick={() => { setOpen(false); onChooseTeam(); }}>Elegir socios</button>
              {active > 0 && <button type="button" className="act-button" onClick={() => onChange({ platform: '', gender: '', ageBucket: '' })}>Quitar filtros</button>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
