import { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../hooks/useTheme';
import { useFetch } from '../../hooks/useFetch';
import { resourcesApi } from '../../api/resources';
import { reservationsApi } from '../../api/reservations';
import { SpacesStackParamList } from '../../navigation/MainTabs';
import type { Resource, ResourceAvailability } from '../../types/api';

type DetailRoute = RouteProp<SpacesStackParamList, 'ResourceDetail'>;

const DAYS_AHEAD = 60;
// Ventana horaria diaria que ocupa la reserva de un recurso (se reserva por día completo).
const START_HOUR = 9;
const END_HOUR = 18;

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function dateToStr(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function todayDateStr() {
  return dateToStr(new Date());
}

function ddmm(iso: string) {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

// Cantidad de días (inclusive) entre dos fechas YYYY-MM-DD.
function daysBetween(a: string, b: string) {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const start = new Date(ay, am - 1, ad).getTime();
  const end = new Date(by, bm - 1, bd).getTime();
  return Math.round((end - start) / 86400000) + 1;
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

// El usuario elige en su zona local. El backend espera el datetime sin Z e
// interpreta ese valor como UTC, así que convertimos local -> UTC antes de enviar.
function toServerTime(dateStr: string, hour: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, hour, 0, 0).toISOString().slice(0, 19);
}

// Rango UTC que cubre toda la ventana visible (para una sola consulta de disponibilidad).
function windowRangeServer(days: number): { from: string; to: string } {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + days);
  return { from: from.toISOString().slice(0, 19), to: to.toISOString().slice(0, 19) };
}

export default function ResourceDetailScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const { resourceId } = useRoute<DetailRoute>().params;

  const dates = useMemo(() => buildDates(DAYS_AHEAD), []);

  const resource = useFetch<Resource>(() => resourcesApi.detail(resourceId), [resourceId]);
  const availability = useFetch<ResourceAvailability>(
    () => {
      const { from, to } = windowRangeServer(DAYS_AHEAD);
      return resourcesApi.availability(resourceId, from, to);
    },
    [resourceId],
  );

  const totalUnits = availability.data?.totalQuantity ?? resource.data?.quantity ?? 0;

  const [qty, setQty] = useState(1);
  const [startD, setStartD] = useState<string | null>(null);
  const [endD, setEndD] = useState<string | null>(null);
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Unidades libres por día = total - suma de cantidades reservadas que tocan ese día.
  const freeByDay = useMemo(() => {
    const used = new Map<string, number>();
    for (const slot of availability.data?.busySlots ?? []) {
      const start = new Date(slot.startTime);
      const lastIncl = new Date(new Date(slot.endTime).getTime() - 1);
      const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const last = new Date(lastIncl.getFullYear(), lastIncl.getMonth(), lastIncl.getDate());
     
      while (cursor.getTime() <= last.getTime()) {
        const iso = dateToStr(cursor);
        used.set(iso, (used.get(iso) ?? 0) + (slot.quantity ?? 1));
        cursor.setDate(cursor.getDate() + 1);
      }
    }
    const free = new Map<string, number>();
    for (const d of dates) free.set(d.iso, totalUnits - (used.get(d.iso) ?? 0));
    return free;
  }, [availability.data, totalUnits, dates]);

  // Stock suficiente ese día (sin importar si es hábil). Vale para días intermedios
  // del rango, ya que un recurso prestado por varios días se ocupa también el finde.
  const dayHasStock = (iso: string) =>
    iso >= todayDateStr() && (freeByDay.get(iso) ?? totalUnits) >= qty;

  // Día elegible como extremo (inicio/fin): además de stock, debe ser hábil.
  const dayDisabled = (iso: string, weekend: boolean) =>
    weekend || !dayHasStock(iso);

  const handleDayPress = (iso: string, weekend: boolean) => {
    if (dayDisabled(iso, weekend)) return;
    if (startD === null || endD !== null) {
      setStartD(iso);
      setEndD(null);
    } else if (iso > startD) {
      // Los días intermedios solo necesitan stock; los fines de semana en el medio
      // son válidos porque el recurso queda reservado durante todo el rango.
      for (const d of dates) {
        if (d.iso > startD && d.iso <= iso && !dayHasStock(d.iso)) {
          Alert.alert('Rango no disponible', 'Algún día del rango no tiene unidades suficientes.');
          return;
        }
      }
      setEndD(iso);
    } else {
      setStartD(iso);
    }
  };

  const isInRange = (iso: string) =>
    iso === startD || iso === endD ||
    (startD !== null && endD !== null && iso > startD && iso < endD);

  const changeQty = (delta: number) => {
    setQty((q) => Math.max(1, Math.min(totalUnits, q + delta)));
    setStartD(null);
    setEndD(null);
  };

  const handleReserve = async () => {
    if (startD === null) {
      Alert.alert('Seleccioná los días', 'Elegí el día de inicio (y el de fin si es por varios días).');
      return;
    }
    const lastDay = endD ?? startD;
    setSubmitting(true);
    try {
      const { data } = await reservationsApi.create({
        type: 2,
        targetId: resourceId,
        startTime: toServerTime(startD, START_HOUR),
        endTime: toServerTime(lastDay, END_HOUR),
        purpose: purpose.trim(),
        quantity: qty,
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

  if (resource.loading && !resource.data) {
    return (
      <SafeAreaView style={[s.safe, s.centerAll, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={theme.accent} />
      </SafeAreaView>
    );
  }

  if (resource.error || !resource.data) {
    return (
      <SafeAreaView style={[s.safe, s.centerAll, { backgroundColor: theme.background }]}>
        <Text style={[s.errorText, { color: theme.statusRejected }]}>
          {resource.error ?? 'No se encontró el recurso.'}
        </Text>
        <TouchableOpacity onPress={resource.refetch}>
          <Text style={[s.retry, { color: theme.accent }]}>Reintentar</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const r = resource.data;
  const rangeLabel = startD
    ? endD
      ? `Del ${ddmm(startD)} al ${ddmm(endD)} · ${daysBetween(startD, endD)} días`
      : `${ddmm(startD)} · 1 día (tocá otro día para extender)`
    : 'Tocá un día de inicio';

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Imagen placeholder */}
        <View style={[s.imagePlaceholder, { backgroundColor: theme.accent + '20' }]}>
          <Text style={[s.imagePlaceholderText, { color: theme.accent }]}>Vista previa del recurso</Text>
        </View>

        <View style={s.content}>
          {/* Info del recurso */}
          <Text style={s.resourceName}>{r.name}</Text>
          <Text style={[s.location, { color: theme.textSecondary }]}>
            {r.category}{r.description ? ` · ${r.description}` : ''}
          </Text>

          {/* Tags */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tagsScroll}>
            {[`Cantidad total: ${totalUnits}`, r.category].map((f) => (
              <View key={f} style={[s.tag, { backgroundColor: theme.accent + '14', borderColor: theme.accent + '30' }]}>
                <Text style={[s.tagText, { color: theme.accent }]}>{f}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Selector de cantidad */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Cantidad</Text>
            <View style={s.qtyRow}>
              <TouchableOpacity
                style={[s.qtyBtn, { borderColor: theme.border, backgroundColor: theme.card }, qty <= 1 && s.qtyBtnDisabled]}
                onPress={() => changeQty(-1)}
                disabled={qty <= 1}
                activeOpacity={0.8}
              >
                <Text style={[s.qtyBtnText, { color: theme.text }]}>−</Text>
              </TouchableOpacity>
              <Text style={[s.qtyValue, { color: theme.text }]}>{qty}</Text>
              <TouchableOpacity
                style={[s.qtyBtn, { borderColor: theme.border, backgroundColor: theme.card }, qty >= totalUnits && s.qtyBtnDisabled]}
                onPress={() => changeQty(1)}
                disabled={qty >= totalUnits}
                activeOpacity={0.8}
              >
                <Text style={[s.qtyBtnText, { color: theme.text }]}>+</Text>
              </TouchableOpacity>
              <Text style={[s.qtyHint, { color: theme.textLight }]}>de {totalUnits} disponibles</Text>
            </View>
          </View>

          {/* Selector de días */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Seleccioná los días</Text>
            <Text style={[s.rangeLabel, { color: theme.textSecondary }]}>{rangeLabel}</Text>

            {availability.loading
              ? <ActivityIndicator color={theme.accent} style={{ alignSelf: 'flex-start' }} />
              : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={s.datesRow}>
                    {dates.map((d) => {
                      const disabled = dayDisabled(d.iso, d.weekend);
                      const inRange = isInRange(d.iso);
                      const free = freeByDay.get(d.iso) ?? totalUnits;
                      return (
                        <TouchableOpacity
                          key={d.iso}
                          style={[
                            s.dateChip,
                            { borderColor: theme.border, backgroundColor: theme.card },
                            inRange && { backgroundColor: theme.accent, borderColor: theme.accent },
                            disabled && s.dateChipDisabled,
                          ]}
                          onPress={() => handleDayPress(d.iso, d.weekend)}
                          disabled={disabled}
                          activeOpacity={0.8}
                        >
                          <Text style={[s.dateWeekday, { color: inRange ? '#fff' : theme.textSecondary }]}>
                            {d.weekday}
                          </Text>
                          <Text style={[s.dateDay, { color: inRange ? '#fff' : theme.text }]}>
                            {d.day}
                          </Text>
                          <Text style={[s.dateFree, { color: inRange ? '#fff' : theme.textLight }]}>
                            {d.weekend ? '—' : free > 0 ? `${free}u` : '0u'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              )
            }
          </View>

          {/* Motivo */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Motivo (opcional)</Text>
            <TextInput
              style={[s.textarea, { borderColor: theme.border, color: theme.text }]}
              placeholder="Ej: Presentación para clientes..."
              placeholderTextColor={theme.textLight}
              value={purpose}
              onChangeText={setPurpose}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {r.requiresApproval && (
            <Text style={[s.disclaimer, { color: theme.textLight }]}>
              Sujeto a aprobación del administrador
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Botón fijo en el fondo */}
      <View style={[s.footer, { backgroundColor: theme.background, borderTopColor: theme.border }]}>
        <TouchableOpacity
          style={[s.reserveBtn, { backgroundColor: theme.cta }, startD === null && { opacity: 0.5 }]}
          onPress={handleReserve}
          disabled={submitting || startD === null}
          activeOpacity={0.85}
        >
          {submitting
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.reserveBtnText}>
                {startD === null
                  ? 'Seleccioná los días'
                  : endD
                    ? `Reservar ${qty}u · ${ddmm(startD)} → ${ddmm(endD)}`
                    : `Reservar ${qty}u · ${ddmm(startD)}`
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
  resourceName: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 4 },
  location: { fontSize: 15, marginBottom: 12 },

  tagsScroll: { marginBottom: 24 },
  tag: {
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
    marginRight: 8,
  },
  tagText: { fontSize: 13, fontWeight: '500' },

  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111827', marginBottom: 12 },

  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  qtyBtn: {
    width: 44, height: 44, borderRadius: 12, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  qtyBtnDisabled: { opacity: 0.4 },
  qtyBtnText: { fontSize: 22, fontWeight: '600' },
  qtyValue: { fontSize: 20, fontWeight: '700', minWidth: 24, textAlign: 'center' },
  qtyHint: { fontSize: 13 },

  rangeLabel: { fontSize: 14, marginBottom: 12, marginTop: -4 },
  datesRow: { flexDirection: 'row', gap: 10 },
  dateChip: {
    width: 56, height: 74, borderRadius: 12, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', gap: 3,
  },
  dateChipDisabled: { opacity: 0.35 },
  dateWeekday: { fontSize: 12, textTransform: 'capitalize' },
  dateDay: { fontSize: 18, fontWeight: '700' },
  dateFree: { fontSize: 10 },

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
