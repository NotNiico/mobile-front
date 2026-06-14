import { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../hooks/useTheme';
import { useFetch } from '../../hooks/useFetch';
import { spacesApi } from '../../api/spaces';
import { reservationsApi } from '../../api/reservations';
import { SpacesStackParamList } from '../../navigation/MainTabs';
import type { Space, SpaceAvailability } from '../../types/api';

type DetailRoute = RouteProp<SpacesStackParamList, 'SpaceDetail'>;

const SLOT_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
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
    const dow = d.getDay();
    return {
      iso: dateToStr(d),
      weekday: d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', ''),
      day: d.getDate(),
      weekend: dow === 0 || dow === 6,
    };
  });
}

// El usuario elige horas en su zona local. El backend espera el datetime sin Z
// e interpreta ese valor como UTC, así que convertimos local -> UTC antes de enviar.
// Ej: 17:00 local (UTC-3) -> "...T20:00:00".
function toServerTime(dateStr: string, hour: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, hour, 0, 0).toISOString().slice(0, 19);
}

// Rango UTC que cubre todo el día local seleccionado (para consultar disponibilidad).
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
  const navigation = useNavigation<any>();
  const { spaceId } = useRoute<DetailRoute>().params;

  const dates = useMemo(() => buildDates(DAYS_AHEAD), []);
  const [dateStr, setDateStr] = useState((dates.find((d) => !d.weekend) ?? dates[0]).iso);
  const isToday = dateStr === todayDateStr();

  const space = useFetch<Space>(() => spacesApi.detail(spaceId), [spaceId]);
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
    setDateStr(iso);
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
        [{
          text: 'Ver mis reservas',
          onPress: () => navigation.navigate('ReservationsTab', {
            screen: 'ReservationDetail',
            params: { reservationId: data.id },
          }),
        }],
      );
    } catch (e: any) {
      Alert.alert('No se pudo reservar', e?.response?.data?.message ?? 'Intentá de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  if (space.loading && !space.data) {
    return (
      <SafeAreaView style={[s.safe, s.centerAll, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={theme.primary} />
      </SafeAreaView>
    );
  }

  if (space.error || !space.data) {
    return (
      <SafeAreaView style={[s.safe, s.centerAll, { backgroundColor: theme.background }]}>
        <Text style={[s.errorText, { color: theme.statusRejected }]}>
          {space.error ?? 'No se encontró el espacio.'}
        </Text>
        <TouchableOpacity onPress={space.refetch}>
          <Text style={[s.retry, { color: theme.primary }]}>Reintentar</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const sp = space.data;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Imagen placeholder */}
        <View style={[s.imagePlaceholder, { backgroundColor: theme.primary + '20' }]}>
          <Text style={[s.imagePlaceholderText, { color: theme.primary }]}>Vista previa del espacio</Text>
        </View>

        <View style={s.content}>
          {/* Info del espacio */}
          <Text style={s.spaceName}>{sp.name}</Text>
          <Text style={[s.location, { color: theme.textSecondary }]}>
            {sp.type}{sp.description ? ` · ${sp.description}` : ''}
          </Text>

          {/* Tags de características */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tagsScroll}>
            {spaceFeatures(sp).map((f) => (
              <View key={f} style={[s.tag, { backgroundColor: theme.primary + '14', borderColor: theme.primary + '30' }]}>
                <Text style={[s.tagText, { color: theme.primaryDark }]}>{f}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Selector de fecha */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Seleccioná un día</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={s.datesRow}>
                {dates.map((d) => {
                  const selected = d.iso === dateStr;
                  return (
                    <TouchableOpacity
                      key={d.iso}
                      style={[
                        s.dateChip,
                        { borderColor: theme.border, backgroundColor: theme.card },
                        selected && { backgroundColor: theme.primary, borderColor: theme.primary },
                        d.weekend && s.dateChipDisabled,
                      ]}
                      onPress={() => handleDatePress(d.iso)}
                      disabled={d.weekend}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.dateWeekday, { color: selected ? '#fff' : theme.textSecondary }]}>
                        {d.weekday}
                      </Text>
                      <Text style={[s.dateDay, { color: selected ? '#fff' : theme.text }]}>
                        {d.day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* Selector de horario */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Seleccioná un horario</Text>

            {availability.loading
              ? <ActivityIndicator color={theme.primary} style={{ alignSelf: 'flex-start' }} />
              : (
                <View style={s.slotsGrid}>
                  {SLOT_HOURS.map((h) => {
                    const disabled = busyHours.has(h) || isPast(h);
                    const selected = isSelected(h);
                    return (
                      <TouchableOpacity
                        key={h}
                        style={[
                          s.slot,
                          { borderColor: theme.border, backgroundColor: theme.card },
                          selected && { backgroundColor: theme.primary, borderColor: theme.primary },
                          disabled && { backgroundColor: theme.border, opacity: 0.5 },
                        ]}
                        onPress={() => handleSlotPress(h)}
                        disabled={disabled}
                        activeOpacity={0.8}
                      >
                        <Text style={[
                          s.slotText,
                          selected && { color: '#fff', fontWeight: '600' },
                          disabled && { textDecorationLine: 'line-through' },
                        ]}>
                          {pad(h)}:00
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )
            }
          </View>

          {/* Motivo */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Motivo (opcional)</Text>
            <TextInput
              style={[s.textarea, { borderColor: theme.border, color: theme.text }]}
              placeholder="Ej: Reunión de equipo..."
              placeholderTextColor={theme.textLight}
              value={purpose}
              onChangeText={setPurpose}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Disclaimer si requiere aprobación */}
          {sp.requiresApproval && (
            <Text style={[s.disclaimer, { color: theme.textLight }]}>
              Sujeto a aprobación del administrador
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Botón fijo en el fondo */}
      <View style={[s.footer, { backgroundColor: theme.background, borderTopColor: theme.border }]}>
        <TouchableOpacity
          style={[s.reserveBtn, { backgroundColor: theme.cta }, (selectedStart === null || selectedEnd === null) && { opacity: 0.5 }]}
          onPress={handleReserve}
          disabled={submitting || selectedStart === null || selectedEnd === null}
          activeOpacity={0.85}
        >
          {submitting
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.reserveBtnText}>
                {selectedStart !== null && selectedEnd !== null
                  ? `Reservar · ${pad(selectedStart)}:00 - ${pad(selectedEnd)}:00`
                  : 'Seleccioná inicio y fin'
                }
              </Text>
          }
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  centerAll: { justifyContent: 'center', alignItems: 'center', gap: 12 },
  errorText: { fontSize: 15, textAlign: 'center', paddingHorizontal: 24 },
  retry: { fontSize: 15, fontWeight: '600' },

  imagePlaceholder: {
    height: 180, alignItems: 'center', justifyContent: 'center',
  },
  imagePlaceholderText: { fontSize: 15, fontWeight: '500' },

  content: { padding: 24, gap: 0 },
  spaceName: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 4 },
  location: { fontSize: 15, marginBottom: 12 },

  tagsScroll: { marginBottom: 24 },
  tag: {
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
    marginRight: 8,
  },
  tagText: { fontSize: 13, fontWeight: '500' },

  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111827', marginBottom: 12 },

  datesRow: { flexDirection: 'row', gap: 10 },
  dateChip: {
    width: 56, height: 64, borderRadius: 12, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  dateChipDisabled: { opacity: 0.35 },
  dateWeekday: { fontSize: 12, textTransform: 'capitalize' },
  dateDay: { fontSize: 18, fontWeight: '700' },

  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slot: {
    width: 80, height: 46, borderRadius: 12, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  slotText: { fontSize: 14, color: '#374151' },

  textarea: {
    borderWidth: 1, borderRadius: 12, padding: 14,
    fontSize: 15, minHeight: 80,
  },

  disclaimer: { fontSize: 13, textAlign: 'center', marginBottom: 8 },

  footer: {
    padding: 16, paddingBottom: 24,
    borderTopWidth: 1,
  },
  reserveBtn: {
    height: 50, borderRadius: 25,
    alignItems: 'center', justifyContent: 'center',
  },
  reserveBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
