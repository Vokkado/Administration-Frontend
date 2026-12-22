import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { IoCalendarOutline, IoChevronBack, IoChevronDown, IoChevronForward } from 'react-icons/io5';
import type { Period } from '../../../services/appMetrics.service';
import {
  addDays, comparable, daysIn, fullDay, longDay, monthName, monthStart, presets, previousOf, rangeText, samePeriod, today, weekday,
} from './period';
import { count } from './text';
import { usePopover } from './usePopover';

const WEEK = ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'];
const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
/** Igual que en Activity.css: debajo de esto se ve un solo mes. */
const twoMonths = () => window.innerWidth > 900;
const firstMonth = (p: Period) => monthStart(p.to, twoMonths() ? -1 : 0);

/** El botón con las fechas y su panel: atajos y dos calendarios. No cambia nada hasta "Aplicar". */
export function PeriodPicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const { open, setOpen, box, button } = usePopover();
  const preset = presets().find((p) => samePeriod(p.period, value));
  const close = () => { setOpen(false); button.current?.focus(); };

  return (
    <div className="act-anchor act-dates" ref={box}>
      <button type="button" ref={button} className="act-control" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
        <IoCalendarOutline aria-hidden />
        <span className="act-dates-text">{preset ? <>{preset.label} <small>{rangeText(value)}</small></> : rangeText(value)}</span>
        <IoChevronDown aria-hidden className="act-caret" />
      </button>
      {open && (
        <>
          <div className="act-scrim" onClick={() => setOpen(false)} />
          <Calendar value={value} onCancel={close} onApply={(p) => { onChange(p); close(); }} />
        </>
      )}
    </div>
  );
}

function Calendar({ value, onApply, onCancel }: { value: Period; onApply: (p: Period) => void; onCancel: () => void }) {
  const [range, setRange] = useState(value);
  /** Ya se eligió el primer día y falta el segundo. */
  const [picking, setPicking] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [month, setMonth] = useState(() => firstMonth(value));
  const [focusDay, setFocusDay] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const now = today();

  useEffect(() => {
    // El atajo elegido puede quedar afuera de la fila en el celular.
    const chosen = panel.current?.querySelector<HTMLElement>('.act-presets [aria-pressed=true]');
    if (chosen?.parentElement) chosen.parentElement.scrollLeft = chosen.offsetLeft - 16;
    panel.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (focusDay) panel.current?.querySelector<HTMLElement>(`[data-day="${focusDay}"]`)?.focus({ preventScroll: true });
  }, [focusDay, month]);

  // Mientras se elige el segundo día, el rango sigue al mouse.
  const other = picking && hover ? hover : range.to;
  const shown: Period = range.from <= other ? { from: range.from, to: other } : { from: other, to: range.from };

  const pick = (day: string) => {
    setHover(null);
    if (!picking) { setRange({ from: day, to: day }); setPicking(true); return; }
    setRange(day < range.from ? { from: day, to: range.from } : { from: range.from, to: day });
    setPicking(false);
  };
  const choose = (p: Period) => { setRange(p); setPicking(false); setHover(null); setMonth(firstMonth(p)); };
  const move = (e: KeyboardEvent, day: string) => {
    const step = ARROWS[e.key];
    if (!step) return;
    e.preventDefault();
    const next = addDays(day, step);
    if (next > now) return;
    if (!panel.current?.querySelector(`[data-day="${next}"]`)) setMonth(monthStart(month, Math.sign(step)));
    setFocusDay(next);
  };

  const renderMonth = (start: string, back: boolean, forward: boolean) => {
    const days = Array.from({ length: Number(addDays(monthStart(start, 1), -1).slice(8)) }, (_, i) => addDays(start, i));
    return (
      <div className="act-month" key={start}>
        <div className="act-month-head">
          {back ? <button type="button" className="act-square" aria-label="Mes anterior" onClick={() => setMonth(monthStart(month, -1))}><IoChevronBack aria-hidden /></button> : <span className="act-square" />}
          <b>{monthName(start)} {start.slice(0, 4)}</b>
          {forward ? <button type="button" className="act-square" aria-label="Mes siguiente" disabled={monthStart(start, 1) > now} onClick={() => setMonth(monthStart(month, 1))}><IoChevronForward aria-hidden /></button> : <span className="act-square" />}
        </div>
        <div className="act-week" aria-hidden>{WEEK.map((d) => <span key={d}>{d}</span>)}</div>
        <div className="act-week">
          {days.map((day, i) => {
            const at = weekday(day);
            const inside = day >= shown.from && day <= shown.to;
            const state = [
              inside && 'in', day === shown.from && 'from', day === shown.to && 'to', day === now && 'today',
              (at === 0 || i === 0) && 'left', (at === 6 || i === days.length - 1) && 'right',
            ].filter(Boolean).join(' ');
            return (
              <button key={day} type="button" data-day={day} className={`act-day ${state}`} disabled={day > now} aria-label={longDay(day)} aria-pressed={inside}
                style={i === 0 ? { gridColumnStart: at + 1 } : undefined} onClick={() => pick(day)} onKeyDown={(e) => move(e, day)}
                onPointerEnter={(e) => { if (picking && e.pointerType === 'mouse') setHover(day); }}>
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="act-pop act-calendar" role="dialog" aria-label="Elegir fechas" ref={panel} tabIndex={-1}>
      <div className="act-presets">
        {presets().map((p) => (
          <button key={p.label} type="button" aria-pressed={!picking && samePeriod(p.period, range)} onClick={() => choose(p.period)}>{p.label}</button>
        ))}
      </div>
      <div className="act-months-box">
        <div className="act-ends">
          <div className={picking ? '' : 'on'}><small>Desde</small><b>{fullDay(shown.from)}</b></div>
          <IoChevronForward aria-hidden />
          <div className={picking ? 'on' : ''}><small>Hasta</small><b>{picking && !hover ? 'Elegí el día' : fullDay(shown.to)}</b></div>
        </div>
        <div className="act-months">
          {twoMonths() ? [renderMonth(month, true, false), renderMonth(monthStart(month, 1), false, true)] : renderMonth(month, true, true)}
        </div>
      </div>
      <div className="act-calendar-foot">
        <p aria-live="polite">
          <b>{count(daysIn(shown), 'día', 'días')}</b>
          {comparable(shown) ? `Se compara con ${rangeText(previousOf(shown))}` : 'Sin comparar: no hay datos de antes'}
        </p>
        <button type="button" className="act-button" onClick={onCancel}>Cancelar</button>
        <button type="button" className="act-button main" onClick={() => onApply(range)}>Aplicar</button>
      </div>
    </div>
  );
}
