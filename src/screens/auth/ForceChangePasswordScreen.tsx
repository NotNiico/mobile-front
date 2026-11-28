import { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../../api/client';
import { usersApi } from '../../api/users';
import { MAX_PASSWORD, MIN_PASSWORD, PASSWORD_LENGTH_HINT } from '../../utils/password';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../hooks/useTheme';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import Button from '../../components/Button';
import { Field, Input } from '../../components/Input';

const schema = z.object({
  currentPassword: z.string().min(1, 'Ingresá tu contraseña temporal'),
  newPassword: z.string().min(MIN_PASSWORD, PASSWORD_LENGTH_HINT).max(MAX_PASSWORD, PASSWORD_LENGTH_HINT),
  confirm: z.string(),
}).refine((d) => d.newPassword === d.confirm, {
  message: 'Las contraseñas no coinciden',
  path: ['confirm'],
});
type FormData = z.infer<typeof schema>;

const FIELDS = [
  { name: 'currentPassword' as const, label: 'Contraseña temporal', placeholder: 'Tu contraseña del email' },
  { name: 'newPassword' as const, label: 'Nueva contraseña', placeholder: PASSWORD_LENGTH_HINT },
  { name: 'confirm' as const, label: 'Confirmar contraseña', placeholder: 'Repetí la nueva contraseña' },
];

export default function ForceChangePasswordScreen() {
  const theme = useTheme();
  const setAuthenticated = useAuthStore((s) => s.completePasswordChange);
  const logout = useAuthStore((s) => s.logout);
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async ({ currentPassword, newPassword }: FormData) => {
    setLoading(true);
    try {
      const { data } = await usersApi.changePassword({ currentPassword, newPassword });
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
          <Button title="Cerrar sesión" variant="outline" disabled={loading} onPress={logout} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingTop: 48, gap: 12 },
  form: { gap: 16, marginTop: 8 },
});
