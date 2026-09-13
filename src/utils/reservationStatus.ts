import type { Reservation, ReservationStatus } from '../types/api';
import type { Theme } from '../theme';

export type DisplayStatus = ReservationStatus | 'Completed';

export const STATUS_LABELS: Record<DisplayStatus, string> = {
  Confirmed: 'Confirmada',
  Completed: 'Terminada',
  Expired: 'Terminada',
  Pending: 'Pendiente',
  Rejected: 'Rechazada',
  Cancelled: 'Cancelada',
};

export function displayStatus(r: Pick<Reservation, 'status' | 'endTime'>): DisplayStatus {
  if (r.status === 'Expired') return 'Completed';

  const active = r.status === 'Confirmed' || r.status === 'Pending';
  return active && new Date(r.endTime).getTime() < Date.now() ? 'Completed' : r.status;
}

export function statusColor(status: DisplayStatus, theme: Theme): string {
  const map: Record<DisplayStatus, string> = {
    Confirmed: theme.colors.success,
    Completed: theme.colors.textSecondary,
    Expired: theme.colors.textSecondary,
    Pending: theme.colors.warning,
    Rejected: theme.colors.error,
    Cancelled: theme.colors.error,
  };
  return map[status] ?? theme.colors.textMuted;
}
