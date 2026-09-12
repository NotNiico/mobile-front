import { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  TextInput, StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SpacesStackParamList } from '../../navigation/MainTabs';
import { useTheme } from '../../hooks/useTheme';
import { useFetchOnFocus } from '../../hooks/useFetch';
import { spacesApi } from '../../api/spaces';
import { resourcesApi } from '../../api/resources';
import { common } from '../../theme/commonStyles';
import ScreenHeader from '../../components/ScreenHeader';
import SegmentedToggle from '../../components/SegmentedToggle';
import type { Space, Resource } from '../../types/api';

type Nav = NativeStackNavigationProp<SpacesStackParamList>;

function CardThumb({ url, thumbnailUrl, icon, tint }: {
  url?: string | null;
  thumbnailUrl?: string | null;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const source = !thumbFailed && thumbnailUrl ? thumbnailUrl : url;

  if (source) {
    return (
      <Image
        source={{ uri: source }}
        style={s.thumb}
        resizeMode="cover"
        onError={() => setThumbFailed(true)}
      />
    );
  }
  return (
    <View style={[s.thumb, s.thumbEmpty, { backgroundColor: tint + '14' }]}>
      <Ionicons name={icon} size={22} color={tint} />
    </View>
  );
}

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
    <SafeAreaView style={[common.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={current.refetch} tintColor={theme.primary} />
        }
      >
        <ScreenHeader title="Explorar" />

        <View style={s.ph}>
          <SegmentedToggle
            options={[{ value: 'spaces', label: 'Espacios' }, { value: 'resources', label: 'Recursos' }]}
            value={activeTab}
            onChange={setActiveTab}
            style={s.toggleSpacing}
          />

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
          <View style={common.center}>
            <ActivityIndicator color={theme.primary} />
          </View>
        )}
        {current.error && !current.loading && (
          <View style={common.center}>
            <Text style={[common.stateText, { color: theme.statusRejected }]}>{current.error}</Text>
            <TouchableOpacity onPress={current.refetch}>
              <Text style={[common.retry, { color: theme.primary }]}>Reintentar</Text>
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
                <View style={s.cardBody}>
                  <CardThumb
                    url={sp.images?.[0]?.url}
                    thumbnailUrl={sp.images?.[0]?.thumbnailUrl}
                    icon="business-outline"
                    tint={theme.primary}
                  />
                  <View style={s.cardInfo}>
                    <View style={s.cardRow}>
                      <Text style={s.cardName} numberOfLines={1}>{sp.name}</Text>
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
                  </View>
                </View>
              </TouchableOpacity>
            ))
            : filteredResources.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[s.card, { backgroundColor: theme.card, borderLeftColor: r.isActive ? theme.accent : theme.statusRejected }]}
                onPress={() => navigation.navigate('ResourceDetail', { resourceId: r.id })}
                activeOpacity={0.8}
              >
                <View style={s.cardBody}>
                  <CardThumb
                    url={r.imageUrl}
                    thumbnailUrl={r.thumbnailUrl}
                    icon="cube-outline"
                    tint={theme.accent}
                  />
                  <View style={s.cardInfo}>
                    <View style={s.cardRow}>
                      <Text style={s.cardName} numberOfLines={1}>{r.name}</Text>
                      <View style={[s.avBadge, { backgroundColor: r.isActive ? theme.accent + '18' : '#FEF2F2' }]}>
                        <Text style={[s.avText, { color: r.isActive ? theme.accent : theme.statusRejected }]}>
                          {r.isActive ? 'Disponible' : 'Inactivo'}
                        </Text>
                      </View>
                    </View>
                    <Text style={[s.cardSub, { color: theme.textSecondary }]}>{r.category}</Text>
                    <Text style={[s.cardFeatures, { color: theme.textLight }]}>Cantidad total: {r.quantity}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          }

          {!current.loading && !current.error &&
            (activeTab === 'spaces' ? filteredSpaces : filteredResources).length === 0 && (
            <View style={common.center}>
              <Text style={[common.stateText, { color: theme.textSecondary }]}>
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
  ph: { paddingHorizontal: 24, marginBottom: 16 },
  toggleSpacing: { marginBottom: 12 },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    height: 40, borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 12, marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 15 },

  card: {
    borderRadius: 14, padding: 16, borderLeftWidth: 4, gap: 4,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  cardBody: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  cardInfo: { flex: 1, gap: 4 },
  thumb: { width: 56, height: 56, borderRadius: 10 },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardName: { fontSize: 16, fontWeight: '600', color: '#111827', flex: 1, marginRight: 8 },
  cardSub: { fontSize: 14 },
  cardFeatures: { fontSize: 13 },
  avBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  avText: { fontSize: 12, fontWeight: '600' },
});
