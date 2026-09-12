import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';

export default function BrandLogo({ size = 72 }: { size?: number }) {
  const theme = useTheme();
  return (
    <LinearGradient
      colors={theme.gradients.logo}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[s.box, { width: size, height: size, borderRadius: size * 0.28 }, theme.shadows.logo]}
    >
      <AppText variant="h1" weight="bold" color="onGradient" style={{ fontSize: size / 2, lineHeight: size / 2 + 6 }}>
        O
      </AppText>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
