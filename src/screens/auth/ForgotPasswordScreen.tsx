import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { empleadoTheme as t } from '../../theme';
import { authApi } from '../../api/auth';
import { LinearGradient } from 'expo-linear-gradient';

const schema = z.object({ email: z.string().email('Email inválido') });
type FormData = z.infer<typeof schema>;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async ({ email }: FormData) => {
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={s.back}>
        <Text style={[s.backText, { color: t.cta }]}>{'< Volver'}</Text>
      </TouchableOpacity>

      <View style={s.content}>
        <Text style={s.title}>Recuperar contraseña</Text>
        <Text style={s.subtitle}>
          Ingresá tu correo y te enviaremos un link para restablecer tu contraseña.
        </Text>

        {sent ? (
          <View style={s.sentBox}>
            <Text style={s.sentText}>
              Si el email existe, recibirás un link para restablecer tu contraseña.
            </Text>
            <TouchableOpacity onPress={() => navigation.goBack()} style={[s.btn, { backgroundColor: t.cta }]}>
              <Text style={s.btnText}>Volver al inicio de sesión</Text>
            </TouchableOpacity>
          </View>
        ) : (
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
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.email && <Text style={s.fieldError}>{errors.email.message}</Text>}
            </View>

            <TouchableOpacity
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[t.accent, t.primary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.btn}
              >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={s.btnText}>Enviar link</Text>
              }
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  back: { paddingHorizontal: 24, paddingTop: 16 },
  backText: { fontSize: 15 },
  content: { paddingHorizontal: 24, paddingTop: 32, gap: 12 },
  title: { fontSize: 24, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 15, color: '#6B7280', lineHeight: 22 },
  form: { gap: 16, marginTop: 8 },
  inputGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500', color: '#374151' },
  input: {
    height: 48, borderRadius: 12, borderWidth: 1,
    borderColor: '#E5E7EB', paddingHorizontal: 16,
    fontSize: 15, color: '#111827', backgroundColor: '#F9FAFB',
  },
  inputError: { borderColor: '#EF4444' },
  fieldError: { fontSize: 12, color: '#EF4444' },
  btn: {
    height: 50, borderRadius: 25,
    alignItems: 'center', justifyContent: 'center', marginTop: 8,
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  sentBox: { gap: 20, marginTop: 16 },
  sentText: {
    fontSize: 15, color: '#374151', lineHeight: 22,
    backgroundColor: '#F0FDF4', padding: 16, borderRadius: 12,
  },
});
