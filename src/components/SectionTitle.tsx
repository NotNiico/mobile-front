import type { StyleProp, TextStyle } from 'react-native';
import AppText from './AppText';

export default function SectionTitle({ children, style }: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <AppText variant="sectionTitle" style={[{ marginBottom: 12 }, style]}>
      {children}
    </AppText>
  );
}
