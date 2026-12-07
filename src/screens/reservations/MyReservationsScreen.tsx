import { useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../hooks/useTheme';
import { usePagedList } from '../../hooks/usePagedList';
import { reservationsApi, type ReservationListType } from '../../api/reservations';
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
import type { Reservation } from '../../types/api';

type Nav = NativeStackNavigationProp<ReservationsStackParamList>;

const PAGE_SIZE = 20;

export default function MyReservationsScreen() {
  const theme = useTheme();
  const navigation = useNavigation<Nav>();
  const [activeTab, setActiveTab] = useState<ReservationListType>('upcoming');

  const list = usePagedList<Reservation>(
    (page) => reservationsApi.list({ listType: activeTab, page, pageSize: PAGE_SIZE }),
    [activeTab],
  );
  const { items, loaded, loading, loadingMore, error, refetch, loadMore } = list;

  const handleCancel = (r: Reservation) => {
    Alert.alert('Cancelar reserva', `¿Querés cancelar la reserva de ${r.targetName}?`, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: async () => {
          try {
            await reservationsApi.cancel(r.id);
            Alert.alert('Reserva cancelada', 'Tu reserva fue cancelada y el horario quedó libre.');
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

      <FlatList
        data={items}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item: r }) => {
          const status = displayStatus(r);
          const tone = statusColor(status, theme);
          return (
            <View style={s.rowPad}>
              <Card accent={tone} onPress={() => openDetail(r)} style={{ gap: 10 }}>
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
                    {r.status === 'Confirmed' && r.hasCheckin && !r.checkedInAt && (
                      <Button title="Check-in ›" variant="outline" size="sm" onPress={() => openDetail(r)} />
                    )}
                    <Button title="Cancelar" variant="danger" size="sm" onPress={() => handleCancel(r)} />
                  </View>
                )}
              </Card>
            </View>
          );
        }}
        ListHeaderComponent={
          <QueryState
            loading={loading && !loaded}
            error={!loading ? error : null}
            onRetry={refetch}
            empty={!loading && !error && items.length === 0
              ? (activeTab === 'upcoming' ? 'No tenés reservas próximas.' : 'No hay reservas en tu historial.')
              : null}
          />
        }
        ListFooterComponent={
          loadingMore ? <ActivityIndicator color={theme.colors.primary} style={s.footerSpinner} /> : undefined
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ItemSeparatorComponent={RowGap}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading && loaded} onRefresh={refetch} tintColor={theme.colors.primary} />
        }
      />
    </SafeAreaView>
  );
}

function RowGap() {
  return <View style={s.rowGap} />;
}

const s = StyleSheet.create({
  ph: { paddingHorizontal: 24, marginBottom: 12 },
  listContent: { paddingBottom: 16 },
  rowPad: { paddingHorizontal: 24 },
  rowGap: { height: 12 },
  footerSpinner: { paddingVertical: 16 },

  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardLeft: { flex: 1, gap: 4, marginRight: 8 },

  actions: { flexDirection: 'row', gap: 8 },
});
