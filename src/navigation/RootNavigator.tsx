import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { empleadoTheme } from '../theme';
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';
import ForceChangePasswordScreen from '../screens/auth/ForceChangePasswordScreen';

export default function RootNavigator() {
  const { isAuthenticated, isLoading, mustChangePassword, hydrate } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color={empleadoTheme.primary} />
      </View>
    );
  }

  // Tiene tokens válidos pero debe cambiar la contraseña antes de entrar
  if (mustChangePassword) {
    return <ForceChangePasswordScreen />;
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}
