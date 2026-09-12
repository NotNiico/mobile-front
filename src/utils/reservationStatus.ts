import type { ReservationStatus } from '../types/api';
import type { Theme } from '../theme';

export const STATUS_LABELS: Record<ReservationStatus, string> = {
  Confirmed: 'Confirmada',
  Pending: 'Pendiente',
  Rejected: 'Rechazada',
  Cancelled: 'Cancelada',
};

export function statusColor(status: ReservationStatus, theme: Theme): string {
  const map: Record<ReservationStatus, string> = {
    Confirmed: theme.colors.success,
    Pending: theme.colors.warning,
    Rejected: theme.colors.error,
    Cancelled: theme.colors.error,
  };
  return map[status] ?? theme.colors.textMuted;
}
