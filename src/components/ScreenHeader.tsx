import { View, Text, StyleProp, ViewStyle } from 'react-native';
import { common } from '../theme/commonStyles';

export default function ScreenHeader({
  title, children, style,
}: {
  title: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[common.headerRow, style]}>
      <Text style={common.screenTitle}>{title}</Text>
      {children}
    </View>
  );
}
