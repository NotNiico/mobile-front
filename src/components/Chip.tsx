import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../theme';
import AppText from './AppText';

interface Props {
  label: string;
  tone?: string;
  variant?: 'tag' | 'outline';
  style?: StyleProp<ViewStyle>;
}

export default function Chip({ label, tone, variant = 'tag', style }: Props) {
  const theme = useTheme();
  const color = tone ?? theme.colors.primary;
  return (
    <View
      style={[
        s.chip,
        variant === 'tag'
          ? { backgroundColor: alpha(color, 0.14) }
          : { borderWidth: 1, borderColor: color },
        style,
      ]}
    >
      <AppText variant="caption" weight="semibold" color={color}>{label}</AppText>
    </View>
  );
}

const s = StyleSheet.create({
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
});
