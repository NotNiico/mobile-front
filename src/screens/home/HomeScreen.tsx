import { useMemo } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../hooks/useTheme';
import { useFetchOnFocus } from '../../hooks/useFetch';
import { reservationsApi } from '../../api/reservations';
import { spacesApi } from '../../api/spaces';
import { resourcesApi } from '../../api/resources';
import { formatRange } from '../../utils/dates';
import { STATUS_LABELS, displayStatus, statusColor } from '../../utils/reservationStatus';
import { alpha } from '../../theme';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import Button from '../../components/Button';
import Card from '../../components/Card';
import QueryState from '../../components/QueryState';
import ReservationProgress from '../../components/ReservationProgress';
import SectionTitle from '../../components/SectionTitle';
import StatusBadge from '../../components/StatusBadge';
import type { ExploreTab } from '../../navigation/MainTabs';
import type { PaginatedReservations, Reservation, Space, Resource } from '../../types/api';

function greetingFor(hour: number): string {
  if (hour < 6) return 'Buenas noches';
  if (hour < 12) return 'Buen día';
  if (hour < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

export default function HomeScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const user = useAuthStore((st) => st.user);
  const firstName = user?.fullName.split(' ')[0] ?? 'Usuario';

  const reservations = useFetchOnFocus<PaginatedReservations>(
    () => reservationsApi.list({ listType: 'upcoming', pageSize: 10 }),
    [],
  );
  const spaces = useFetchOnFocus<Space[]>(() => spacesApi.list(), []);
  const resources = useFetchOnFocus<Resource[]>(() => resourcesApi.list(), []);

  const { active, upcoming } = useMemo(() => {
    const items = reservations.data?.items ?? [];
    const now = Date.now();
    const act = items.find((r) =>
      r.status === 'Confirmed' && new Date(r.startTime).getTime() <= now,
    ) ?? null;
    const up = items
      .filter((r) => new Date(r.startTime).getTime() > now)
      .slice(0, 5);
    return { active: act, upcoming: up };
  }, [reservations.data]);

  const goToDetail = (r: Reservation) =>
    navigation.navigate('ReservationsTab', {
      screen: 'ReservationDetail',
      params: { reservationId: r.id },
      initial: false,
    });

  const goToExplore = (tab: ExploreTab) =>
    navigation.navigate('SpacesTab', { screen: 'SpacesList', params: { tab } });

  const refreshing = reservations.loading && !!reservations.data;
  const availableSpaces = (spaces.data ?? []).filter((sp) => sp.isActive).length;
  const availableResources = (resources.data ?? []).filter((r) => r.isActive).length;

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={reservations.refetch} tintColor={theme.colors.primary} />
        }
      >
        {/* Header */}
        <View style={s.header}>
          <AppText variant="h2">{greetingFor(new Date().getHours())}, {firstName}</AppText>
          <View style={[s.activeBadge, { backgroundColor: alpha(theme.colors.primary, 0.1) }]}>
            <View style={[s.dot, { backgroundColor: theme.colors.primary }]} />
            <AppText variant="label" color="primary">
              {active ? '1 reserva activa ahora' : 'Sin reservas activas'}
            </AppText>
          </View>
        </View>

        <QueryState
          loading={reservations.loading && !reservations.data}
          error={!reservations.loading ? reservations.error : null}
          onRetry={reservations.refetch}
        />

        {/* Reserva activa */}
        {active && (
          <View style={common.section}>
            <Card accent={statusColor(displayStatus(active), theme)} style={{ gap: 6 }}>
              <StatusBadge status={displayStatus(active)} />
              <AppText variant="h3">{active.targetName}</AppText>
              <AppText variant="bodySm" color="textSecondary">
                {active.purpose || (active.type === 'Space' ? 'Espacio' : 'Recurso')}
              </AppText>
              <View style={[common.rowBetween, { marginTop: 4 }]}>
                <AppText variant="bodySm" color="textSecondary">{formatRange(active.startTime, active.endTime)}</AppText>
                <Button
                  title={active.hasCheckin && !active.checkedInAt ? 'Hacer check-in ›' : 'Ver detalle ›'}
                  variant="outline"
                  size="sm"
                  onPress={() => goToDetail(active)}
                />
              </View>
              <ReservationProgress
                startTime={active.startTime}
                endTime={active.endTime}
                tone={statusColor(displayStatus(active), theme)}
              />
            </Card>
          </View>
        )}

        {/* Acceso rápido */}
        <View style={common.section}>
          <SectionTitle>Acceso rápido</SectionTitle>
          <View style={s.quickRow}>
            <Card style={s.quickCard} onPress={() => goToExplore('spaces')}>
              <View style={[s.quickIcon, { backgroundColor: alpha(theme.colors.primary, 0.1) }]}>
                <Ionicons name="business-outline" size={22} color={theme.colors.primary} />
              </View>
              <AppText weight="semibold">Espacios</AppText>
              <AppText variant="label" weight="regular" color="textSecondary">
                {spaces.loading ? '...' : `${availableSpaces} disponibles`}
              </AppText>
            </Card>

            <Card style={s.quickCard} onPress={() => goToExplore('resources')}>
              <View style={[s.quickIcon, { backgroundColor: alpha(theme.colors.secondary, 0.1) }]}>
                <Ionicons name="cube-outline" size={22} color={theme.colors.secondary} />
              </View>
              <AppText weight="semibold">Recursos</AppText>
              <AppText variant="label" weight="regular" color="textSecondary">
                {resources.loading ? '...' : `${availableResources} disponibles`}
              </AppText>
            </Card>
          </View>
        </View>

        {/* Próximos */}
        <View style={common.section}>
          <SectionTitle>Próximos</SectionTitle>
          <View style={{ gap: 8 }}>
            {upcoming.map((r) => {
              const status = displayStatus(r);
              return (
                <Card key={r.id} accent={statusColor(status, theme)} onPress={() => goToDetail(r)} style={common.rowBetween}>
                  <View style={s.upcomingLeft}>
                    <AppText weight="medium">{r.targetName}</AppText>
                    <AppText variant="label" weight="regular" color="textSecondary">{formatRange(r.startTime, r.endTime)}</AppText>
                  </View>
                  <AppText variant="label" weight="semibold" color={statusColor(status, theme)}>
                    {STATUS_LABELS[status]}
                  </AppText>
                </Card>
              );
            })}
          </View>
          {!reservations.loading && upcoming.length === 0 && (
            <AppText variant="label" weight="regular" color="textSecondary" style={{ paddingVertical: 8 }}>
              No tenés reservas próximas.
            </AppText>
          )}
        </View>

        <View style={{ height: 16 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 16, gap: 8 },
  activeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-start',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },

  quickRow: { flexDirection: 'row', gap: 16 },
  quickCard: { flex: 1, gap: 8 },
  quickIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },

  upcomingLeft: { gap: 4, flex: 1, marginRight: 8 },
});
