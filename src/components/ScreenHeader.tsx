import { View, StyleProp, ViewStyle } from 'react-native';
import { common } from '../theme/commonStyles';
import AppText from './AppText';

export default function ScreenHeader({
  title, children, style,
}: {
  title: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[common.headerRow, style]}>
      <AppText variant="h1">{title}</AppText>
      {children}
    </View>
  );
}
