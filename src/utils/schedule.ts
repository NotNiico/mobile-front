import type { BusinessHours } from '../types/api';

export const DAYS_AHEAD = 60;

export function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function dateToStr(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayDateStr() {
  return dateToStr(new Date());
}

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function formatMinutes(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function formatDuration(minutes: number): string {
  if (minutes % 60 === 0) return minutes === 60 ? '1 hora' : `${minutes / 60} horas`;
  if (minutes > 60) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return `${minutes} minutos`;
}

export function formatDays(days: number): string {
  return days === 1 ? '1 día' : `${days} días`;
}

export interface DateCell {
  iso: string;
  weekday: string;
  day: number;
  month: number;
  dow: number;
}

export function buildDates(count: number): DateCell[] {
  const base = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    return {
      iso: dateToStr(d),
      weekday: d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', ''),
      day: d.getDate(),
      month: d.getMonth() + 1,
      dow: d.getDay(),
    };
  });
}

export function dayLabel(cell: DateCell): string {
  return `${cell.weekday} ${pad(cell.day)}/${pad(cell.month)}`;
}

export function scheduleFor(schedule: BusinessHours[], dow: number) {
  return schedule.find((h) => h.dayOfWeek === dow);
}

export function isClosed(schedule: BusinessHours[], dow: number): boolean {
  return schedule.length > 0 && !scheduleFor(schedule, dow)?.isOpen;
}

export function toServerTime(dateStr: string, minutes: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, minutes, 0).toISOString().slice(0, 19);
}

export function dayRangeServer(dateStr: string): { from: string; to: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return {
    from: new Date(y, m - 1, d, 0, 0, 0).toISOString().slice(0, 19),
    to: new Date(y, m - 1, d + 1, 0, 0, 0).toISOString().slice(0, 19),
  };
}

export function windowRangeServer(days: number): { from: string; to: string } {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + days);
  return { from: from.toISOString().slice(0, 19), to: to.toISOString().slice(0, 19) };
}

export interface Interval {
  start: number;
  end: number;
  quantity: number;
}

export function busyIntervalsFor(
  dateStr: string,
  slots: { startTime: string; endTime: string; quantity: number | null }[],
): Interval[] {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dayStart = new Date(y, m - 1, d, 0, 0, 0).getTime();
  return slots
    .map((slot) => ({
      start: Math.max(0, (new Date(slot.startTime).getTime() - dayStart) / 60000),
      end: Math.min(1440, (new Date(slot.endTime).getTime() - dayStart) / 60000),
      quantity: slot.quantity ?? 1,
    }))
    .filter((i) => i.end > i.start);
}

export function peakUsedDuring(intervals: Interval[], start: number, end: number): number {
  const overlapping = intervals.filter((i) => start < i.end && end > i.start);
  if (overlapping.length === 0) return 0;

  const instants = new Set<number>([start]);
  for (const i of overlapping) if (i.start > start) instants.add(i.start);

  let peak = 0;
  for (const t of instants) {
    let load = 0;
    for (const i of overlapping) if (i.start <= t && i.end > t) load += i.quantity;
    peak = Math.max(peak, load);
  }
  return peak;
}

export function isPastOn(dateStr: string, minutes: number): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, minutes, 0).getTime() < Date.now();
}

export interface Slot {
  start: number;
  end: number;
  label: string;
}

export function buildDurationOptions(step: number, maxDuration: number, dayWindow: number): number[] {
  const cap = Math.min(maxDuration, dayWindow);
  const options: number[] = [];
  for (let d = step; d <= cap; d += step) options.push(d);
  return options;
}

export function buildSlots(args: {
  dateStr: string;
  duration: number;
  step: number;
  openMinutes: number;
  closeMinutes: number;
  intervals: Interval[];
  totalUnits: number;
  quantity: number;
  showUnits: boolean;
}): Slot[] {
  const { dateStr, duration, step, openMinutes, closeMinutes, intervals } = args;
  const out: Slot[] = [];

  for (let t = openMinutes; t + duration <= closeMinutes; t += step) {
    if (isPastOn(dateStr, t)) continue;

    const free = args.totalUnits - peakUsedDuring(intervals, t, t + duration);
    if (free < args.quantity) continue;

    const range = `${formatMinutes(t)} - ${formatMinutes(t + duration)}`;
    out.push({
      start: t,
      end: t + duration,
      label: args.showUnits ? `${range} · ${free} disponible${free !== 1 ? 's' : ''}` : range,
    });
  }

  return out;
}

export function freeUnitsByDay(
  dates: DateCell[],
  slots: { startTime: string; endTime: string; quantity: number | null }[],
  totalUnits: number,
): Map<string, number> {
  const free = new Map<string, number>();
  for (const d of dates) {
    const intervals = busyIntervalsFor(d.iso, slots);
    free.set(d.iso, totalUnits - peakUsedDuring(intervals, 0, 1440));
  }
  return free;
}

export function bestFreeInDay(args: {
  intervals: Interval[];
  totalUnits: number;
  openMinutes: number;
  closeMinutes: number;
  step: number;
}): number {
  const { intervals, totalUnits, openMinutes, closeMinutes, step } = args;
  if (step <= 0 || closeMinutes - openMinutes < step) return 0;

  let best = 0;
  for (let t = openMinutes; t + step <= closeMinutes; t += step) {
    best = Math.max(best, totalUnits - peakUsedDuring(intervals, t, t + step));
  }
  return best;
}

export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const start = new Date(ay, am - 1, ad).getTime();
  const end = new Date(by, bm - 1, bd).getTime();
  return Math.round((end - start) / 86400000) + 1;
}

export function ddmm(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}
