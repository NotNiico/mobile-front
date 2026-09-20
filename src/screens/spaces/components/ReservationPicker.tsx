import { useEffect, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import AppText from '../../../components/AppText';
import Button from '../../../components/Button';

export interface SlotOption {
  start: number;
  end: number;
  label: string;
}

interface Props {
  visible: boolean;
  dateLabel: string;
  durationOptions: number[];
  formatDuration: (minutes: number) => string;
  slotsFor: (duration: number) => SlotOption[];
  submitting: boolean;
  onCancel: () => void;
  onConfirm: (start: number, duration: number) => void;
}

type Step = 'duration' | 'slot';

function OptionRow({
  label, selected, onPress, last,
}: {
  label: string; selected: boolean; onPress: () => void; last: boolean;
}) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <TouchableOpacity
      style={[s.row, !last && { borderBottomWidth: 1, borderBottomColor: c.divider }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <AppText weight={selected ? 'semibold' : 'regular'} color={selected ? 'primary' : 'text'}>
        {label}
      </AppText>
      <Ionicons
        name={selected ? 'radio-button-on' : 'radio-button-off'}
        size={22}
        color={selected ? c.primary : c.textMuted}
      />
    </TouchableOpacity>
  );
}

export default function ReservationPicker({
  visible, dateLabel, durationOptions, formatDuration, slotsFor, submitting, onCancel, onConfirm,
}: Props) {
  const theme = useTheme();
  const c = theme.colors;

  const [step, setStep] = useState<Step>('duration');
  const [duration, setDuration] = useState<number | null>(null);
  const [slotStart, setSlotStart] = useState<number | null>(null);

  useEffect(() => {
    if (visible) {
      setStep('duration');
      setDuration(null);
      setSlotStart(null);
    }
  }, [visible]);

  const slots = duration !== null ? slotsFor(duration) : [];

  const handleContinue = () => {
    if (step === 'duration') {
      if (duration === null) return;
      setSlotStart(null);
      setStep('slot');
      return;
    }
    if (slotStart !== null && duration !== null) onConfirm(slotStart, duration);
  };

  const canContinue = step === 'duration' ? duration !== null : slotStart !== null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onCancel}>
      <View style={[s.overlay, { backgroundColor: c.overlay }]}>
        <View style={[s.sheet, {
          backgroundColor: c.surface,
          borderTopLeftRadius: theme.radii.xl,
          borderTopRightRadius: theme.radii.xl,
        }]}>
          <View style={s.header}>
            <AppText variant="h3" weight="bold" style={{ flex: 1 }}>
              {step === 'duration' ? 'Seleccioná la duración de la reserva' : `Reservar para el ${dateLabel}`}
            </AppText>
            <TouchableOpacity onPress={onCancel} hitSlop={12}>
              <Ionicons name="close" size={22} color={c.textMuted} />
            </TouchableOpacity>
          </View>

          {step === 'slot' && duration !== null && (
            <AppText variant="bodySm" color="textSecondary">
              Duración: {formatDuration(duration)}
            </AppText>
          )}

          {step === 'duration' ? (
            <FlatList
              data={durationOptions}
              keyExtractor={(d) => String(d)}
              style={s.list}
              renderItem={({ item, index }) => (
                <OptionRow
                  label={formatDuration(item)}
                  selected={item === duration}
                  onPress={() => setDuration(item)}
                  last={index === durationOptions.length - 1}
                />
              )}
            />
          ) : slots.length === 0 ? (
            <AppText variant="bodySm" color="textSecondary" style={s.empty}>
              No hay horarios disponibles para esa duración este día.
            </AppText>
          ) : (
            <FlatList
              data={slots}
              keyExtractor={(sl) => String(sl.start)}
              style={s.list}
              renderItem={({ item, index }) => (
                <OptionRow
                  label={item.label}
                  selected={item.start === slotStart}
                  onPress={() => setSlotStart(item.start)}
                  last={index === slots.length - 1}
                />
              )}
            />
          )}

          <View style={s.actions}>
            <Button title="Cancelar" variant="ghost" onPress={onCancel} disabled={submitting} style={{ flex: 1 }} />
            <Button
              title={step === 'duration' ? 'Continuar' : 'Reservar'}
              onPress={handleContinue}
              disabled={!canContinue}
              loading={submitting}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { padding: 24, paddingBottom: 32, gap: 16, maxHeight: '80%' },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  list: { flexGrow: 0 },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14,
  },
  empty: { paddingVertical: 24, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12 },
});
