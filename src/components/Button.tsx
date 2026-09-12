import {
  ActivityIndicator, StyleSheet, TouchableOpacity, View,
  type StyleProp, type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../hooks/useTheme';
import { alpha, type ThemeColor } from '../theme';
import AppText from './AppText';

export type ButtonVariant = 'primary' | 'gradient' | 'outline' | 'soft' | 'danger' | 'ghost';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  color?: ThemeColor;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function Button({
  title, onPress, variant = 'primary', size = 'md', color = 'primary',
  loading = false, disabled = false, icon, style,
}: Props) {
  const theme = useTheme();
  const c = theme.colors;
  const tone = variant === 'danger' ? c.error : c[color];
  const inactive = disabled || loading;

  const textColor = variant === 'gradient' ? c.onGradient : variant === 'primary' ? c.onPrimary : tone;

  const box: ViewStyle[] = [size === 'md' ? s.md : s.sm];
  if (variant === 'primary') box.push({ backgroundColor: c.primary }, theme.shadows.button);
  if (variant === 'outline' || variant === 'danger') box.push({ borderWidth: 1, borderColor: alpha(tone, variant === 'danger' ? 0.45 : 1) });
  if (variant === 'soft') box.push({ backgroundColor: alpha(tone, 0.12), borderWidth: 1, borderColor: alpha(tone, 0.22) });

  const content = (
    <View style={s.content}>
      {loading
        ? <ActivityIndicator color={textColor} />
        : (
          <>
            {icon}
            <AppText variant={size === 'md' ? 'button' : 'buttonSm'} color={textColor}>{title}</AppText>
          </>
        )}
    </View>
  );

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={inactive}
      activeOpacity={0.85}
      style={[inactive && s.disabled, style]}
    >
      {variant === 'gradient'
        ? (
          <LinearGradient
            colors={theme.gradients.brand}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[box, theme.shadows.button]}
          >
            {content}
          </LinearGradient>
        )
        : <View style={box}>{content}</View>}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  md: { height: 50, borderRadius: 999, paddingHorizontal: 20, justifyContent: 'center' },
  sm: { height: 32, borderRadius: 999, paddingHorizontal: 14, justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  disabled: { opacity: 0.5 },
});
