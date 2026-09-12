import { useState } from 'react';
import {
  View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../hooks/useTheme';
import { alpha } from '../../theme';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import BrandLogo from '../../components/BrandLogo';
import Button from '../../components/Button';
import { Field, Input } from '../../components/Input';

type Nav = NativeStackNavigationProp<AuthStackParamList>;

const schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Ingresá tu contraseña'),
});
type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
  const theme = useTheme();
  const navigation = useNavigation<Nav>();
  const login = useAuthStore((s) => s.login);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async ({ email, password }: FormData) => {
    setLoading(true);
    setApiError(null);
    try {
      await login(email, password);
      // Si mustChangePassword=true, el store lo maneja y RootNavigator muestra ForceChangePassword
    } catch (e: any) {
      setApiError(e.response?.data?.message ?? 'Credenciales inválidas.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={s.logoArea}>
            <BrandLogo />
            <AppText variant="h1" style={s.appName}>Optimeet</AppText>
            <AppText color="textSecondary">Reservas en tiempo real</AppText>
          </View>

          {/* Formulario */}
          <View style={s.form}>
            <Field label="Correo electrónico" error={errors.email?.message}>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <Input
                    error={!!errors.email}
                    placeholder="correo@empresa.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
            </Field>

            <Field label="Contraseña" error={errors.password?.message}>
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <Input
                    error={!!errors.password}
                    placeholder="••••••••"
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
            </Field>

            {apiError && (
              <View style={[s.apiError, { backgroundColor: alpha(theme.colors.error, 0.1), borderRadius: theme.radii.md }]}>
                <AppText variant="label" color="error" align="center">{apiError}</AppText>
              </View>
            )}

            <Button
              title="Iniciar sesión"
              variant="gradient"
              loading={loading}
              onPress={handleSubmit(onSubmit)}
              style={{ marginTop: 8 }}
            />

            <Button
              title="¿Olvidaste tu contraseña?"
              variant="ghost"
              size="sm"
              onPress={() => navigation.navigate('ForgotPassword')}
            />
          </View>

          <AppText variant="label" weight="regular" color="textMuted" align="center" style={s.footer}>
            El acceso es habilitado por el administrador
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 32 },

  logoArea: { alignItems: 'center', marginTop: 80, marginBottom: 48, gap: 6 },
  appName: { marginTop: 10 },

  form: { gap: 16 },
  apiError: { padding: 12 },

  footer: { marginTop: 'auto', paddingTop: 32 },
});
