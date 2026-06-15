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
import { STATUS_LABELS, statusColor } from '../../utils/reservationStatus';
import { common } from '../../theme/commonStyles';
import ScreenHeader from '../../components/ScreenHeader';
import SegmentedToggle from '../../components/SegmentedToggle';
import { ReservationsStackParamList } from '../../navigation/MainTabs';
import type { PaginatedReservations, Reservation } from '../../types/api';

type Nav = NativeStackNavigationProp<ReservationsStackParamList>;
type Tab = 'upcoming' | 'history';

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
    <SafeAreaView style={[common.safe, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Mis Reservas" />

      <View style={s.ph}>
        <SegmentedToggle
          options={[{ value: 'upcoming', label: 'Próximas' }, { value: 'history', label: 'Historial' }]}
          value={activeTab}
          onChange={setActiveTab}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} tintColor={theme.primary} />}
      >
        {loading && !data && (
          <View style={common.center}><ActivityIndicator color={theme.primary} /></View>
        )}
        {error && !loading && (
          <View style={common.center}>
            <Text style={[common.stateText, { color: theme.statusRejected }]}>{error}</Text>
            <TouchableOpacity onPress={refetch}>
              <Text style={[common.retry, { color: theme.primary }]}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[s.ph, { gap: 12 }]}>
          {items.map((r) => (
            <TouchableOpacity
              key={r.id}
              style={[s.card, { backgroundColor: theme.card, borderLeftColor: statusColor(r.status, theme) }]}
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
                <Text style={[s.cardStatus, { color: statusColor(r.status, theme) }]}>
                  {STATUS_LABELS[r.status]}
                </Text>
              </View>

              {activeTab === 'upcoming' && (
                <View style={s.actions}>
                  {r.status === 'Confirmed' && (
                    <TouchableOpacity
                      style={[common.pillBtn, s.pillSelf, { borderColor: theme.primary }]}
                      onPress={() => navigation.navigate('ReservationDetail', { reservationId: r.id })}
                      activeOpacity={0.8}
                    >
                      <Text style={[common.pillBtnText, { color: theme.primary }]}>Ver QR {'>'}</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[common.pillBtn, s.pillSelf, { borderColor: theme.statusRejected }]}
                    onPress={() => handleCancel(r)}
                    activeOpacity={0.8}
                  >
                    <Text style={[common.pillBtnText, { color: theme.statusRejected }]}>Cancelar</Text>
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
  ph: { paddingHorizontal: 24, marginBottom: 12 },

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
  pillSelf: { alignSelf: 'flex-start' },

  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { fontSize: 15 },
});
