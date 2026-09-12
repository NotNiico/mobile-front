import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { common } from '../theme/commonStyles';
import AppText from './AppText';
import Button from './Button';

interface Props {
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  empty?: string | null;
  fill?: boolean;
}

export default function QueryState({ loading, error, onRetry, empty, fill }: Props) {
  const theme = useTheme();
  const box = fill ? common.centerAll : common.center;

  if (loading) {
    return (
      <View style={box}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }
  if (error) {
    return (
      <View style={box}>
        <AppText color="error" align="center" style={common.screenPad}>{error}</AppText>
        {onRetry && <Button title="Reintentar" variant="ghost" size="sm" onPress={onRetry} />}
      </View>
    );
  }
  if (empty) {
    return (
      <View style={box}>
        <AppText color="textSecondary" align="center" style={common.screenPad}>{empty}</AppText>
      </View>
    );
  }
  return null;
}
