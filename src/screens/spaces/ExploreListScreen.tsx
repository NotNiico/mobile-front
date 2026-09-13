import { useEffect, useState } from 'react';
import {
  View, ScrollView, Image, TextInput, StyleSheet, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExploreTab, SpacesStackParamList } from '../../navigation/MainTabs';
import { useTheme } from '../../hooks/useTheme';
import { useFetchOnFocus } from '../../hooks/useFetch';
import { spacesApi } from '../../api/spaces';
import { resourcesApi } from '../../api/resources';
import { alpha } from '../../theme';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import Card from '../../components/Card';
import Chip from '../../components/Chip';
import QueryState from '../../components/QueryState';
import ScreenHeader from '../../components/ScreenHeader';
import SegmentedToggle from '../../components/SegmentedToggle';
import type { Space, Resource } from '../../types/api';

type Nav = NativeStackNavigationProp<SpacesStackParamList>;
type ListRoute = RouteProp<SpacesStackParamList, 'SpacesList'>;

function CardThumb({ url, thumbnailUrl, icon, tint }: {
  url?: string | null;
  thumbnailUrl?: string | null;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
}) {
  const theme = useTheme();
  const [thumbFailed, setThumbFailed] = useState(false);
  const source = !thumbFailed && thumbnailUrl ? thumbnailUrl : url;

  if (source) {
    return (
      <Image
        source={{ uri: source }}
        style={[s.thumb, { borderRadius: theme.radii.sm }]}
        resizeMode="cover"
        onError={() => setThumbFailed(true)}
      />
    );
  }
  return (
    <View style={[s.thumb, s.thumbEmpty, { backgroundColor: alpha(tint, 0.08), borderRadius: theme.radii.sm }]}>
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
  const requestedTab = useRoute<ListRoute>().params?.tab;
  const [activeTab, setActiveTab] = useState<ExploreTab>('spaces');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!requestedTab) return;
    setActiveTab(requestedTab);
    navigation.setParams({ tab: undefined });
  }, [requestedTab, navigation]);

  const spaces = useFetchOnFocus<Space[]>(() => spacesApi.list(), []);
  const resources = useFetchOnFocus<Resource[]>(() => resourcesApi.list(), []);

  const filteredSpaces = (spaces.data ?? []).filter((sp) =>
    sp.name.toLowerCase().includes(search.toLowerCase())
  );
  const filteredResources = (resources.data ?? []).filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
  );

  const current = activeTab === 'spaces' ? spaces : resources;
  const visibleCount = activeTab === 'spaces' ? filteredSpaces.length : filteredResources.length;
  const refreshing = current.loading && !!current.data;

  const availability = (isActive: boolean) => ({
    tone: isActive ? theme.colors.success : theme.colors.error,
    label: isActive ? 'Disponible' : 'Inactivo',
  });

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={current.refetch} tintColor={theme.colors.primary} />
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
          <View style={[s.searchBar, {
            backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.md,
          }]}>
            <Ionicons name="search-outline" size={18} color={theme.colors.textMuted} />
            <TextInput
              style={[s.searchInput, theme.typography.body, { color: theme.colors.text }]}
              placeholder={activeTab === 'spaces' ? 'Buscar espacios...' : 'Buscar recursos...'}
              placeholderTextColor={theme.colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>

        <QueryState
          loading={current.loading && !current.data}
          error={!current.loading ? current.error : null}
          onRetry={current.refetch}
          empty={!current.loading && !current.error && visibleCount === 0
            ? (search ? 'No hay resultados para tu búsqueda.' : 'No hay nada para mostrar.')
            : null}
        />

        {/* Lista */}
        <View style={[s.ph, { gap: 12 }]}>
          {activeTab === 'spaces'
            ? filteredSpaces.map((sp) => {
              const av = availability(sp.isActive);
              return (
                <Card key={sp.id} accent={av.tone} onPress={() => navigation.navigate('SpaceDetail', { spaceId: sp.id })}>
                  <View style={s.cardBody}>
                    <CardThumb
                      url={sp.images?.[0]?.url}
                      thumbnailUrl={sp.images?.[0]?.thumbnailUrl}
                      icon="business-outline"
                      tint={theme.colors.primary}
                    />
                    <View style={s.cardInfo}>
                      <View style={s.cardRow}>
                        <AppText weight="semibold" numberOfLines={1} style={s.cardName}>{sp.name}</AppText>
                        <Chip label={av.label} tone={av.tone} />
                      </View>
                      <AppText variant="bodySm" color="textSecondary">
                        Capacidad: {sp.capacity} persona{sp.capacity !== 1 ? 's' : ''}
                      </AppText>
                      <AppText variant="label" weight="regular" color="textMuted">
                        {spaceFeatures(sp)}
                      </AppText>
                    </View>
                  </View>
                </Card>
              );
            })
            : filteredResources.map((r) => {
              const av = availability(r.isActive);
              return (
                <Card key={r.id} accent={av.tone} onPress={() => navigation.navigate('ResourceDetail', { resourceId: r.id })}>
                  <View style={s.cardBody}>
                    <CardThumb
                      url={r.imageUrl}
                      thumbnailUrl={r.thumbnailUrl}
                      icon="cube-outline"
                      tint={theme.colors.secondary}
                    />
                    <View style={s.cardInfo}>
                      <View style={s.cardRow}>
                        <AppText weight="semibold" numberOfLines={1} style={s.cardName}>{r.name}</AppText>
                        <Chip label={av.label} tone={av.tone} />
                      </View>
                      <AppText variant="bodySm" color="textSecondary">{r.category}</AppText>
                      <AppText variant="label" weight="regular" color="textMuted">Cantidad total: {r.quantity}</AppText>
                    </View>
                  </View>
                </Card>
              );
            })
          }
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
    height: 44, borderWidth: 1, paddingHorizontal: 12, marginBottom: 12,
  },
  searchInput: { flex: 1, paddingVertical: 0 },

  cardBody: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  cardInfo: { flex: 1, gap: 4 },
  thumb: { width: 56, height: 56 },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardName: { flex: 1 },
});
