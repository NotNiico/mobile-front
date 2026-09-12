import { StyleSheet, TouchableOpacity, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface Props {
  children: React.ReactNode;
  accent?: string;
  padded?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export default function Card({ children, accent, padded = true, onPress, style }: Props) {
  const theme = useTheme();
  const base: StyleProp<ViewStyle> = [
    s.card,
    { backgroundColor: theme.colors.surface, borderColor: theme.colors.divider, borderRadius: theme.radii.lg },
    theme.shadows.card,
    padded && s.padded,
    accent !== undefined && { borderLeftWidth: 4, borderLeftColor: accent },
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity style={base} onPress={onPress} activeOpacity={0.85}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={base}>{children}</View>;
}

const s = StyleSheet.create({
  card: { borderWidth: 1 },
  padded: { padding: 16 },
});
