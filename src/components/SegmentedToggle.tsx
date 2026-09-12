import { View, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';

export interface ToggleOption<T extends string> {
  value: T;
  label: string;
}

export default function SegmentedToggle<T extends string>({
  options, value, onChange, style,
}: {
  options: ToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View style={[s.toggle, { backgroundColor: theme.colors.surfaceAlt, borderRadius: theme.radii.md }, style]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <TouchableOpacity
            key={o.value}
            style={[
              s.tab,
              { borderRadius: theme.radii.sm },
              active && { backgroundColor: theme.colors.surface },
              active && theme.shadows.card,
            ]}
            onPress={() => onChange(o.value)}
            activeOpacity={0.8}
          >
            <AppText
              variant="body"
              weight={active ? 'semibold' : 'regular'}
              color={active ? 'primary' : 'textSecondary'}
            >
              {o.label}
            </AppText>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  toggle: { flexDirection: 'row', padding: 3 },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center' },
});
