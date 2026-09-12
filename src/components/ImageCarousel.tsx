import { useState } from 'react';
import {
  View, Image, ScrollView, StyleSheet,
  useWindowDimensions, type NativeSyntheticEvent, type NativeScrollEvent,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../theme';
import AppText from './AppText';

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
      <View style={[s.empty, { backgroundColor: alpha(theme.colors.primary, 0.08) }]}>
        <AppText weight="medium" color="textMuted">{emptyLabel}</AppText>
      </View>
    );
  }

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(next);
  };

  const dotOn = theme.colors.onGradient;
  const dotOff = alpha(theme.colors.onGradient, 0.5);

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
                { backgroundColor: i === index ? dotOn : dotOff, width: i === index ? 18 : 6 },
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

  dots: {
    position: 'absolute', bottom: 12, alignSelf: 'center',
    flexDirection: 'row', gap: 6,
  },
  dot: { height: 6, borderRadius: 3 },
});
