import type { Period, SeriesGroup } from '../../services/appMetrics.service';

/** Días como "AAAA-MM-DD": se comparan como texto y no dependen de la hora de la computadora. */
export const ZONE = 'America/Montevideo';
/** Primer día con escaneos guardados: antes no hay con qué comparar. */
export const FIRST_DAY = '2026-07-08';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const DAY_MS = 86_400_000;

const ms = (day: string) => Date.parse(`${day}T00:00:00Z`);
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

export const localDay = (at: string | Date) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date(at));
export const today = () => localDay(new Date());
export const addDays = (day: string, n: number) => iso(ms(day) + n * DAY_MS);
/** 0 = lunes. */
export const weekday = (day: string) => (new Date(ms(day)).getUTCDay() + 6) % 7;
export const monthStart = (day: string, months = 0) => iso(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1 + months, 1));
export const daysIn = (p: Period) => Math.round((ms(p.to) - ms(p.from)) / DAY_MS) + 1;
export const previousOf = (p: Period): Period => ({ from: addDays(p.from, -daysIn(p)), to: addDays(p.from, -1) });
/** El período anterior, si hay datos de todo ese tiempo. */
export const comparable = (p: Period) => previousOf(p).from >= FIRST_DAY;

export const monthName = (day: string) => MONTHS[Number(day.slice(5, 7)) - 1];
export const dayMonth = (day: string) => `${Number(day.slice(8))} ${monthName(day).slice(0, 3)}`;
export const longDay = (day: string) => `${WEEKDAYS[weekday(day)]} ${dayMonth(day)}`;
export const fullDay = (day: string) => `${dayMonth(day)} ${day.slice(0, 4)}`;
export const rangeText = ({ from, to }: Period) => {
  if (from === to) return fullDay(from);
  return `${from.slice(0, 4) === to.slice(0, 4) ? dayMonth(from) : fullDay(from)} – ${fullDay(to)}`;
};

/** Un punto del gráfico: el día, el mes entero o de qué día a qué día. */
export function whenText({ start, end }: { start: string; end: string }) {
  if (start === end) return longDay(start);
  const wholeMonth = start === monthStart(start) && end === addDays(monthStart(start, 1), -1);
  return wholeMonth ? `${monthName(start)} ${start.slice(0, 4)}` : `${dayMonth(start)} al ${dayMonth(end)}`;
}

/** "Hoy", "Ayer" o la fecha. */
export function agoText(at: string) {
  const day = localDay(at);
  if (day === today()) return 'Hoy';
  return day === addDays(today(), -1) ? 'Ayer' : dayMonth(day);
}
export const hourText = (at: string) => new Date(at).toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONE });

/** Para sumar al final de un renglón. */
export const lastTime = (at: string | null) => (at ? ` · último: ${agoText(at)}, ${hourText(at)}` : '');

/** Con lo que arranca la pantalla. Doce meses y no "este año": en enero quedaría casi vacío. */
export const lastYear = (): Period => ({ from: addDays(today(), -364), to: today() });

export function presets(): { label: string; period: Period }[] {
  const to = today();
  const monday = addDays(to, -weekday(to));
  const last = (n: number) => ({ from: addDays(to, 1 - n), to });
  return [
    { label: 'Hoy', period: last(1) },
    { label: 'Ayer', period: { from: addDays(to, -1), to: addDays(to, -1) } },
    { label: 'Últimos 7 días', period: last(7) },
    { label: 'Últimos 30 días', period: last(30) },
    { label: 'Últimos 90 días', period: last(90) },
    { label: 'Esta semana', period: { from: monday, to } },
    { label: 'Semana pasada', period: { from: addDays(monday, -7), to: addDays(monday, -1) } },
    { label: 'Este mes', period: { from: monthStart(to), to } },
    { label: 'Mes pasado', period: { from: monthStart(to, -1), to: addDays(monthStart(to), -1) } },
    { label: 'Este año', period: { from: `${to.slice(0, 4)}-01-01`, to } },
    { label: 'Últimos 12 meses', period: lastYear() },
  ];
}
export const samePeriod = (a: Period, b: Period) => a.from === b.from && a.to === b.to;

/** Cómo conviene agrupar según el largo. */
export const defaultGroup = (p: Period): SeriesGroup => (daysIn(p) <= 31 ? 'day' : daysIn(p) <= 190 ? 'week' : 'month');
