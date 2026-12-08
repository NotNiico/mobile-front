import { useCallback, useEffect, useRef, useState } from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { reservationsApi } from '../../api/reservations';
import { checkinsApi } from '../../api/checkins';
import { formatDateTime, formatRange } from '../../utils/dates';
import { displayStatus, statusColor } from '../../utils/reservationStatus';
import { alpha } from '../../theme';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import Button from '../../components/Button';
import Card from '../../components/Card';
import QueryState from '../../components/QueryState';
import SectionTitle from '../../components/SectionTitle';
import StatusBadge from '../../components/StatusBadge';
import { ReservationsStackParamList } from '../../navigation/MainTabs';
import type { Reservation, Checkin, ReservationStatus } from '../../types/api';

type DetailRoute = RouteProp<ReservationsStackParamList, 'ReservationDetail'>;

const POLL_INTERVAL = 30_000;
const CHECKIN_WINDOW_MS = 15 * 60 * 1000;

const DECISION_ALERTS: Partial<Record<ReservationStatus, { title: string; message: string }>> = {
  Confirmed: { title: 'Reserva confirmada', message: 'El administrador aprobó tu reserva.' },
  Rejected: { title: 'Reserva rechazada', message: 'El administrador rechazó tu reserva.' },
  Cancelled: { title: 'Reserva cancelada', message: 'El administrador canceló tu reserva.' },
  Expired: {
    title: 'Solicitud sin respuesta',
    message: 'La reserva llegó a su horario sin que el administrador la respondiera.',
  },
};

function errMsg(e: any, fallback: string) {
  return e?.response?.data?.message ?? fallback;
}

function InfoBox({ tone, children }: { tone: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[s.infoBox, { backgroundColor: alpha(tone, 0.1), borderRadius: theme.radii.md }]}>
      {children}
    </View>
  );
}

export default function ReservationDetailScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const navigation = useNavigation<any>();
  const { reservationId } = useRoute<DetailRoute>().params;

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [checkin, setCheckin] = useState<Checkin | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const prevStatus = useRef<ReservationStatus | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const { data } = await reservationsApi.detail(reservationId);

      // Avisar si la reserva cambió de estado mientras hacíamos polling
      const prev = prevStatus.current;
      if ((prev === 'Pending' && data.status !== 'Pending') || (prev === 'Confirmed' && data.status === 'Cancelled')) {
        const decision = DECISION_ALERTS[data.status];
        if (decision) Alert.alert(decision.title, decision.message);
      }
      prevStatus.current = data.status;
      setReservation(data);

      if (data.status === 'Confirmed') {
        try {
          const res = await checkinsApi.getForReservation(reservationId);
          setCheckin(res.data);
        } catch {
          setCheckin(null);
        }
      } else {
        setCheckin(null);
      }
    } catch (e) {
      if (!silent) setError(errMsg(e, 'No se pudo cargar la reserva.'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [reservationId]);

  useEffect(() => { load(); }, [load]);

  // Polling cada 30s mientras la reserva esté pendiente de aprobación o confirmada
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load(true);
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const awaitingApproval = reservation !== null && displayStatus(reservation) === 'Pending';
  const watching = awaitingApproval || (reservation !== null && displayStatus(reservation) === 'Confirmed');

  useEffect(() => {
    if (!watching) return;
    const id = setInterval(() => load(true), POLL_INTERVAL);
    return () => clearInterval(id);
  }, [watching, load]);

  const checkinWindowOpen = (r: Reservation) => {
    const now = Date.now();
    return now >= new Date(r.startTime).getTime() - CHECKIN_WINDOW_MS &&
      now <= new Date(r.endTime).getTime();
  };

  const handleCheckin = async () => {
    if (!checkin?.code) return;
    setBusy(true);
    try {
      await checkinsApi.doCheckin(checkin.code);
      Alert.alert('Asistencia confirmada', 'Tu check-in quedó registrado.');
      await load(true);
    } catch (e) {
      Alert.alert('No se pudo confirmar la asistencia', errMsg(e, 'Intentá de nuevo.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = () => {
    Alert.alert('Cancelar reserva', '¿Querés cancelar esta reserva?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await reservationsApi.cancel(reservationId);
            Alert.alert('Reserva cancelada', 'Tu reserva fue cancelada y el horario quedó libre.');
            navigation.goBack();
          } catch (e) {
            Alert.alert('Error', errMsg(e, 'No se pudo cancelar.'));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  if (loading || error || !reservation) {
    return (
      <SafeAreaView style={[common.safe, { backgroundColor: c.background }]}>
        <QueryState
          fill
          loading={loading}
          error={error ?? (!loading ? 'Reserva no encontrada.' : null)}
          onRetry={() => load()}
        />
      </SafeAreaView>
    );
  }

  const r = reservation;
  const ended = new Date(r.endTime).getTime() <= Date.now();
  const alreadyCheckedIn = !!checkin?.checkedInAt;
  const canCheckin = r.status === 'Confirmed' && !alreadyCheckedIn && checkinWindowOpen(r);
  const canCancel = !ended && (r.status === 'Pending' || r.status === 'Confirmed');

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: c.background }]} edges={['bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 24, gap: 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={c.primary} />
        }
      >
        {/* Encabezado */}
        <View style={s.headerRow}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <AppText variant="h2">{r.targetName}</AppText>
            <AppText variant="bodySm" color="textSecondary" style={{ marginTop: 4 }}>
              {r.type === 'Space' ? 'Espacio' : `Recurso · Cantidad: ${r.quantity ?? 1}`}
            </AppText>
          </View>
          <StatusBadge status={displayStatus(r)} />
        </View>

        {/* Datos */}
        <Card padded={false} style={{ paddingHorizontal: 16 }}>
          <Row label="Horario" value={formatRange(r.startTime, r.endTime)} />
          {!!r.purpose && <Row label="Motivo" value={r.purpose} />}
          <Row label="Reservado por" value={r.userFullName} last />
        </Card>

        {/* Estado pendiente: polling */}
        {awaitingApproval && (
          <InfoBox tone={c.warning}>
            <ActivityIndicator color={c.warning} />
            <AppText variant="bodySm" color="textSecondary" style={{ flex: 1 }}>
              Esperando la aprobación del administrador. Esta pantalla se actualiza sola.
            </AppText>
          </InfoBox>
        )}

        {r.status === 'Rejected' && (
          <InfoBox tone={c.error}>
            <View style={{ flex: 1, gap: 4 }}>
              <AppText variant="bodySm" weight="semibold" color="error">
                El administrador rechazó esta reserva.
              </AppText>
              {!!r.approvalComments && (
                <AppText variant="bodySm" color="textSecondary">Motivo: {r.approvalComments}</AppText>
              )}
              {!!r.approverName && (
                <AppText variant="caption" color="textMuted">
                  {r.approverName}
                  {r.approvalDecidedAt ? ` · ${formatDateTime(r.approvalDecidedAt)}` : ''}
                </AppText>
              )}
            </View>
          </InfoBox>
        )}

        {r.status === 'Confirmed' && !!r.approvalComments && (
          <InfoBox tone={statusColor('Confirmed', theme)}>
            <View style={{ flex: 1, gap: 4 }}>
              <AppText variant="bodySm" color="textSecondary">
                Nota del administrador: {r.approvalComments}
              </AppText>
              {!!r.approverName && (
                <AppText variant="caption" color="textMuted">{r.approverName}</AppText>
              )}
            </View>
          </InfoBox>
        )}

        {/* Checkin solo si la organización tiene el check-in habilitado
            (el backend genera el Checkin al confirmar; si no existe, devuelve 404) */}
        {r.status === 'Confirmed' && checkin && (
          <View style={s.section}>
            <SectionTitle style={{ marginBottom: 0 }}>Check-in</SectionTitle>

            {alreadyCheckedIn ? (
              <InfoBox tone={c.success}>
                <Ionicons name="checkmark-circle" size={22} color={c.success} />
                <AppText variant="bodySm" color="textSecondary" style={{ flex: 1 }}>
                  Asistencia confirmada.
                </AppText>
              </InfoBox>
            ) : ended ? (
              <AppText variant="bodySm" color="textSecondary">
                La reserva terminó sin que se confirmara la asistencia.
              </AppText>
            ) : (
              <>
                <AppText variant="bodySm" color="textSecondary">
                  Confirmá tu asistencia cuando llegues. Se puede desde 15 minutos antes del inicio y hasta que termine la reserva.
                </AppText>

                <Button
                  title="Confirmar asistencia"
                  onPress={handleCheckin}
                  loading={busy}
                  disabled={!canCheckin}
                />

                {!canCheckin && (
                  <AppText variant="caption" color="textMuted" align="center">
                    El check-in se habilita desde 15 minutos antes del inicio.
                  </AppText>
                )}
              </>
            )}
          </View>
        )}

        {/* Cancelar */}
        {canCancel && (
          <Button title="Cancelar reserva" variant="danger" onPress={handleCancel} disabled={busy} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[s.row, !last && { borderBottomWidth: 1, borderBottomColor: theme.colors.divider }]}>
      <AppText variant="bodySm" color="textSecondary">{label}</AppText>
      <AppText variant="bodySm" weight="medium" align="right" style={{ flexShrink: 1 }}>{value}</AppText>
    </View>
  );
}

const s = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'flex-start' },

  row: { paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },

  infoBox: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },

  section: { gap: 12 },

});
