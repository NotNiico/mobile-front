import { useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../hooks/useTheme';
import { useFetch } from '../../hooks/useFetch';
import { spacesApi } from '../../api/spaces';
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
import type { Space, SpaceAvailability } from '../../types/api';
import ReservationPicker, { type SlotOption } from './components/ReservationPicker';

type DetailRoute = RouteProp<SpacesStackParamList, 'SpaceDetail'>;

const DAYS_AHEAD = 60;
const FALLBACK_MIN_DURATION = 60;
const FALLBACK_MAX_DURATION = 720;

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function dateToStr(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function todayDateStr() {
  return dateToStr(new Date());
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function formatMinutes(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

function formatDuration(minutes: number): string {
  if (minutes % 60 === 0) return minutes === 60 ? '1 hora' : `${minutes / 60} horas`;
  if (minutes > 60) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return `${minutes} minutos`;
}

function buildDates(count: number) {
  const base = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    return {
      iso: dateToStr(d),
      weekday: d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', ''),
      day: d.getDate(),
      month: d.getMonth() + 1,
      dow: d.getDay(),
    };
  });
}

function toServerTime(dateStr: string, minutes: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, minutes, 0).toISOString().slice(0, 19);
}

function dayRangeServer(dateStr: string): { from: string; to: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return {
    from: new Date(y, m - 1, d, 0, 0, 0).toISOString().slice(0, 19),
    to: new Date(y, m - 1, d + 1, 0, 0, 0).toISOString().slice(0, 19),
  };
}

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

  const dates = useMemo(() => buildDates(DAYS_AHEAD), []);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const space = useFetch<Space>(() => spacesApi.detail(spaceId), [spaceId]);

  const schedule = space.data?.businessHours ?? [];
  const step = space.data?.minDurationMinutes ?? FALLBACK_MIN_DURATION;
  const maxDuration = space.data?.maxDurationMinutes ?? FALLBACK_MAX_DURATION;

  const scheduleFor = (dow: number) => schedule.find((h) => h.dayOfWeek === dow);
  const isClosed = (dow: number) => schedule.length > 0 && !scheduleFor(dow)?.isOpen;

  const firstOpen = dates.find((d) => !isClosed(d.dow)) ?? dates[0];
  const dateStr = pickedDate ?? firstOpen.iso;
  const selectedDate = dates.find((d) => d.iso === dateStr) ?? firstOpen;
  const dateLabel = `${selectedDate.weekday} ${pad(selectedDate.day)}/${pad(selectedDate.month)}`;

  const daySchedule = scheduleFor(selectedDate.dow);
  const openMinutes = daySchedule?.isOpen ? toMinutes(daySchedule.openTime) : 0;
  const closeMinutes = daySchedule?.isOpen ? toMinutes(daySchedule.closeTime) : 0;
  const dayWindow = closeMinutes - openMinutes;

  const isToday = dateStr === todayDateStr();
  const availability = useFetch<SpaceAvailability>(
    () => {
      const { from, to } = dayRangeServer(dateStr);
      return spacesApi.availability(spaceId, from, to);
    },
    [spaceId, dateStr],
  );

  const busyIntervals = useMemo(() => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dayStart = new Date(y, m - 1, d, 0, 0, 0).getTime();
    return (availability.data?.busySlots ?? [])
      .map((slot) => ({
        start: Math.max(0, (new Date(slot.startTime).getTime() - dayStart) / 60000),
        end: Math.min(1440, (new Date(slot.endTime).getTime() - dayStart) / 60000),
      }))
      .filter((i) => i.end > i.start);
  }, [availability.data, dateStr]);

  const overlapsBusy = (start: number, end: number) =>
    busyIntervals.some((i) => start < i.end && end > i.start);

  const isPast = (minutes: number) => {
    if (!isToday) return false;
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d, 0, minutes, 0).getTime() < Date.now();
  };

  const durationOptions = useMemo(() => {
    const cap = Math.min(maxDuration, dayWindow);
    const options: number[] = [];
    for (let d = step; d <= cap; d += step) options.push(d);
    return options;
  }, [step, maxDuration, dayWindow]);

  const slotsFor = (duration: number): SlotOption[] => {
    const out: SlotOption[] = [];
    for (let t = openMinutes; t + duration <= closeMinutes; t += step) {
      if (overlapsBusy(t, t + duration) || isPast(t)) continue;
      out.push({ start: t, end: t + duration, label: `${formatMinutes(t)} - ${formatMinutes(t + duration)}` });
    }
    return out;
  };

  const handleDatePress = (iso: string) => setPickedDate(iso);

  const handleConfirm = async (start: number, duration: number) => {
    setSubmitting(true);
    try {
      const { data } = await reservationsApi.create({
        type: 1,
        targetId: spaceId,
        startTime: toServerTime(dateStr, start),
        endTime: toServerTime(dateStr, start + duration),
        purpose: purpose.trim(),
        quantity: null,
      });
      setPickerOpen(false);
      availability.refetch();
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
  const canOpenPicker = !!daySchedule?.isOpen && durationOptions.length > 0 && !availability.loading;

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
                {dates.map((d) => {
                  const selected = d.iso === dateStr;
                  const closed = isClosed(d.dow);
                  return (
                    <TouchableOpacity
                      key={d.iso}
                      style={[
                        s.dateChip,
                        { borderColor: c.border, backgroundColor: c.surface, borderRadius: theme.radii.md },
                        selected && { backgroundColor: c.primary, borderColor: c.primary },
                        closed && s.disabled,
                      ]}
                      onPress={() => handleDatePress(d.iso)}
                      disabled={closed}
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

            {daySchedule?.isOpen ? (
              <AppText variant="bodySm" color="textSecondary" style={{ marginTop: 12 }}>
                Disponible de {daySchedule.openTime} a {daySchedule.closeTime} · reservas de {formatDuration(step)} a {formatDuration(Math.min(maxDuration, dayWindow))}
              </AppText>
            ) : (
              <AppText variant="bodySm" color="textSecondary" style={{ marginTop: 12 }}>
                Este espacio no se puede reservar este día.
              </AppText>
            )}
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
          disabled={!canOpenPicker}
        />
      </View>

      <ReservationPicker
        visible={pickerOpen}
        dateLabel={dateLabel}
        durationOptions={durationOptions}
        formatDuration={formatDuration}
        slotsFor={slotsFor}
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
