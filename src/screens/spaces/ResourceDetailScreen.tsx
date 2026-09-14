import { useMemo, useState } from 'react';
import {
  View, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../hooks/useTheme';
import { useFetch } from '../../hooks/useFetch';
import { resourcesApi } from '../../api/resources';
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
  const c = theme.colors;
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
  const tone = c.secondary;
  const rangeLabel = startD
    ? endD
      ? `Del ${ddmm(startD)} al ${ddmm(endD)} · ${daysBetween(startD, endD)} días`
      : `${ddmm(startD)} · 1 día (tocá otro día para extender)`
    : 'Tocá un día de inicio';

  const qtyButton = (label: string, delta: number, disabled: boolean) => (
    <TouchableOpacity
      style={[
        s.qtyBtn,
        { borderColor: c.border, backgroundColor: c.surface, borderRadius: theme.radii.md },
        disabled && s.qtyBtnDisabled,
      ]}
      onPress={() => changeQty(delta)}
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
          {/* Info del recurso */}
          <AppText variant="h2" style={{ marginBottom: 4 }}>{r.name}</AppText>
          <AppText color="textSecondary" style={{ marginBottom: 12 }}>
            {r.category}{r.description ? ` · ${r.description}` : ''}
          </AppText>

          {/* Tags */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tagsScroll}>
            <View style={s.tagsRow}>
              {[`Cantidad total: ${totalUnits}`, r.category].map((f) => (
                <Chip key={f} label={f} tone={tone} />
              ))}
            </View>
          </ScrollView>

          {/* Selector de cantidad */}
          <View style={s.section}>
            <SectionTitle>Cantidad</SectionTitle>
            <View style={s.qtyRow}>
              {qtyButton('−', -1, qty <= 1)}
              <AppText variant="h3" weight="bold" align="center" style={s.qtyValue}>{qty}</AppText>
              {qtyButton('+', 1, qty >= totalUnits)}
              <AppText variant="label" weight="regular" color="textMuted">de {totalUnits} disponibles</AppText>
            </View>
          </View>

          {/* Selector de días */}
          <View style={s.section}>
            <SectionTitle>Seleccioná los días</SectionTitle>
            <AppText variant="bodySm" color="textSecondary" style={s.rangeLabel}>{rangeLabel}</AppText>

            {availability.loading
              ? <ActivityIndicator color={tone} style={{ alignSelf: 'flex-start' }} />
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
                            { borderColor: c.border, backgroundColor: c.surface, borderRadius: theme.radii.md },
                            inRange && { backgroundColor: tone, borderColor: tone },
                            disabled && s.disabled,
                          ]}
                          onPress={() => handleDayPress(d.iso, d.weekend)}
                          disabled={disabled}
                          activeOpacity={0.8}
                        >
                          <AppText variant="caption" color={inRange ? 'onPrimary' : 'textSecondary'} style={s.weekday}>
                            {d.weekday}
                          </AppText>
                          <AppText variant="h3" weight="bold" color={inRange ? 'onPrimary' : 'text'}>
                            {d.day}
                          </AppText>
                          <AppText variant="caption" color={inRange ? 'onPrimary' : 'textMuted'} style={{ fontSize: 10 }}>
                            {d.weekend ? '—' : free > 0 ? `${free}u` : '0u'}
                          </AppText>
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

      {/* Botón fijo en el fondo */}
      <View style={[s.footer, { backgroundColor: c.background, borderTopColor: c.divider }]}>
        <Button
          title={startD === null
            ? 'Seleccioná los días'
            : endD
              ? `Reservar ${qty}u · ${ddmm(startD)} → ${ddmm(endD)}`
              : `Reservar ${qty}u · ${ddmm(startD)}`}
          onPress={handleReserve}
          loading={submitting}
          disabled={startD === null}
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

  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  qtyBtn: {
    width: 44, height: 44, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  qtyBtnDisabled: { opacity: 0.4 },
  qtyValue: { minWidth: 24 },

  rangeLabel: { marginBottom: 12, marginTop: -4 },
  datesRow: { flexDirection: 'row', gap: 10 },
  dateChip: {
    width: 56, height: 74, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', gap: 1,
  },
  weekday: { textTransform: 'capitalize' },
  disabled: { opacity: 0.35 },

  footer: { padding: 16, paddingBottom: 24, borderTopWidth: 1 },
});
