import { useMemo, useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../hooks/useTheme';
import { useFetchOnFocus } from '../../hooks/useFetch';
import { reservationsApi } from '../../api/reservations';
import { formatRange } from '../../utils/dates';
import { STATUS_LABELS, displayStatus, statusColor } from '../../utils/reservationStatus';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import Button from '../../components/Button';
import Card from '../../components/Card';
import QueryState from '../../components/QueryState';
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

  const openDetail = (r: Reservation) => navigation.navigate('ReservationDetail', { reservationId: r.id });

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: theme.colors.background }]}>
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
        refreshControl={
          <RefreshControl refreshing={loading && !!data} onRefresh={refetch} tintColor={theme.colors.primary} />
        }
      >
        <QueryState
          loading={loading && !data}
          error={!loading ? error : null}
          onRetry={refetch}
          empty={!loading && !error && items.length === 0
            ? (activeTab === 'upcoming' ? 'No tenés reservas próximas.' : 'No hay reservas en tu historial.')
            : null}
        />

        <View style={[s.ph, { gap: 12 }]}>
          {items.map((r) => {
            const status = displayStatus(r);
            const tone = statusColor(status, theme);
            return (
              <Card key={r.id} accent={tone} onPress={() => openDetail(r)} style={{ gap: 10 }}>
                <View style={s.cardTop}>
                  <View style={s.cardLeft}>
                    <AppText weight="semibold">{r.targetName}</AppText>
                    <AppText variant="label" weight="regular" color="textSecondary">
                      {r.type === 'Space' ? 'Espacio' : `Recurso · Cantidad: ${r.quantity ?? 1}`}
                    </AppText>
                    <AppText variant="label" weight="regular" color="textSecondary">
                      {formatRange(r.startTime, r.endTime)}
                    </AppText>
                  </View>
                  <AppText variant="caption" weight="bold" color={tone}>
                    {STATUS_LABELS[status]}
                  </AppText>
                </View>

                {activeTab === 'upcoming' && (
                  <View style={s.actions}>
                    {r.status === 'Confirmed' && r.hasCheckin && (
                      <Button title="Ver QR ›" variant="outline" size="sm" onPress={() => openDetail(r)} />
                    )}
                    <Button title="Cancelar" variant="danger" size="sm" onPress={() => handleCancel(r)} />
                  </View>
                )}
              </Card>
            );
          })}
        </View>

        <View style={{ height: 16 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  ph: { paddingHorizontal: 24, marginBottom: 12 },

  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardLeft: { flex: 1, gap: 4, marginRight: 8 },

  actions: { flexDirection: 'row', gap: 8 },
});
