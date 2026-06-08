import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { AuthStackParamList } from '../../navigation/AuthStack';
import { useAuthStore } from '../../store/authStore';
import { empleadoTheme as t } from '../../theme';

type Nav = NativeStackNavigationProp<AuthStackParamList>;

const schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Ingresá tu contraseña'),
});
type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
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
    <SafeAreaView style={s.safe}>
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
            <LinearGradient
              colors={[t.primary, t.cta]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.logoBox}
            >
              <Text style={s.logoLetter}>O</Text>
            </LinearGradient>
            <Text style={s.appName}>Optimeet</Text>
            <Text style={s.tagline}>Reservas en tiempo real</Text>
          </View>

          {/* Formulario */}
          <View style={s.form}>
            <View style={s.inputGroup}>
              <Text style={s.label}>Correo electrónico</Text>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[s.input, errors.email && s.inputError]}
                    placeholder="correo@empresa.com"
                    placeholderTextColor={t.textLight}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.email && <Text style={s.fieldError}>{errors.email.message}</Text>}
            </View>

            <View style={s.inputGroup}>
              <Text style={s.label}>Contraseña</Text>
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[s.input, errors.password && s.inputError]}
                    placeholder="••••••••"
                    placeholderTextColor={t.textLight}
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.password && <Text style={s.fieldError}>{errors.password.message}</Text>}
            </View>

            {apiError && <Text style={s.apiError}>{apiError}</Text>}

            <TouchableOpacity
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[t.accent, t.cta]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.button}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.buttonText}>Iniciar sesión</Text>
                }
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
              style={s.forgotBtn}
            >
              <Text style={[s.forgotText, { color: t.primary }]}>
                ¿Olvidaste tu contraseña?
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={s.footer}>
            El acceso es habilitado por el administrador
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 32 },

  logoArea: { alignItems: 'center', marginTop: 80, marginBottom: 48 },
  logoBox: {
    width: 72, height: 72, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
  },
  logoLetter: { fontSize: 36, fontWeight: '700', color: '#fff' },
  appName: { fontSize: 28, fontWeight: '700', color: '#111827', letterSpacing: -0.5 },
  tagline: { fontSize: 15, color: '#6B7280', marginTop: 6 },

  form: { gap: 16 },
  inputGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500', color: '#374151' },
  input: {
    height: 48, borderRadius: 12, borderWidth: 1,
    borderColor: '#E5E7EB', paddingHorizontal: 16,
    fontSize: 15, color: '#111827', backgroundColor: '#F9FAFB',
  },
  inputError: { borderColor: '#EF4444' },
  fieldError: { fontSize: 12, color: '#EF4444' },
  apiError: {
    fontSize: 13, color: '#EF4444', textAlign: 'center',
    backgroundColor: '#FEF2F2', padding: 12, borderRadius: 10,
  },

  button: {
    height: 50, borderRadius: 25,
    alignItems: 'center', justifyContent: 'center',
    marginTop: 8,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  forgotBtn: { alignItems: 'center', paddingVertical: 8 },
  forgotText: { fontSize: 14 },

  footer: {
    textAlign: 'center', fontSize: 13, color: '#9CA3AF',
    marginTop: 'auto', paddingTop: 32,
  },
});
