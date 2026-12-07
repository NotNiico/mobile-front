export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  if (isSameDay(d, today)) return 'Hoy';
  if (isSameDay(d, tomorrow)) return 'Mañana';

  return d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

export function formatRange(start: string, end: string): string {
  if (!isSameDay(new Date(start), new Date(end))) {
    return `${formatDateShort(start)} · ${formatTime(start)} — ${formatDateShort(end)} · ${formatTime(end)}`;
  }
  return `${formatDateShort(start)} · ${formatTime(start)} — ${formatTime(end)}`;
}
