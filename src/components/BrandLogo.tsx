import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';

const LOGO = require('../../assets/logo.png');
const RADIUS_RATIO = 0.2333;

export default function BrandLogo({ size = 72 }: { size?: number }) {
  const theme = useTheme();
  const shape = { width: size, height: size, borderRadius: size * RADIUS_RATIO };
  return (
    <View style={[shape, theme.shadows.logo]}>
      <Image source={LOGO} style={shape} accessibilityLabel="Optimeet" />
    </View>
  );
}
