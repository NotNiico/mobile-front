import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../hooks/useTheme';
import { ReservationStatus } from '../../types/api';

// TODO: Datos mock - reempalzarcuando este la API 
const MOCK_ACTIVE = {
  id: 1,
  targetName: 'Sala de Reuniones A',
  location: 'Piso 3 · Capacidad 8',
  time: 'Hoy · 14:00 - 16:00',
  status: 'Confirmed' as ReservationStatus,
};

const MOCK_UPCOMING = [
  { id: 2, targetName: 'Proyector HP Elite', time: 'Mañana · 09:00 - 11:00', status: 'Pending' as ReservationStatus },
];

function statusColor(status: ReservationStatus, theme: ReturnType<typeof useTheme>) {
  const map: Record<ReservationStatus, string> = {
    Confirmed: theme.statusConfirmed,
    Pending: theme.statusPending,
    Rejected: theme.statusRejected,
    Cancelled: theme.statusCancelled,
  };
  return map[status] ?? theme.textLight;
}

function StatusBadge({ status, theme }: { status: ReservationStatus; theme: ReturnType<typeof useTheme> }) {
  const labels: Record<ReservationStatus, string> = {
    Confirmed: 'Confirmada', Pending: 'Pendiente',
    Rejected: 'Rechazada', Cancelled: 'Cancelada',
  };
  const color = statusColor(status, theme);
  return (
    <View style={[s.badge, { backgroundColor: color + '20' }]}>
      <Text style={[s.badgeText, { color }]}>{labels[status]}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const user = useAuthStore((s) => s.user);
  const firstName = user?.fullName.split(' ')[0] ?? 'Usuario';

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <Text style={s.greeting}>Buen día, {firstName}</Text>
          <View style={[s.activeBadge, { backgroundColor: theme.primary + '18' }]}>
            <View style={[s.dot, { backgroundColor: theme.primary }]} />
            <Text style={[s.activeText, { color: theme.primary }]}>
              {MOCK_ACTIVE ? '1 reserva activa hoy' : 'Sin reservas hoy'}
            </Text>
          </View>
        </View>

        {/* Reserva activa */}
        {MOCK_ACTIVE && (
          <View style={s.section}>
            <View style={[s.card, { borderLeftColor: statusColor(MOCK_ACTIVE.status, theme) }]}>
              <StatusBadge status={MOCK_ACTIVE.status} theme={theme} />
              <Text style={s.cardTitle}>{MOCK_ACTIVE.targetName}</Text>
              <Text style={s.cardSub}>{MOCK_ACTIVE.location}</Text>
              <View style={s.cardFooter}>
                <Text style={s.cardTime}>{MOCK_ACTIVE.time}</Text>
                <TouchableOpacity style={[s.qrBtn, { borderColor: theme.primary }]}>
                  <Text style={[s.qrBtnText, { color: theme.primary }]}>Ver QR {'>'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* Acceso rápido */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Acceso rápido</Text>
          <View style={s.quickRow}>
            <TouchableOpacity
              style={[s.quickCard, { backgroundColor: theme.card }]}
              onPress={() => navigation.navigate('SpacesTab')}
              activeOpacity={0.8}
            >
              <View style={[s.quickIcon, { backgroundColor: theme.primary + '18' }]}>
                <Text style={{ fontSize: 22 }}>🏢</Text>
              </View>
              <Text style={s.quickLabel}>Espacios</Text>
              <Text style={[s.quickSub, { color: theme.textSecondary }]}>12 disponibles</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[s.quickCard, { backgroundColor: theme.card }]}
              activeOpacity={0.8}
            >
              <View style={[s.quickIcon, { backgroundColor: theme.accent + '18' }]}>
                <Text style={{ fontSize: 22 }}>🖥️</Text>
              </View>
              <Text style={s.quickLabel}>Recursos</Text>
              <Text style={[s.quickSub, { color: theme.textSecondary }]}>8 disponibles</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Próximos */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Próximos</Text>
          {MOCK_UPCOMING.map((r) => (
            <View key={r.id} style={[s.upcomingCard, { borderLeftColor: statusColor(r.status, theme), backgroundColor: theme.card }]}>
              <View style={s.upcomingLeft}>
                <Text style={s.upcomingName}>{r.targetName}</Text>
                <Text style={[s.upcomingTime, { color: theme.textSecondary }]}>{r.time}</Text>
              </View>
              <Text style={[s.upcomingStatus, { color: statusColor(r.status, theme) }]}>
                {r.status === 'Pending' ? 'Pendiente' : r.status}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ height: 16 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 16, gap: 8 },
  greeting: { fontSize: 24, fontWeight: '700', color: '#111827' },
  activeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  activeText: { fontSize: 13, fontWeight: '500' },

  section: { paddingHorizontal: 24, marginBottom: 24 },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111827', marginBottom: 12 },

  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    borderLeftWidth: 4, gap: 6,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: '#111827' },
  cardSub: { fontSize: 14, color: '#6B7280' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  cardTime: { fontSize: 14, color: '#6B7280' },
  qrBtn: {
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6,
  },
  qrBtnText: { fontSize: 13, fontWeight: '500' },

  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '600' },

  quickRow: { flexDirection: 'row', gap: 16 },
  quickCard: {
    flex: 1, borderRadius: 16, padding: 16, gap: 8,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  quickIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 15, fontWeight: '600', color: '#111827' },
  quickSub: { fontSize: 13 },

  upcomingCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderRadius: 12, padding: 16, borderLeftWidth: 4, marginBottom: 8,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  upcomingLeft: { gap: 4 },
  upcomingName: { fontSize: 15, fontWeight: '500', color: '#111827' },
  upcomingTime: { fontSize: 13 },
  upcomingStatus: { fontSize: 13, fontWeight: '600' },
});
