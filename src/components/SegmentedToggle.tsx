import { View, Text, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { common } from '../theme/commonStyles';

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
    <View style={[common.toggle, { backgroundColor: theme.border }, style]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <TouchableOpacity
            key={o.value}
            style={[common.toggleTab, active && { backgroundColor: theme.card }]}
            onPress={() => onChange(o.value)}
            activeOpacity={0.8}
          >
            <Text style={[
              common.toggleText,
              active ? { color: theme.primary, fontWeight: '600' } : { color: theme.textSecondary },
            ]}>
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
