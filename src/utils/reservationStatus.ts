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
    Confirmed: theme.statusConfirmed,
    Pending: theme.statusPending,
    Rejected: theme.statusRejected,
    Cancelled: theme.statusCancelled,
  };
  return map[status] ?? theme.textLight;
}
