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

export function usedDuring(intervals: Interval[], start: number, end: number): number {
  return intervals
    .filter((i) => start < i.end && end > i.start)
    .reduce((sum, i) => sum + i.quantity, 0);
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

    const free = args.totalUnits - usedDuring(intervals, t, t + duration);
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
  const used = new Map<string, number>();

  for (const slot of slots) {
    const start = new Date(slot.startTime);
    const lastIncl = new Date(new Date(slot.endTime).getTime() - 1);
    const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const last = new Date(lastIncl.getFullYear(), lastIncl.getMonth(), lastIncl.getDate());

    while (cursor.getTime() <= last.getTime()) {
      const iso = dateToStr(cursor);
      used.set(iso, (used.get(iso) ?? 0) + (slot.quantity ?? 1));
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  const free = new Map<string, number>();
  for (const d of dates) free.set(d.iso, totalUnits - (used.get(d.iso) ?? 0));
  return free;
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
