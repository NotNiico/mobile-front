import { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SpacesStackParamList } from '../../navigation/MainTabs';
import { useTheme } from '../../hooks/useTheme';

type Nav = NativeStackNavigationProp<SpacesStackParamList>;

// TODO: Mock data - se reemplazará con API
const MOCK_SPACES = [
  { id: 1, name: 'Sala de Reuniones A', capacity: 8, features: ['Proyector', 'Sonido'], available: true },
  { id: 2, name: 'Oficina Privada B', capacity: 4, features: ['Proyector'], available: true },
  { id: 3, name: 'Auditorio Principal', capacity: 50, features: ['Proyector', 'Sonido'], available: false },
  { id: 4, name: 'Escritorio Coworking 3', capacity: 1, features: ['Zona común'], available: true },
];

const MOCK_RESOURCES = [
  { id: 1, name: 'Proyector HP Elite', category: 'Equipamiento', quantity: 2, available: true },
  { id: 2, name: 'Pizarrón portátil', category: 'Mobiliario', quantity: 3, available: true },
  { id: 3, name: 'Micrófono inalámbrico', category: 'Audio', quantity: 1, available: false },
];

const FILTERS = ['Hoy', 'Capacidad +4', 'Proyector', 'Disponible'];

export default function SpacesListScreen() {
  const theme = useTheme();
  const navigation = useNavigation<Nav>();
  const [activeTab, setActiveTab] = useState<'spaces' | 'resources'>('spaces');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const filteredSpaces = MOCK_SPACES.filter((sp) =>
    sp.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <Text style={s.title}>Explorar</Text>
        </View>

        {/* Toggle Espacios / Recursos */}
        <View style={s.ph}>
          <View style={[s.toggle, { backgroundColor: theme.border }]}>
            {(['spaces', 'resources'] as const).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[s.toggleTab, activeTab === tab && { backgroundColor: theme.card }]}
                onPress={() => setActiveTab(tab)}
                activeOpacity={0.8}
              >
                <Text style={[
                  s.toggleText,
                  activeTab === tab ? { color: theme.primary, fontWeight: '600' } : { color: theme.textSecondary },
                ]}>
                  {tab === 'spaces' ? 'Espacios' : 'Recursos'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Buscador */}
          <View style={[s.searchBar, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ fontSize: 16, color: theme.textLight }}>🔍</Text>
            <TextInput
              style={[s.searchInput, { color: theme.text }]}
              placeholder={activeTab === 'spaces' ? 'Buscar espacios...' : 'Buscar recursos...'}
              placeholderTextColor={theme.textLight}
              value={search}
              onChangeText={setSearch}
            />
          </View>

          {/* Filtros */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filtersScroll}>
            {FILTERS.map((f) => (
              <TouchableOpacity
                key={f}
                style={[
                  s.chip,
                  activeFilter === f
                    ? { backgroundColor: theme.primary, borderColor: theme.primary }
                    : { backgroundColor: theme.card, borderColor: theme.border },
                ]}
                onPress={() => setActiveFilter(activeFilter === f ? null : f)}
                activeOpacity={0.8}
              >
                <Text style={[s.chipText, { color: activeFilter === f ? '#fff' : theme.textSecondary }]}>
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Lista */}
        <View style={[s.ph, { gap: 12 }]}>
          {activeTab === 'spaces'
            ? filteredSpaces.map((sp) => (
              <TouchableOpacity
                key={sp.id}
                style={[s.card, { backgroundColor: theme.card, borderLeftColor: sp.available ? theme.primary : theme.statusRejected }]}
                onPress={() => navigation.navigate('SpaceDetail', { spaceId: sp.id })}
                activeOpacity={0.8}
              >
                <View style={s.cardRow}>
                  <Text style={s.cardName}>{sp.name}</Text>
                  <View style={[s.avBadge, { backgroundColor: sp.available ? theme.primary + '18' : '#FEF2F2' }]}>
                    <Text style={[s.avText, { color: sp.available ? theme.primary : theme.statusRejected }]}>
                      {sp.available ? 'Disponible' : 'Ocupado'}
                    </Text>
                  </View>
                </View>
                <Text style={[s.cardSub, { color: theme.textSecondary }]}>
                  Capacidad: {sp.capacity} persona{sp.capacity !== 1 ? 's' : ''}
                </Text>
                <Text style={[s.cardFeatures, { color: theme.textLight }]}>
                  {sp.features.join(' · ')}
                </Text>
              </TouchableOpacity>
            ))
            : MOCK_RESOURCES.map((r) => (
              <View
                key={r.id}
                style={[s.card, { backgroundColor: theme.card, borderLeftColor: r.available ? theme.accent : theme.statusRejected }]}
              >
                <View style={s.cardRow}>
                  <Text style={s.cardName}>{r.name}</Text>
                  <View style={[s.avBadge, { backgroundColor: r.available ? theme.accent + '18' : '#FEF2F2' }]}>
                    <Text style={[s.avText, { color: r.available ? theme.accent : theme.statusRejected }]}>
                      {r.available ? 'Disponible' : 'Ocupado'}
                    </Text>
                  </View>
                </View>
                <Text style={[s.cardSub, { color: theme.textSecondary }]}>{r.category}</Text>
                <Text style={[s.cardFeatures, { color: theme.textLight }]}>Cantidad total: {r.quantity}</Text>
              </View>
            ))
          }
        </View>

        <View style={{ height: 16 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 12 },
  title: { fontSize: 28, fontWeight: '700', color: '#111827' },
  ph: { paddingHorizontal: 24, marginBottom: 16 },

  toggle: {
    flexDirection: 'row', borderRadius: 10, padding: 3, marginBottom: 12,
  },
  toggleTab: {
    flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center',
  },
  toggleText: { fontSize: 15 },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    height: 40, borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 12, marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 15 },

  filtersScroll: { marginBottom: 4 },
  chip: {
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7,
    marginRight: 8,
  },
  chipText: { fontSize: 13, fontWeight: '500' },

  card: {
    borderRadius: 14, padding: 16, borderLeftWidth: 4, gap: 4,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardName: { fontSize: 16, fontWeight: '600', color: '#111827', flex: 1, marginRight: 8 },
  cardSub: { fontSize: 14 },
  cardFeatures: { fontSize: 13 },
  avBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  avText: { fontSize: 12, fontWeight: '600' },
});
