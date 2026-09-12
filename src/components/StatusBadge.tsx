import { useTheme } from '../hooks/useTheme';
import { STATUS_LABELS, statusColor } from '../utils/reservationStatus';
import type { ReservationStatus } from '../types/api';
import Chip from './Chip';

export default function StatusBadge({ status }: { status: ReservationStatus }) {
  const theme = useTheme();
  return <Chip label={STATUS_LABELS[status]} tone={statusColor(status, theme)} />;
}
