import { useMemo, useState } from 'react';
import {
  View, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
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
import type { BusinessHours, Space, SpaceAvailability } from '../../types/api';

type DetailRoute = RouteProp<SpacesStackParamList, 'SpaceDetail'>;

const DAYS_AHEAD = 60;

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function dateToStr(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function todayDateStr() {
  return dateToStr(new Date());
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
      dow: d.getDay(),
    };
  });
}

function slotHoursFor(day: BusinessHours | undefined): number[] {
  if (!day || !day.isOpen) return [];

  const [openHour, openMinutes] = day.openTime.split(':').map(Number);
  const [closeHour] = day.closeTime.split(':').map(Number);
  const first = openMinutes > 0 ? openHour + 1 : openHour;

  return Array.from({ length: Math.max(0, closeHour - first + 1) }, (_, i) => first + i);
}

function toServerTime(dateStr: string, hour: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, hour, 0, 0).toISOString().slice(0, 19);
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

  const space = useFetch<Space>(() => spacesApi.detail(spaceId), [spaceId]);

  const schedule = space.data?.businessHours ?? [];
  const scheduleFor = (dow: number) => schedule.find((h) => h.dayOfWeek === dow);
  const isClosed = (dow: number) => schedule.length > 0 && !scheduleFor(dow)?.isOpen;

  const firstOpen = dates.find((d) => !isClosed(d.dow)) ?? dates[0];
  const dateStr = pickedDate ?? firstOpen.iso;

  const selectedDow = dates.find((d) => d.iso === dateStr)?.dow ?? 0;
  const daySchedule = scheduleFor(selectedDow);
  const slotHours = slotHoursFor(daySchedule);

  const isToday = dateStr === todayDateStr();
  const availability = useFetch<SpaceAvailability>(
    () => {
      const { from, to } = dayRangeServer(dateStr);
      return spacesApi.availability(spaceId, from, to);
    },
    [spaceId, dateStr],
  );

  const [selectedStart, setSelectedStart] = useState<number | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<number | null>(null);
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleDatePress = (iso: string) => {
    setPickedDate(iso);
    setSelectedStart(null);
    setSelectedEnd(null);
  };

  const busyHours = useMemo(() => {
    const set = new Set<number>();
    for (const slot of availability.data?.busySlots ?? []) {
      const start = new Date(slot.startTime);
      const end = new Date(slot.endTime);
      // Si la reserva termina pasado en punto (ej: 11:30), ocupar también esa hora
      const endHour = end.getMinutes() > 0 ? end.getHours() + 1 : end.getHours();
      for (let h = start.getHours(); h < endHour; h++) set.add(h);
    }
    return set;
  }, [availability.data]);

  const isPast = (hour: number) => {
    if (!isToday) return false;
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d, hour, 0, 0).getTime() < Date.now();
  };

  const handleSlotPress = (hour: number) => {
    if (busyHours.has(hour) || isPast(hour)) return;
    if (selectedStart === null || (selectedEnd !== null)) {
      setSelectedStart(hour);
      setSelectedEnd(null);
    } else if (hour > selectedStart) {
      setSelectedEnd(hour);
    } else {
      setSelectedStart(hour);
    }
  };

  const isSelected = (hour: number) =>
    hour === selectedStart || hour === selectedEnd ||
    (selectedStart !== null && selectedEnd !== null && hour > selectedStart && hour < selectedEnd);

  const handleReserve = async () => {
    if (selectedStart === null || selectedEnd === null) {
      Alert.alert('Seleccioná un horario', 'Elegí un horario de inicio y uno de fin.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await reservationsApi.create({
        type: 1,
        targetId: spaceId,
        startTime: toServerTime(dateStr, selectedStart),
        endTime: toServerTime(dateStr, selectedEnd),
        purpose: purpose.trim(),
        quantity: null,
      });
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
  const canReserve = selectedStart !== null && selectedEnd !== null;

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: c.background }]} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <ImageCarousel
          urls={sp.images?.map((i) => i.url) ?? []}
          name={sp.name}
          emptyLabel="Sin imágenes"
        />

        <View style={s.content}>
          {/* Info del espacio */}
          <AppText variant="h2" style={{ marginBottom: 4 }}>{sp.name}</AppText>
          <AppText color="textSecondary" style={{ marginBottom: 12 }}>
            {sp.type}{sp.description ? ` · ${sp.description}` : ''}
          </AppText>

          {/* Tags de características */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tagsScroll}>
            <View style={s.tagsRow}>
              {spaceFeatures(sp).map((f) => <Chip key={f} label={f} />)}
            </View>
          </ScrollView>

          {/* Selector de fecha */}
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
          </View>

          {/* Selector de horario */}
          <View style={s.section}>
            <SectionTitle>Seleccioná un horario</SectionTitle>

            {daySchedule?.isOpen && (
              <AppText variant="bodySm" color="textSecondary" style={{ marginBottom: 8 }}>
                Disponible de {daySchedule.openTime} a {daySchedule.closeTime}
              </AppText>
            )}

            {availability.loading
              ? <ActivityIndicator color={c.primary} style={{ alignSelf: 'flex-start' }} />
              : slotHours.length === 0
              ? (
                <AppText variant="bodySm" color="textSecondary">
                  Este espacio no se puede reservar este día.
                </AppText>
              )
              : (
                <View style={s.slotsGrid}>
                  {slotHours.map((h) => {
                    const disabled = busyHours.has(h) || isPast(h);
                    const selected = isSelected(h);
                    return (
                      <TouchableOpacity
                        key={h}
                        style={[
                          s.slot,
                          { borderColor: c.border, backgroundColor: c.surface, borderRadius: theme.radii.md },
                          selected && { backgroundColor: c.primary, borderColor: c.primary },
                          disabled && { backgroundColor: c.surfaceAlt, opacity: 0.5 },
                        ]}
                        onPress={() => handleSlotPress(h)}
                        disabled={disabled}
                        activeOpacity={0.8}
                      >
                        <AppText
                          variant="bodySm"
                          weight={selected ? 'semibold' : 'regular'}
                          color={selected ? 'onPrimary' : 'text'}
                          style={disabled && { textDecorationLine: 'line-through' }}
                        >
                          {pad(h)}:00
                        </AppText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )
            }
          </View>

          {/* Motivo */}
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

          {/* Disclaimer si requiere aprobación */}
          {sp.requiresApproval && (
            <AppText variant="label" weight="regular" color="textMuted" align="center" style={{ marginBottom: 8 }}>
              Sujeto a aprobación del administrador
            </AppText>
          )}
        </View>
      </ScrollView>

      {/* Botón fijo en el fondo */}
      <View style={[s.footer, { backgroundColor: c.background, borderTopColor: c.divider }]}>
        <Button
          title={canReserve
            ? `Reservar · ${pad(selectedStart!)}:00 - ${pad(selectedEnd!)}:00`
            : 'Seleccioná inicio y fin'}
          onPress={handleReserve}
          loading={submitting}
          disabled={!canReserve}
        />
      </View>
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

  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slot: {
    width: 80, height: 46, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },

  footer: { padding: 16, paddingBottom: 24, borderTopWidth: 1 },
});
