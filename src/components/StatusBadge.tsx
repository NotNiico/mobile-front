import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { STATUS_LABELS, statusColor } from '../utils/reservationStatus';
import type { ReservationStatus } from '../types/api';

export default function StatusBadge({ status }: { status: ReservationStatus }) {
  const theme = useTheme();
  const color = statusColor(status, theme);
  return (
    <View style={[s.badge, { backgroundColor: color + '20' }]}>
      <Text style={[s.badgeText, { color }]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '600' },
});
