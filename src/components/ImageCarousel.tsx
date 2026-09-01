import { useState } from 'react';
import {
  View, Text, Image, ScrollView, StyleSheet,
  useWindowDimensions, type NativeSyntheticEvent, type NativeScrollEvent,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';

const HEIGHT = 200;

interface Props {
  urls: string[];
  name: string;
  emptyLabel?: string;
}

export default function ImageCarousel({ urls, name, emptyLabel = 'Sin imágenes' }: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);

  if (urls.length === 0) {
    return (
      <View style={[s.empty, { backgroundColor: theme.primary + '14' }]}>
        <Text style={[s.emptyText, { color: theme.textLight }]}>{emptyLabel}</Text>
      </View>
    );
  }

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(next);
  };

  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        scrollEnabled={urls.length > 1}
      >
        {urls.map((url, i) => (
          <Image
            key={url}
            source={{ uri: url }}
            style={{ width, height: HEIGHT }}
            resizeMode="cover"
            accessible
            accessibilityLabel={`Imagen ${i + 1} de ${name}`}
          />
        ))}
      </ScrollView>

      {urls.length > 1 && (
        <View style={s.dots}>
          {urls.map((url, i) => (
            <View
              key={url}
              style={[
                s.dot,
                {
                  backgroundColor: i === index ? '#fff' : 'rgba(255,255,255,0.5)',
                  width: i === index ? 18 : 6,
                },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  empty: { height: HEIGHT, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 15, fontWeight: '500' },

  dots: {
    position: 'absolute', bottom: 12, alignSelf: 'center',
    flexDirection: 'row', gap: 6,
  },
  dot: { height: 6, borderRadius: 3 },
});
