import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../hooks/useTheme';
import { navigationTheme } from '../theme/navigation';
import { common } from '../theme/commonStyles';
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';
import ForceChangePasswordScreen from '../screens/auth/ForceChangePasswordScreen';

export default function RootNavigator() {
  const theme = useTheme();
  const { isAuthenticated, isLoading, mustChangePassword, hydrate } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, []);

  if (isLoading) {
    return (
      <View style={[common.centerAll, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  // Tiene tokens válidos pero debe cambiar la contraseña antes de entrar
  if (mustChangePassword) {
    return <ForceChangePasswordScreen />;
  }

  return (
    <NavigationContainer theme={navigationTheme(theme)}>
      {isAuthenticated ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}
