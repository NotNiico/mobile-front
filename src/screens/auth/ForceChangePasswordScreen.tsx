import { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import * as SecureStore from 'expo-secure-store';
import { client, STORAGE_KEYS } from '../../api/client';
import { authApi } from '../../api/auth';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../hooks/useTheme';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import Button from '../../components/Button';
import { Field, Input } from '../../components/Input';

const schema = z.object({
  currentPassword: z.string().min(1, 'Ingresá tu contraseña temporal'),
  newPassword: z.string().min(8, 'Mínimo 8 caracteres'),
  confirm: z.string(),
}).refine((d) => d.newPassword === d.confirm, {
  message: 'Las contraseñas no coinciden',
  path: ['confirm'],
});
type FormData = z.infer<typeof schema>;

const FIELDS = [
  { name: 'currentPassword' as const, label: 'Contraseña temporal', placeholder: 'Tu contraseña del email' },
  { name: 'newPassword' as const, label: 'Nueva contraseña', placeholder: 'Mínimo 8 caracteres' },
  { name: 'confirm' as const, label: 'Confirmar contraseña', placeholder: 'Repetí la nueva contraseña' },
];

export default function ForceChangePasswordScreen() {
  const theme = useTheme();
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
    <SafeAreaView style={[common.safe, { backgroundColor: theme.colors.background }]}>
      <View style={s.content}>
        <AppText variant="h2">Cambiá tu contraseña temporal</AppText>
        <AppText color="textSecondary">
          Por seguridad, necesitás establecer una nueva contraseña antes de continuar.
        </AppText>

        <View style={s.form}>
          {FIELDS.map(({ name, label, placeholder }) => (
            <Field key={name} label={label} error={errors[name]?.message}>
              <Controller
                control={control}
                name={name}
                render={({ field: { onChange, value } }) => (
                  <Input
                    error={!!errors[name]}
                    placeholder={placeholder}
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
            </Field>
          ))}

          <Button
            title="Guardar contraseña"
            variant="gradient"
            loading={loading}
            onPress={handleSubmit(onSubmit)}
            style={{ marginTop: 8 }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingTop: 48, gap: 12 },
  form: { gap: 16, marginTop: 8 },
});
