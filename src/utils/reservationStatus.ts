import type { Reservation, ReservationStatus } from '../types/api';
import type { Theme } from '../theme';

export type DisplayStatus = ReservationStatus | 'Completed';

export const STATUS_LABELS: Record<DisplayStatus, string> = {
  Confirmed: 'Confirmada',
  Completed: 'Terminada',
  Expired: 'Vencida',
  Pending: 'Pendiente',
  Rejected: 'Rechazada',
  Cancelled: 'Cancelada',
};

export function displayStatus(r: Pick<Reservation, 'status' | 'startTime' | 'endTime'>): DisplayStatus {
  if (r.status === 'Pending' && new Date(r.startTime).getTime() <= Date.now()) return 'Expired';
  if (r.status === 'Confirmed' && new Date(r.endTime).getTime() < Date.now()) return 'Completed';
  return r.status;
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
