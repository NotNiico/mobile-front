import { useState } from 'react';
import {
  View, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../hooks/useTheme';
import { useResourceBooking } from '../../hooks/useResourceBooking';
import { reservationsApi } from '../../api/reservations';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import ImageCarousel from '../../components/ImageCarousel';
import { Input } from '../../components/Input';
import QueryState from '../../components/QueryState';
import SectionTitle from '../../components/SectionTitle';
import { SpacesStackParamList } from '../../navigation/MainTabs';
import ReservationPicker from './components/ReservationPicker';

type DetailRoute = RouteProp<SpacesStackParamList, 'ResourceDetail'>;

export default function ResourceDetailScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const tone = c.secondary;
  const navigation = useNavigation<any>();
  const { resourceId } = useRoute<DetailRoute>().params;

  const booking = useResourceBooking(resourceId);
  const { resource } = booking;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (range: { startTime: string; endTime: string }) => {
    setSubmitting(true);
    try {
      const { data } = await reservationsApi.create({
        type: 2,
        targetId: resourceId,
        ...range,
        purpose: purpose.trim(),
        quantity: booking.quantity,
      });
      setPickerOpen(false);
      booking.refreshAvailability();
      const confirmed = data.status === 'Confirmed';
      Alert.alert(
        confirmed ? 'Reserva confirmada' : 'Reserva enviada',
        confirmed
          ? 'Tu reserva fue confirmada.'
          : 'Tu reserva quedó pendiente de aprobación del administrador.',
        [
          { text: 'Cerrar', style: 'cancel' },
          {
            text: 'Ver mis reservas',
            onPress: () => navigation.navigate('ReservationsTab', {
              screen: 'ReservationDetail',
              params: { reservationId: data.id },
              initial: false,
            }),
          },
        ],
        { cancelable: true },
      );
    } catch (e: any) {
      Alert.alert('No se pudo reservar', e?.response?.data?.message ?? 'Intentá de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReserveDaily = () => {
    const range = booking.dailyServerRange();
    if (!range) {
      Alert.alert('Días no disponibles', 'El retiro y la devolución tienen que caer en días habilitados.');
      return;
    }
    submit(range);
  };

  const handleDayPress = (iso: string) => {
    const problem = booking.pickDay(iso);
    if (problem) Alert.alert('Rango no disponible', problem);
  };

  if ((resource.loading && !resource.data) || resource.error || !resource.data) {
    return (
      <SafeAreaView style={[common.safe, { backgroundColor: c.background }]}>
        <QueryState
          fill
          loading={resource.loading && !resource.data}
          error={resource.error ?? (!resource.loading ? 'No se encontró el recurso.' : null)}
          onRetry={resource.refetch}
        />
      </SafeAreaView>
    );
  }

  const r = resource.data;

  const qtyButton = (label: string, delta: number, disabled: boolean) => (
    <TouchableOpacity
      style={[
        s.qtyBtn,
        { borderColor: c.border, backgroundColor: c.surface, borderRadius: theme.radii.md },
        disabled && s.disabled,
      ]}
      onPress={() => booking.changeQuantity(delta)}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <AppText variant="h3" weight="semibold">{label}</AppText>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: c.background }]} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <ImageCarousel
          urls={r.imageUrl ? [r.imageUrl] : []}
          name={r.name}
          emptyLabel="Sin imagen"
        />

        <View style={s.content}>
          <AppText variant="h2" style={{ marginBottom: 4 }}>{r.name}</AppText>
          <AppText color="textSecondary" style={{ marginBottom: 12 }}>
            {r.category}{r.description ? ` · ${r.description}` : ''}
          </AppText>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tagsScroll}>
            <View style={s.tagsRow}>
              {[
                `Cantidad total: ${booking.totalUnits}`,
                booking.isDaily ? 'Préstamo por días' : 'Reserva por horas',
              ].map((f) => (
                <Chip key={f} label={f} tone={tone} />
              ))}
            </View>
          </ScrollView>

          <View style={s.section}>
            <SectionTitle>Cantidad</SectionTitle>
            <View style={s.qtyRow}>
              {qtyButton('−', -1, booking.quantity <= 1)}
              <AppText variant="h3" weight="bold" align="center" style={s.qtyValue}>
                {booking.quantity}
              </AppText>
              {qtyButton('+', 1, booking.quantity >= booking.maxSelectable)}
              <AppText variant="label" weight="regular" color="textMuted" style={{ flex: 1 }}>
                {booking.availableLabel}
              </AppText>
            </View>
          </View>

          <View style={s.section}>
            <SectionTitle>{booking.isDaily ? 'Seleccioná los días' : 'Seleccioná un día'}</SectionTitle>

            {booking.isDaily && (
              <>
                <AppText variant="bodySm" color="textSecondary" style={s.rangeLabel}>
                  {booking.rangeLabel}
                </AppText>
                <AppText variant="label" weight="regular" color="textMuted" style={s.rangeLabel}>
                  {booking.limitsLabel}
                </AppText>
              </>
            )}

            {booking.loadingAvailability
              ? <ActivityIndicator color={tone} style={{ alignSelf: 'flex-start' }} />
              : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={s.datesRow}>
                    {booking.days.map((d) => {
                      const active = booking.isDaily ? d.inRange : d.selected;
                      const disabled = booking.isDaily ? d.disabled : d.closed;
                      return (
                        <TouchableOpacity
                          key={d.iso}
                          style={[
                            s.dateChip,
                            { borderColor: c.border, backgroundColor: c.surface, borderRadius: theme.radii.md },
                            active && { backgroundColor: tone, borderColor: tone },
                            disabled && s.disabled,
                          ]}
                          onPress={() => (booking.isDaily ? handleDayPress(d.iso) : booking.selectDate(d.iso))}
                          disabled={disabled}
                          activeOpacity={0.8}
                        >
                          <AppText variant="caption" color={active ? 'onPrimary' : 'textSecondary'} style={s.weekday}>
                            {d.weekday}
                          </AppText>
                          <AppText variant="h3" weight="bold" color={active ? 'onPrimary' : 'text'}>
                            {d.day}
                          </AppText>
                          {booking.isDaily && (
                            <AppText variant="caption" color={active ? 'onPrimary' : 'textMuted'} style={s.units}>
                              {d.closed ? '—' : `${d.freeUnits}u`}
                            </AppText>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              )
            }

            {!booking.isDaily && (
              <AppText variant="bodySm" color="textSecondary" style={{ marginTop: 12 }}>
                {booking.scheduleLabel}
              </AppText>
            )}
          </View>

          <View style={s.section}>
            <SectionTitle>Motivo (opcional)</SectionTitle>
            <Input
              placeholder="Ej: Presentación para clientes..."
              value={purpose}
              onChangeText={setPurpose}
              multiline
              numberOfLines={3}
            />
          </View>

          {r.requiresApproval && (
            <AppText variant="label" weight="regular" color="textMuted" align="center" style={{ marginBottom: 8 }}>
              Sujeto a aprobación del administrador
            </AppText>
          )}
        </View>
      </ScrollView>

      <View style={[s.footer, { backgroundColor: c.background, borderTopColor: c.divider }]}>
        {booking.isDaily ? (
          <Button
            title={!booking.rangeStarted
              ? 'Seleccioná los días'
              : booking.rangeOutOfLimits
                ? booking.outOfLimitsLabel
                : booking.summaryLabel}
            onPress={handleReserveDaily}
            loading={submitting}
            disabled={!booking.rangeStarted || booking.rangeOutOfLimits}
          />
        ) : (
          <Button
            title="Reservar este recurso"
            onPress={() => setPickerOpen(true)}
            disabled={!booking.canReserveHourly}
          />
        )}
      </View>

      {!booking.isDaily && (
        <ReservationPicker
          visible={pickerOpen}
          dateLabel={booking.dateLabel}
          durationOptions={booking.durationOptions}
          formatDuration={booking.formatDuration}
          slotsFor={booking.slotsFor}
          submitting={submitting}
          onCancel={() => setPickerOpen(false)}
          onConfirm={(start, duration) => submit(booking.hourlyServerRange(start, duration))}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  content: { padding: 24 },

  tagsScroll: { marginBottom: 24 },
  tagsRow: { flexDirection: 'row', gap: 8 },

  section: { marginBottom: 24 },

  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyBtn: {
    width: 44, height: 44, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  qtyValue: { minWidth: 32 },

  rangeLabel: { marginBottom: 8 },

  datesRow: { flexDirection: 'row', gap: 10 },
  dateChip: {
    width: 56, height: 74, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', gap: 1,
  },
  weekday: { textTransform: 'capitalize' },
  units: { fontSize: 10 },
  disabled: { opacity: 0.35 },

  footer: { padding: 16, paddingBottom: 24, borderTopWidth: 1 },
});
