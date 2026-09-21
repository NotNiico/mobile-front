import { useState } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../hooks/useTheme';
import { useSpaceBooking } from '../../hooks/useSpaceBooking';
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
import type { Space } from '../../types/api';
import ReservationPicker from './components/ReservationPicker';

type DetailRoute = RouteProp<SpacesStackParamList, 'SpaceDetail'>;

function spaceFeatures(sp: Space): string[] {
  const f = [`${sp.capacity} persona${sp.capacity !== 1 ? 's' : ''}`];
  if (sp.hasProjector) f.push('Proyector');
  if (sp.hasSound) f.push('Sonido');
  if (sp.isCoworking) f.push('Coworking');
  return f;
}

export default function SpaceDetailScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const navigation = useNavigation<any>();
  const { spaceId } = useRoute<DetailRoute>().params;

  const booking = useSpaceBooking(spaceId);
  const { space } = booking;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async (start: number, duration: number) => {
    setSubmitting(true);
    try {
      const { data } = await reservationsApi.create({
        type: 1,
        targetId: spaceId,
        ...booking.serverRange(start, duration),
        purpose: purpose.trim(),
        quantity: null,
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

  if ((space.loading && !space.data) || space.error || !space.data) {
    return (
      <SafeAreaView style={[common.safe, { backgroundColor: c.background }]}>
        <QueryState
          fill
          loading={space.loading && !space.data}
          error={space.error ?? (!space.loading ? 'No se encontró el espacio.' : null)}
          onRetry={space.refetch}
        />
      </SafeAreaView>
    );
  }

  const sp = space.data;

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: c.background }]} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <ImageCarousel
          urls={sp.images?.map((i) => i.url) ?? []}
          name={sp.name}
          emptyLabel="Sin imágenes"
        />

        <View style={s.content}>
          <AppText variant="h2" style={{ marginBottom: 4 }}>{sp.name}</AppText>
          <AppText color="textSecondary" style={{ marginBottom: 12 }}>
            {sp.type}{sp.description ? ` · ${sp.description}` : ''}
          </AppText>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tagsScroll}>
            <View style={s.tagsRow}>
              {spaceFeatures(sp).map((f) => <Chip key={f} label={f} />)}
            </View>
          </ScrollView>

          <View style={s.section}>
            <SectionTitle>Seleccioná un día</SectionTitle>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={s.datesRow}>
                {booking.days.map((d) => {
                  const selected = d.iso === booking.dateStr;
                  return (
                    <TouchableOpacity
                      key={d.iso}
                      style={[
                        s.dateChip,
                        { borderColor: c.border, backgroundColor: c.surface, borderRadius: theme.radii.md },
                        selected && { backgroundColor: c.primary, borderColor: c.primary },
                        d.closed && s.disabled,
                      ]}
                      onPress={() => booking.selectDate(d.iso)}
                      disabled={d.closed}
                      activeOpacity={0.8}
                    >
                      <AppText variant="caption" color={selected ? 'onPrimary' : 'textSecondary'} style={s.weekday}>
                        {d.weekday}
                      </AppText>
                      <AppText variant="h3" weight="bold" color={selected ? 'onPrimary' : 'text'}>
                        {d.day}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <AppText variant="bodySm" color="textSecondary" style={{ marginTop: 12 }}>
              {booking.scheduleLabel}
            </AppText>
          </View>

          <View style={s.section}>
            <SectionTitle>Motivo (opcional)</SectionTitle>
            <Input
              placeholder="Ej: Reunión de equipo..."
              value={purpose}
              onChangeText={setPurpose}
              multiline
              numberOfLines={3}
            />
          </View>

          {sp.requiresApproval && (
            <AppText variant="label" weight="regular" color="textMuted" align="center" style={{ marginBottom: 8 }}>
              Sujeto a aprobación del administrador
            </AppText>
          )}
        </View>
      </ScrollView>

      <View style={[s.footer, { backgroundColor: c.background, borderTopColor: c.divider }]}>
        <Button
          title="Reservar este espacio"
          onPress={() => setPickerOpen(true)}
          disabled={!booking.canReserve}
        />
      </View>

      <ReservationPicker
        visible={pickerOpen}
        dateLabel={booking.dateLabel}
        durationOptions={booking.durationOptions}
        formatDuration={booking.formatDuration}
        slotsFor={booking.slotsFor}
        submitting={submitting}
        onCancel={() => setPickerOpen(false)}
        onConfirm={handleConfirm}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  content: { padding: 24 },

  tagsScroll: { marginBottom: 24 },
  tagsRow: { flexDirection: 'row', gap: 8 },

  section: { marginBottom: 24 },

  datesRow: { flexDirection: 'row', gap: 10 },
  dateChip: {
    width: 56, height: 64, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', gap: 2,
  },
  weekday: { textTransform: 'capitalize' },
  disabled: { opacity: 0.35 },

  footer: { padding: 16, paddingBottom: 24, borderTopWidth: 1 },
});
