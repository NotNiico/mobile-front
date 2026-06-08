import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { LinearGradient } from 'expo-linear-gradient';
import { client } from '../../api/client';
import { authApi } from '../../api/auth';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { empleadoTheme as t } from '../../theme';

const schema = z.object({
  currentPassword: z.string().min(1, 'Ingresá tu contraseña temporal'),
  newPassword: z.string().min(8, 'Mínimo 8 caracteres'),
  confirm: z.string(),
}).refine((d) => d.newPassword === d.confirm, {
  message: 'Las contraseñas no coinciden',
  path: ['confirm'],
});
type FormData = z.infer<typeof schema>;

export default function ForceChangePasswordScreen() {
  const setAuthenticated = useAuthStore((s) => s.completePasswordChange);
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async ({ currentPassword, newPassword }: FormData) => {
    setLoading(true);
    try {
      await client.put('/users/me/password', { currentPassword, newPassword });
      const refreshToken = await SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
      const { data } = await authApi.refresh(refreshToken!);
      await SecureStore.setItemAsync(STORAGE_KEYS.ACCESS_TOKEN, data.token);
      await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
      await setAuthenticated();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message ?? 'No se pudo cambiar la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.content}>
        <Text style={s.title}>Cambiá tu contraseña temporal</Text>
        <Text style={s.subtitle}>
          Por seguridad, necesitás establecer una nueva contraseña antes de continuar.
        </Text>

        <View style={s.form}>
          {[
            { name: 'currentPassword' as const, label: 'Contraseña temporal', placeholder: 'Tu contraseña del email' },
            { name: 'newPassword' as const, label: 'Nueva contraseña', placeholder: 'Mínimo 8 caracteres' },
            { name: 'confirm' as const, label: 'Confirmar contraseña', placeholder: 'Repetí la nueva contraseña' },
          ].map(({ name, label, placeholder }) => (
            <View key={name} style={s.inputGroup}>
              <Text style={s.label}>{label}</Text>
              <Controller
                control={control}
                name={name}
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[s.input, errors[name] && s.inputError]}
                    placeholder={placeholder}
                    placeholderTextColor={t.textLight}
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors[name] && <Text style={s.fieldError}>{errors[name]?.message}</Text>}
            </View>
          ))}

          <TouchableOpacity onPress={handleSubmit(onSubmit)} disabled={loading} activeOpacity={0.85}>
            <LinearGradient
              colors={[t.accent, t.cta]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.button}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={s.buttonText}>Guardar contraseña</Text>
              }
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  content: { paddingHorizontal: 24, paddingTop: 48, gap: 16 },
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
  button: { height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
