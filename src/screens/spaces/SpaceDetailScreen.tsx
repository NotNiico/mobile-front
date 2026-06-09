import { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../hooks/useTheme';

// TODO: Mock data del espacio - se reemplazará por API call con el spaceId del param
const MOCK_SPACE = {
  id: 1,
  name: 'Sala de Reuniones A',
  location: 'Empresa TechCorp · Piso 3',
  capacity: 8,
  features: ['8 personas', 'Proyector', 'Sonido'],
  requiresApproval: true,
};

const TIME_SLOTS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];

export default function SpaceDetailScreen() {
  const theme = useTheme();
  const navigation = useNavigation();

  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<string | null>(null);
  const [purpose, setPurpose] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSlotPress = (time: string) => {
    if (!selectedStart) {
      setSelectedStart(time);
    } else if (!selectedEnd && time > selectedStart) {
      setSelectedEnd(time);
    } else {
      setSelectedStart(time);
      setSelectedEnd(null);
    }
  };

  const isSlotSelected = (time: string) =>
    time === selectedStart || time === selectedEnd;

  const handleReserve = async () => {
    if (!selectedStart || !selectedEnd) {
      Alert.alert('Seleccioná un horario', 'Elegí un horario de inicio y uno de fin.');
      return;
    }
    setLoading(true);
    // TODO: llamar reservationsApi.create()
    await new Promise((r) => setTimeout(r, 800)); // simular llamada
    setLoading(false);
    Alert.alert(
      MOCK_SPACE.requiresApproval ? 'Reserva enviada' : 'Reserva confirmada',
      MOCK_SPACE.requiresApproval
        ? 'Tu reserva quedó pendiente de aprobación del administrador.'
        : 'Tu reserva fue confirmada.',
      [{ text: 'Ver mis reservas', onPress: () => navigation.goBack() }]
    );
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Imagen placeholder */}
        <View style={[s.imagePlaceholder, { backgroundColor: theme.primary + '20' }]}>
          <Text style={[s.imagePlaceholderText, { color: theme.primary }]}>Vista previa del espacio</Text>
        </View>

        <View style={s.content}>
          {/* Info del espacio */}
          <Text style={s.spaceName}>{MOCK_SPACE.name}</Text>
          <Text style={[s.location, { color: theme.textSecondary }]}>{MOCK_SPACE.location}</Text>

          {/* Tags de características */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tagsScroll}>
            {MOCK_SPACE.features.map((f) => (
              <View key={f} style={[s.tag, { backgroundColor: theme.primary + '14', borderColor: theme.primary + '30' }]}>
                <Text style={[s.tagText, { color: theme.primaryDark }]}>{f}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Selector de horario */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Seleccioná un horario</Text>
            <Text style={[s.dateLabel, { color: theme.textSecondary }]}>
              {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>

            <View style={s.slotsGrid}>
              {TIME_SLOTS.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    s.slot,
                    { borderColor: theme.border, backgroundColor: theme.card },
                    isSlotSelected(t) && { backgroundColor: theme.primary, borderColor: theme.primary },
                  ]}
                  onPress={() => handleSlotPress(t)}
                  activeOpacity={0.8}
                >
                  <Text style={[s.slotText, isSlotSelected(t) && { color: '#fff', fontWeight: '600' }]}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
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
          {MOCK_SPACE.requiresApproval && (
            <Text style={[s.disclaimer, { color: theme.textLight }]}>
              Sujeto a aprobación del administrador
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Botón fijo en el fondo */}
      <View style={[s.footer, { backgroundColor: theme.background, borderTopColor: theme.border }]}>
        <TouchableOpacity
          style={[s.reserveBtn, { backgroundColor: theme.cta }, (!selectedStart || !selectedEnd) && { opacity: 0.5 }]}
          onPress={handleReserve}
          disabled={loading || !selectedStart || !selectedEnd}
          activeOpacity={0.85}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.reserveBtnText}>
                {selectedStart && selectedEnd
                  ? `Reservar · ${selectedStart} - ${selectedEnd}`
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
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111827', marginBottom: 8 },
  dateLabel: { fontSize: 14, marginBottom: 12 },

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
