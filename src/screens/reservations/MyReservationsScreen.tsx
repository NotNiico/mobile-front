import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useTheme';
import { ReservationStatus } from '../../types/api';

type Tab = 'upcoming' | 'history';

const STATUS_LABELS: Record<ReservationStatus, string> = {
  Confirmed: 'Confirmada',
  Pending: 'Pendiente',
  Rejected: 'Rechazada',
  Cancelled: 'Cancelada',
};

// Mock data - se reemplazará con API
const MOCK_UPCOMING = [
  {
    id: 1, type: 'Space' as const, targetName: 'Sala de Reuniones A',
    location: 'TechCorp · Piso 3', time: 'Hoy · 14:00 - 16:00',
    status: 'Confirmed' as ReservationStatus,
  },
  {
    id: 2, type: 'Resource' as const, targetName: 'Proyector HP Elite',
    location: 'Recursos · Cantidad: 1', time: 'Mañana · 09:00 - 11:00',
    status: 'Pending' as ReservationStatus,
  },
  {
    id: 3, type: 'Space' as const, targetName: 'Oficina Privada B',
    location: 'TechCorp · Piso 2', time: 'Vie 23 · 10:00 - 13:00',
    status: 'Confirmed' as ReservationStatus,
  },
];

const MOCK_HISTORY = [
  {
    id: 4, type: 'Space' as const, targetName: 'Escritorio Coworking 3',
    location: 'SpaceHub · Planta Baja', time: 'Sab 24 · 08:00 - 17:00',
    status: 'Confirmed' as ReservationStatus,
  },
  {
    id: 5, type: 'Space' as const, targetName: 'Sala de Reuniones B',
    location: 'TechCorp · Piso 1', time: 'Lun 18 · 15:00 - 16:00',
    status: 'Cancelled' as ReservationStatus,
  },
];

export default function MyReservationsScreen() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState<Tab>('upcoming');

  const items = activeTab === 'upcoming' ? MOCK_UPCOMING : MOCK_HISTORY;

  function statusColor(status: ReservationStatus) {
    const map: Record<ReservationStatus, string> = {
      Confirmed: theme.statusConfirmed,
      Pending: theme.statusPending,
      Rejected: theme.statusRejected,
      Cancelled: theme.statusCancelled,
    };
    return map[status];
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Mis Reservas</Text>
      </View>

      {/* Toggle */}
      <View style={s.ph}>
        <View style={[s.toggle, { backgroundColor: theme.border }]}>
          {([['upcoming', 'Próximas'], ['history', 'Historial']] as [Tab, string][]).map(([tab, label]) => (
            <TouchableOpacity
              key={tab}
              style={[s.toggleTab, activeTab === tab && { backgroundColor: theme.card }]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.8}
            >
              <Text style={[
                s.toggleText,
                activeTab === tab ? { color: theme.primary, fontWeight: '600' } : { color: theme.textSecondary },
              ]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={[s.ph, { gap: 12 }]}>
          {items.map((r) => (
            <View
              key={r.id}
              style={[s.card, { backgroundColor: theme.card, borderLeftColor: statusColor(r.status) }]}
            >
              <View style={s.cardTop}>
                <View style={s.cardLeft}>
                  <Text style={s.cardName}>{r.targetName}</Text>
                  <Text style={[s.cardSub, { color: theme.textSecondary }]}>{r.location}</Text>
                  <Text style={[s.cardTime, { color: theme.textSecondary }]}>{r.time}</Text>
                </View>
                <Text style={[s.cardStatus, { color: statusColor(r.status) }]}>
                  {STATUS_LABELS[r.status]}
                </Text>
              </View>

              {r.status === 'Confirmed' && (
                <TouchableOpacity
                  style={[s.qrBtn, { borderColor: theme.primary }]}
                  activeOpacity={0.8}
                >
                  <Text style={[s.qrBtnText, { color: theme.primary }]}>Ver QR {'>'}</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}

          {items.length === 0 && (
            <View style={s.empty}>
              <Text style={[s.emptyText, { color: theme.textSecondary }]}>
                No hay reservas en esta sección.
              </Text>
            </View>
          )}
        </View>

        <View style={{ height: 16 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 12 },
  title: { fontSize: 28, fontWeight: '700', color: '#111827' },
  ph: { paddingHorizontal: 24, marginBottom: 12 },

  toggle: {
    flexDirection: 'row', borderRadius: 10, padding: 3,
  },
  toggleTab: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  toggleText: { fontSize: 15 },

  card: {
    borderRadius: 14, padding: 16, borderLeftWidth: 4, gap: 10,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardLeft: { flex: 1, gap: 4, marginRight: 8 },
  cardName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  cardSub: { fontSize: 13 },
  cardTime: { fontSize: 13 },
  cardStatus: { fontSize: 12, fontWeight: '700' },

  qrBtn: {
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 14,
    paddingVertical: 6, alignSelf: 'flex-start',
  },
  qrBtnText: { fontSize: 13, fontWeight: '500' },

  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { fontSize: 15 },
});
