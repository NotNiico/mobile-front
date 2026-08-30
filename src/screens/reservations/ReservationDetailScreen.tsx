import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../hooks/useTheme';
import { reservationsApi } from '../../api/reservations';
import { checkinsApi } from '../../api/checkins';
import { formatDateTime, formatRange } from '../../utils/dates';
import { ReservationsStackParamList } from '../../navigation/MainTabs';
import type { Reservation, Checkin, ReservationStatus } from '../../types/api';

type DetailRoute = RouteProp<ReservationsStackParamList, 'ReservationDetail'>;

const STATUS_LABELS: Record<ReservationStatus, string> = {
  Confirmed: 'Confirmada', Pending: 'Pendiente',
  Rejected: 'Rechazada', Cancelled: 'Cancelada',
};

const POLL_INTERVAL = 30_000;
const CHECKIN_WINDOW_MS = 15 * 60 * 1000;

function errMsg(e: any, fallback: string) {
  return e?.response?.data?.message ?? fallback;
}

export default function ReservationDetailScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const { reservationId } = useRoute<DetailRoute>().params;

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [checkin, setCheckin] = useState<Checkin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const prevStatus = useRef<ReservationStatus | null>(null);

  const statusColor = (status: ReservationStatus) => ({
    Confirmed: theme.statusConfirmed,
    Pending: theme.statusPending,
    Rejected: theme.statusRejected,
    Cancelled: theme.statusCancelled,
  }[status]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const { data } = await reservationsApi.detail(reservationId);

      // Avisar si la aprobación cambió de estado mientras hacíamos polling
      if (prevStatus.current === 'Pending' && data.status !== 'Pending') {
        Alert.alert(
          data.status === 'Confirmed' ? 'Reserva confirmada' : 'Reserva rechazada',
          data.status === 'Confirmed'
            ? 'El administrador aprobó tu reserva.'
            : 'El administrador rechazó tu reserva.',
        );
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

  // Polling cada 30s mientras la reserva esté pendiente de aprobación
  useEffect(() => {
    if (reservation?.status !== 'Pending') return;
    const id = setInterval(() => load(true), POLL_INTERVAL);
    return () => clearInterval(id);
  }, [reservation?.status, load]);

  const checkinWindowOpen = (r: Reservation) => {
    const now = Date.now();
    return now >= new Date(r.startTime).getTime() - CHECKIN_WINDOW_MS &&
      now <= new Date(r.endTime).getTime();
  };

  const handleCheckin = async () => {
    if (!checkin?.qrToken) return;
    setBusy(true);
    try {
      await checkinsApi.doCheckin(checkin.qrToken);
      Alert.alert('Checkin realizado', 'Tu presencia fue registrada. ✓');
      await load(true);
    } catch (e) {
      Alert.alert('No se pudo hacer checkin', errMsg(e, 'Intentá de nuevo.'));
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

  if (loading) {
    return (
      <SafeAreaView style={[s.safe, s.centerAll, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={theme.primary} />
      </SafeAreaView>
    );
  }

  if (error || !reservation) {
    return (
      <SafeAreaView style={[s.safe, s.centerAll, { backgroundColor: theme.background }]}>
        <Text style={[s.errorText, { color: theme.statusRejected }]}>{error ?? 'Reserva no encontrada.'}</Text>
        <TouchableOpacity onPress={() => load()}>
          <Text style={[s.retry, { color: theme.primary }]}>Reintentar</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const r = reservation;
  const alreadyCheckedIn = !!checkin?.checkedInAt;
  const canCheckin = r.status === 'Confirmed' && !alreadyCheckedIn && checkinWindowOpen(r);
  const canCancel = r.status === 'Pending' || r.status === 'Confirmed';

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, gap: 20 }}>
        {/* Encabezado */}
        <View style={s.headerRow}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={s.name}>{r.targetName}</Text>
            <Text style={[s.sub, { color: theme.textSecondary }]}>
              {r.type === 'Space' ? 'Espacio' : `Recurso · Cantidad: ${r.quantity ?? 1}`}
            </Text>
          </View>
          <View style={[s.badge, { backgroundColor: statusColor(r.status) + '20' }]}>
            <Text style={[s.badgeText, { color: statusColor(r.status) }]}>{STATUS_LABELS[r.status]}</Text>
          </View>
        </View>

        {/* Datos */}
        <View style={[s.card, { backgroundColor: theme.card }]}>
          <Row label="Horario" value={formatRange(r.startTime, r.endTime)} theme={theme} />
          {!!r.purpose && <Row label="Motivo" value={r.purpose} theme={theme} />}
          <Row label="Reservado por" value={r.userFullName} theme={theme} last />
        </View>

        {/* Estado pendiente: polling */}
        {r.status === 'Pending' && (
          <View style={[s.infoBox, { backgroundColor: theme.statusPending + '14' }]}>
            <ActivityIndicator color={theme.statusPending} />
            <Text style={[s.infoText, { color: theme.textSecondary }]}>
              Esperando la aprobación del administrador. Esta pantalla se actualiza sola.
            </Text>
          </View>
        )}

        {r.status === 'Rejected' && (
          <View style={[s.infoBox, { backgroundColor: theme.statusRejected + '14' }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[s.noteText, { color: theme.statusRejected, fontWeight: '600' }]}>
                El administrador rechazó esta reserva.
              </Text>
              {!!r.approvalComments && (
                <Text style={[s.noteText, { color: theme.textSecondary }]}>
                  Motivo: {r.approvalComments}
                </Text>
              )}
              {!!r.approverName && (
                <Text style={[s.decisionMeta, { color: theme.textLight }]}>
                  {r.approverName}
                  {r.approvalDecidedAt ? ` · ${formatDateTime(r.approvalDecidedAt)}` : ''}
                </Text>
              )}
            </View>
          </View>
        )}

        {r.status === 'Confirmed' && !!r.approvalComments && (
          <View style={[s.infoBox, { backgroundColor: theme.statusConfirmed + '14' }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[s.noteText, { color: theme.textSecondary }]}>
                Nota del administrador: {r.approvalComments}
              </Text>
              {!!r.approverName && (
                <Text style={[s.decisionMeta, { color: theme.textLight }]}>{r.approverName}</Text>
              )}
            </View>
          </View>
        )}

        {/* Checkin / QR solo si la organización tiene el check-in habilitado
            (el backend genera el Checkin al confirmar; si no existe, devuelve 404) */}
        {r.status === 'Confirmed' && checkin && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Checkin</Text>

            {alreadyCheckedIn ? (
              <View style={[s.infoBox, { backgroundColor: theme.statusConfirmed + '14' }]}>
                <Text style={{ fontSize: 20 }}>✓</Text>
                <Text style={[s.infoText, { color: theme.textSecondary }]}>
                  Checkin realizado correctamente.
                </Text>
              </View>
            ) : (
              <>
                {checkin?.qrToken && (
                  <View style={[s.qrBox, { borderColor: theme.border, backgroundColor: theme.card }]}>
                    <Text style={[s.qrLabel, { color: theme.textLight }]}>Código de checkin</Text>
                    <Text style={[s.qrToken, { color: theme.text }]} selectable>{checkin.qrToken}</Text>
                    <Text style={[s.qrHint, { color: theme.textLight }]}>
                      Mostralo en la entrada o tocá el botón para registrar tu presencia.
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[
                    s.primaryBtn,
                    { backgroundColor: theme.cta },
                    (!canCheckin || busy) && { opacity: 0.5 },
                  ]}
                  onPress={handleCheckin}
                  disabled={!canCheckin || busy}
                  activeOpacity={0.85}
                >
                  {busy
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={s.primaryBtnText}>Hacer checkin</Text>
                  }
                </TouchableOpacity>

                {!canCheckin && (
                  <Text style={[s.qrHint, { color: theme.textLight, textAlign: 'center' }]}>
                    El checkin se habilita desde 15 minutos antes del inicio.
                  </Text>
                )}
              </>
            )}
          </View>
        )}

        {/* Cancelar */}
        {canCancel && (
          <TouchableOpacity
            style={[s.cancelBtn, { borderColor: theme.statusRejected }]}
            onPress={handleCancel}
            disabled={busy}
            activeOpacity={0.8}
          >
            <Text style={[s.cancelText, { color: theme.statusRejected }]}>Cancelar reserva</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, theme, last }: {
  label: string; value: string; theme: ReturnType<typeof useTheme>; last?: boolean;
}) {
  return (
    <View style={[s.row, !last && { borderBottomWidth: 1, borderBottomColor: theme.divider }]}>
      <Text style={[s.rowLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[s.rowValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  centerAll: { justifyContent: 'center', alignItems: 'center', gap: 12 },
  errorText: { fontSize: 15, textAlign: 'center', paddingHorizontal: 24 },
  retry: { fontSize: 15, fontWeight: '600' },

  headerRow: { flexDirection: 'row', alignItems: 'flex-start' },
  name: { fontSize: 22, fontWeight: '700', color: '#111827' },
  sub: { fontSize: 14, marginTop: 4 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '700' },

  card: {
    borderRadius: 16, paddingHorizontal: 16,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  row: { paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  rowLabel: { fontSize: 14 },
  rowValue: { fontSize: 14, fontWeight: '500', flexShrink: 1, textAlign: 'right' },

  infoBox: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, borderRadius: 12,
  },
  infoText: { fontSize: 14, flex: 1, lineHeight: 20 },
  noteText: { fontSize: 14, lineHeight: 20 },
  decisionMeta: { fontSize: 12, lineHeight: 16 },

  section: { gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111827' },

  qrBox: {
    borderWidth: 1, borderRadius: 12, padding: 16, gap: 6, alignItems: 'center',
  },
  qrLabel: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
  qrToken: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  qrHint: { fontSize: 12, lineHeight: 18 },

  primaryBtn: { height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  cancelBtn: {
    height: 48, borderRadius: 24, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  cancelText: { fontSize: 15, fontWeight: '600' },
});
