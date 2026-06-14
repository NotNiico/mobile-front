import { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../hooks/useTheme';
import { useFetchOnFocus } from '../../hooks/useFetch';
import { reservationsApi } from '../../api/reservations';
import { formatRange } from '../../utils/dates';
import { ReservationsStackParamList } from '../../navigation/MainTabs';
import type { PaginatedReservations, Reservation, ReservationStatus } from '../../types/api';

type Nav = NativeStackNavigationProp<ReservationsStackParamList>;
type Tab = 'upcoming' | 'history';

const STATUS_LABELS: Record<ReservationStatus, string> = {
  Confirmed: 'Confirmada',
  Pending: 'Pendiente',
  Rejected: 'Rechazada',
  Cancelled: 'Cancelada',
};

// Una reserva es "próxima" si sigue vigente (no cancelada/rechazada) y no terminó.
function isUpcoming(r: Reservation): boolean {
  const active = r.status === 'Pending' || r.status === 'Confirmed';
  return active && new Date(r.endTime).getTime() >= Date.now();
}

export default function MyReservationsScreen() {
  const theme = useTheme();
  const navigation = useNavigation<Nav>();
  const [activeTab, setActiveTab] = useState<Tab>('upcoming');

  const { data, loading, error, refetch } = useFetchOnFocus<PaginatedReservations>(
    () => reservationsApi.list({ pageSize: 100 }),
    [],
  );

  const { upcoming, history } = useMemo(() => {
    const items = data?.items ?? [];
    const up = items.filter(isUpcoming).sort((a, b) => +new Date(a.startTime) - +new Date(b.startTime));
    const hist = items.filter((r) => !isUpcoming(r)).sort((a, b) => +new Date(b.startTime) - +new Date(a.startTime));
    return { upcoming: up, history: hist };
  }, [data]);

  const items = activeTab === 'upcoming' ? upcoming : history;

  function statusColor(status: ReservationStatus) {
    const map: Record<ReservationStatus, string> = {
      Confirmed: theme.statusConfirmed,
      Pending: theme.statusPending,
      Rejected: theme.statusRejected,
      Cancelled: theme.statusCancelled,
    };
    return map[status];
  }

  const handleCancel = (r: Reservation) => {
    Alert.alert('Cancelar reserva', `¿Querés cancelar la reserva de ${r.targetName}?`, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: async () => {
          try {
            await reservationsApi.cancel(r.id);
            refetch();
          } catch (e: any) {
            Alert.alert('Error', e?.response?.data?.message ?? 'No se pudo cancelar.');
          }
        },
      },
    ]);
  };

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

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} tintColor={theme.primary} />}
      >
        {loading && !data && (
          <View style={s.center}><ActivityIndicator color={theme.primary} /></View>
        )}
        {error && !loading && (
          <View style={s.center}>
            <Text style={[s.stateText, { color: theme.statusRejected }]}>{error}</Text>
            <TouchableOpacity onPress={refetch}>
              <Text style={[s.retry, { color: theme.primary }]}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[s.ph, { gap: 12 }]}>
          {items.map((r) => (
            <TouchableOpacity
              key={r.id}
              style={[s.card, { backgroundColor: theme.card, borderLeftColor: statusColor(r.status) }]}
              onPress={() => navigation.navigate('ReservationDetail', { reservationId: r.id })}
              activeOpacity={0.85}
            >
              <View style={s.cardTop}>
                <View style={s.cardLeft}>
                  <Text style={s.cardName}>{r.targetName}</Text>
                  <Text style={[s.cardSub, { color: theme.textSecondary }]}>
                    {r.type === 'Space' ? 'Espacio' : `Recurso · Cantidad: ${r.quantity ?? 1}`}
                  </Text>
                  <Text style={[s.cardTime, { color: theme.textSecondary }]}>
                    {formatRange(r.startTime, r.endTime)}
                  </Text>
                </View>
                <Text style={[s.cardStatus, { color: statusColor(r.status) }]}>
                  {STATUS_LABELS[r.status]}
                </Text>
              </View>

              {activeTab === 'upcoming' && (
                <View style={s.actions}>
                  {r.status === 'Confirmed' && (
                    <TouchableOpacity
                      style={[s.qrBtn, { borderColor: theme.primary }]}
                      onPress={() => navigation.navigate('ReservationDetail', { reservationId: r.id })}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.qrBtnText, { color: theme.primary }]}>Ver QR {'>'}</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[s.qrBtn, { borderColor: theme.statusRejected }]}
                    onPress={() => handleCancel(r)}
                    activeOpacity={0.8}
                  >
                    <Text style={[s.qrBtnText, { color: theme.statusRejected }]}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          ))}

          {!loading && !error && items.length === 0 && (
            <View style={s.empty}>
              <Text style={[s.emptyText, { color: theme.textSecondary }]}>
                {activeTab === 'upcoming' ? 'No tenés reservas próximas.' : 'No hay reservas en tu historial.'}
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

  center: { paddingVertical: 40, alignItems: 'center', gap: 8 },
  stateText: { fontSize: 15, textAlign: 'center', paddingHorizontal: 24 },
  retry: { fontSize: 15, fontWeight: '600' },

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

  actions: { flexDirection: 'row', gap: 8 },
  qrBtn: {
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 14,
    paddingVertical: 6, alignSelf: 'flex-start',
  },
  qrBtnText: { fontSize: 13, fontWeight: '500' },

  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { fontSize: 15 },
});
