import { useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../hooks/useTheme';
import { useFetchOnFocus } from '../../hooks/useFetch';
import { reservationsApi } from '../../api/reservations';
import { spacesApi } from '../../api/spaces';
import { resourcesApi } from '../../api/resources';
import { formatRange } from '../../utils/dates';
import type { PaginatedReservations, Reservation, ReservationStatus, Space, Resource } from '../../types/api';

function statusColor(status: ReservationStatus, theme: ReturnType<typeof useTheme>) {
  const map: Record<ReservationStatus, string> = {
    Confirmed: theme.statusConfirmed,
    Pending: theme.statusPending,
    Rejected: theme.statusRejected,
    Cancelled: theme.statusCancelled,
  };
  return map[status] ?? theme.textLight;
}

const STATUS_LABELS: Record<ReservationStatus, string> = {
  Confirmed: 'Confirmada', Pending: 'Pendiente',
  Rejected: 'Rechazada', Cancelled: 'Cancelada',
};

function StatusBadge({ status, theme }: { status: ReservationStatus; theme: ReturnType<typeof useTheme> }) {
  const color = statusColor(status, theme);
  return (
    <View style={[s.badge, { backgroundColor: color + '20' }]}>
      <Text style={[s.badgeText, { color }]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const user = useAuthStore((st) => st.user);
  const firstName = user?.fullName.split(' ')[0] ?? 'Usuario';

  const reservations = useFetchOnFocus<PaginatedReservations>(
    () => reservationsApi.list({ pageSize: 100 }),
    [],
  );
  const spaces = useFetchOnFocus<Space[]>(() => spacesApi.list(), []);
  const resources = useFetchOnFocus<Resource[]>(() => resourcesApi.list(), []);

  const { active, upcoming } = useMemo(() => {
    const items = reservations.data?.items ?? [];
    const now = Date.now();
    const act = items.find((r) =>
      r.status === 'Confirmed' &&
      new Date(r.startTime).getTime() <= now &&
      new Date(r.endTime).getTime() >= now,
    ) ?? null;
    const up = items
      .filter((r) =>
        (r.status === 'Pending' || r.status === 'Confirmed') &&
        new Date(r.startTime).getTime() > now &&
        r.id !== act?.id,
      )
      .sort((a, b) => +new Date(a.startTime) - +new Date(b.startTime))
      .slice(0, 5);
    return { active: act, upcoming: up };
  }, [reservations.data]);

  const goToDetail = (r: Reservation) =>
    navigation.navigate('ReservationsTab', {
      screen: 'ReservationDetail',
      params: { reservationId: r.id },
    });

  const refreshing = reservations.loading && !!reservations.data;
  const availableSpaces = (spaces.data ?? []).filter((sp) => sp.isActive).length;
  const availableResources = (resources.data ?? []).filter((r) => r.isActive).length;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={reservations.refetch} tintColor={theme.primary} />
        }
      >
        {/* Header */}
        <View style={s.header}>
          <Text style={s.greeting}>Buen día, {firstName}</Text>
          <View style={[s.activeBadge, { backgroundColor: theme.primary + '18' }]}>
            <View style={[s.dot, { backgroundColor: theme.primary }]} />
            <Text style={[s.activeText, { color: theme.primary }]}>
              {active ? '1 reserva activa ahora' : 'Sin reservas activas'}
            </Text>
          </View>
        </View>

        {reservations.loading && !reservations.data && (
          <View style={s.center}><ActivityIndicator color={theme.primary} /></View>
        )}
        {reservations.error && !reservations.loading && (
          <View style={s.center}>
            <Text style={[s.stateText, { color: theme.statusRejected }]}>{reservations.error}</Text>
            <TouchableOpacity onPress={reservations.refetch}>
              <Text style={[s.retry, { color: theme.primary }]}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Reserva activa */}
        {active && (
          <View style={s.section}>
            <View style={[s.card, { borderLeftColor: statusColor(active.status, theme) }]}>
              <StatusBadge status={active.status} theme={theme} />
              <Text style={s.cardTitle}>{active.targetName}</Text>
              <Text style={s.cardSub}>{active.purpose || (active.type === 'Space' ? 'Espacio' : 'Recurso')}</Text>
              <View style={s.cardFooter}>
                <Text style={s.cardTime}>{formatRange(active.startTime, active.endTime)}</Text>
                <TouchableOpacity style={[s.qrBtn, { borderColor: theme.primary }]} onPress={() => goToDetail(active)}>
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
              <Text style={[s.quickSub, { color: theme.textSecondary }]}>
                {spaces.loading ? '...' : `${availableSpaces} disponibles`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[s.quickCard, { backgroundColor: theme.card }]}
              onPress={() => navigation.navigate('SpacesTab')}
              activeOpacity={0.8}
            >
              <View style={[s.quickIcon, { backgroundColor: theme.accent + '18' }]}>
                <Text style={{ fontSize: 22 }}>🖥️</Text>
              </View>
              <Text style={s.quickLabel}>Recursos</Text>
              <Text style={[s.quickSub, { color: theme.textSecondary }]}>
                {resources.loading ? '...' : `${availableResources} disponibles`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Próximos */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Próximos</Text>
          {upcoming.map((r) => (
            <TouchableOpacity
              key={r.id}
              style={[s.upcomingCard, { borderLeftColor: statusColor(r.status, theme), backgroundColor: theme.card }]}
              onPress={() => goToDetail(r)}
              activeOpacity={0.85}
            >
              <View style={s.upcomingLeft}>
                <Text style={s.upcomingName}>{r.targetName}</Text>
                <Text style={[s.upcomingTime, { color: theme.textSecondary }]}>{formatRange(r.startTime, r.endTime)}</Text>
              </View>
              <Text style={[s.upcomingStatus, { color: statusColor(r.status, theme) }]}>
                {STATUS_LABELS[r.status]}
              </Text>
            </TouchableOpacity>
          ))}
          {!reservations.loading && upcoming.length === 0 && (
            <Text style={[s.upcomingTime, { color: theme.textSecondary, paddingVertical: 8 }]}>
              No tenés reservas próximas.
            </Text>
          )}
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

  center: { paddingVertical: 24, alignItems: 'center', gap: 8 },
  stateText: { fontSize: 15, textAlign: 'center', paddingHorizontal: 24 },
  retry: { fontSize: 15, fontWeight: '600' },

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
  upcomingLeft: { gap: 4, flex: 1, marginRight: 8 },
  upcomingName: { fontSize: 15, fontWeight: '500', color: '#111827' },
  upcomingTime: { fontSize: 13 },
  upcomingStatus: { fontSize: 13, fontWeight: '600' },
});
