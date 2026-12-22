import { IoOptionsOutline } from 'react-icons/io5';
import { PEOPLE_FIELDS, type PeopleField } from './people';
import { usePopover } from './usePopover';

export function FiltersMenu<K extends PeopleField>({ fields, value, onChange, onChooseTeam }: {
  fields: readonly K[]; value: Record<K, string>; onChange: (patch: Partial<Record<K, string>>) => void; onChooseTeam?: () => void;
}) {
  const { open, setOpen, box, button } = usePopover();
  const active = fields.filter((f) => value[f]).length;
  const set = (changed: readonly K[], to: string) => onChange(Object.fromEntries(changed.map((f) => [f, to])) as Partial<Record<K, string>>);
  return (
    <div className="vk-anchor" ref={box}>
      <button type="button" ref={button} className="vk-control" aria-expanded={open} onClick={() => setOpen(!open)}>
        <IoOptionsOutline aria-hidden />Filtros{active > 0 && <span className="vk-count">{active}</span>}
      </button>
      {open && (
        <>
          <div className="vk-scrim" onClick={() => setOpen(false)} />
          <div className="vk-pop vk-filters-pop" role="dialog" aria-label="Filtros">
            {fields.map((f) => (
              <label key={f}>{PEOPLE_FIELDS[f].label}
                <select value={value[f]} onChange={(e) => set([f], e.target.value)}>
                  <option value="">{PEOPLE_FIELDS[f].all}</option>
                  {Object.entries(PEOPLE_FIELDS[f].options).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                </select>
              </label>
            ))}
            {'platform' in value && !!value.platform && <p className="vk-sub">Quedan afuera las cuentas de las que no sabemos el teléfono (sobre todo las viejas).</p>}
            {(onChooseTeam || active > 0) && (
              <div className="vk-filters-foot">
                {onChooseTeam && <button type="button" className="vk-button" onClick={() => { setOpen(false); onChooseTeam(); }}>Elegir socios</button>}
                {active > 0 && <button type="button" className="vk-button" onClick={() => set(fields, '')}>Quitar filtros</button>}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
