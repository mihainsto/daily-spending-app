// All dates are local calendar dates as 'YYYY-MM-DD' strings; months are 'YYYY-MM'.
// Never use toISOString() for these: it converts to UTC and shifts the day.

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

export function currentMonth(now: Date = new Date()): string {
  return monthOf(todayISO(now));
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthStart(month: string): string {
  return `${month}-01`;
}

export function monthEnd(month: string): string {
  return `${month}-${pad(daysInMonth(month))}`;
}

export function dateInMonth(month: string, day: number): string {
  return `${month}-${pad(day)}`;
}

export function monthLabel(month: string, opts: { short?: boolean } = {}): string {
  return parseISODate(monthStart(month)).toLocaleDateString(undefined, {
    month: opts.short ? 'short' : 'long',
    year: 'numeric',
  });
}

export function monthName(month: string): string {
  return parseISODate(monthStart(month)).toLocaleDateString(undefined, { month: 'long' });
}

export function dayLabel(iso: string, now: Date = new Date()): string {
  const today = todayISO(now);
  if (iso === today) return 'Today';
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  if (iso === toISODate(y)) return 'Yesterday';
  return parseISODate(iso).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

/** Monday-first weekday index 0..6 for the first day of the month. */
export function firstWeekdayMondayFirst(month: string): number {
  const js = parseISODate(monthStart(month)).getDay(); // 0 = Sunday
  return (js + 6) % 7;
}
