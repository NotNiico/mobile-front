import { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SpacesStackParamList } from '../../navigation/MainTabs';
import { useTheme } from '../../hooks/useTheme';
import { useFetchOnFocus } from '../../hooks/useFetch';
import { spacesApi } from '../../api/spaces';
import { resourcesApi } from '../../api/resources';
import type { Space, Resource } from '../../types/api';

type Nav = NativeStackNavigationProp<SpacesStackParamList>;

function spaceFeatures(sp: Space): string {
  const f: string[] = [];
  if (sp.hasProjector) f.push('Proyector');
  if (sp.hasSound) f.push('Sonido');
  if (sp.isCoworking) f.push('Coworking');
  return f.join(' · ') || sp.type;
}

export default function ExploreListScreen() {
  const theme = useTheme();
  const navigation = useNavigation<Nav>();
  const [activeTab, setActiveTab] = useState<'spaces' | 'resources'>('spaces');
  const [search, setSearch] = useState('');

  const spaces = useFetchOnFocus<Space[]>(() => spacesApi.list(), []);
  const resources = useFetchOnFocus<Resource[]>(() => resourcesApi.list(), []);

  const filteredSpaces = (spaces.data ?? []).filter((sp) =>
    sp.name.toLowerCase().includes(search.toLowerCase())
  );
  const filteredResources = (resources.data ?? []).filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
  );

  const current = activeTab === 'spaces' ? spaces : resources;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={current.refetch} tintColor={theme.primary} />
        }
      >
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
        </View>

        {/* Estados de carga / error */}
        {current.loading && !current.data && (
          <View style={s.center}>
            <ActivityIndicator color={theme.primary} />
          </View>
        )}
        {current.error && !current.loading && (
          <View style={s.center}>
            <Text style={[s.stateText, { color: theme.statusRejected }]}>{current.error}</Text>
            <TouchableOpacity onPress={current.refetch}>
              <Text style={[s.retry, { color: theme.primary }]}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Lista */}
        <View style={[s.ph, { gap: 12 }]}>
          {activeTab === 'spaces'
            ? filteredSpaces.map((sp) => (
              <TouchableOpacity
                key={sp.id}
                style={[s.card, { backgroundColor: theme.card, borderLeftColor: sp.isActive ? theme.primary : theme.statusRejected }]}
                onPress={() => navigation.navigate('SpaceDetail', { spaceId: sp.id })}
                activeOpacity={0.8}
              >
                <View style={s.cardRow}>
                  <Text style={s.cardName}>{sp.name}</Text>
                  <View style={[s.avBadge, { backgroundColor: sp.isActive ? theme.primary + '18' : '#FEF2F2' }]}>
                    <Text style={[s.avText, { color: sp.isActive ? theme.primary : theme.statusRejected }]}>
                      {sp.isActive ? 'Disponible' : 'Inactivo'}
                    </Text>
                  </View>
                </View>
                <Text style={[s.cardSub, { color: theme.textSecondary }]}>
                  Capacidad: {sp.capacity} persona{sp.capacity !== 1 ? 's' : ''}
                </Text>
                <Text style={[s.cardFeatures, { color: theme.textLight }]}>
                  {spaceFeatures(sp)}
                </Text>
              </TouchableOpacity>
            ))
            : filteredResources.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[s.card, { backgroundColor: theme.card, borderLeftColor: r.isActive ? theme.accent : theme.statusRejected }]}
                onPress={() => navigation.navigate('ResourceDetail', { resourceId: r.id })}
                activeOpacity={0.8}
              >
                <View style={s.cardRow}>
                  <Text style={s.cardName}>{r.name}</Text>
                  <View style={[s.avBadge, { backgroundColor: r.isActive ? theme.accent + '18' : '#FEF2F2' }]}>
                    <Text style={[s.avText, { color: r.isActive ? theme.accent : theme.statusRejected }]}>
                      {r.isActive ? 'Disponible' : 'Inactivo'}
                    </Text>
                  </View>
                </View>
                <Text style={[s.cardSub, { color: theme.textSecondary }]}>{r.category}</Text>
                <Text style={[s.cardFeatures, { color: theme.textLight }]}>Cantidad total: {r.quantity}</Text>
              </TouchableOpacity>
            ))
          }

          {!current.loading && !current.error &&
            (activeTab === 'spaces' ? filteredSpaces : filteredResources).length === 0 && (
            <View style={s.center}>
              <Text style={[s.stateText, { color: theme.textSecondary }]}>
                {search ? 'No hay resultados para tu búsqueda.' : 'No hay nada para mostrar.'}
              </Text>
            </View>
          )}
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

  center: { paddingVertical: 40, alignItems: 'center', gap: 8 },
  stateText: { fontSize: 15, textAlign: 'center', paddingHorizontal: 24 },
  retry: { fontSize: 15, fontWeight: '600' },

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
