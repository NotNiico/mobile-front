import { useTheme } from '../hooks/useTheme';
import { STATUS_LABELS, statusColor, type DisplayStatus } from '../utils/reservationStatus';
import Chip from './Chip';

export default function StatusBadge({ status }: { status: DisplayStatus }) {
  const theme = useTheme();
  return <Chip label={STATUS_LABELS[status]} tone={statusColor(status, theme)} />;
}
