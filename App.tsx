import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import {
  useFonts,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from '@expo-google-fonts/manrope';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import RootNavigator from './src/navigation/RootNavigator';

function AppShell({ fontsReady }: { fontsReady: boolean }) {
  const theme = useTheme();
  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      {fontsReady
        ? <RootNavigator />
        : <View style={{ flex: 1, backgroundColor: theme.colors.background }} />}
    </>
  );
}

export default function App() {
  const [fontsReady] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  return (
    <ThemeProvider>
      <AppShell fontsReady={fontsReady} />
    </ThemeProvider>
  );
}
