import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { authApi } from '../../api/auth';
import { useTheme } from '../../hooks/useTheme';
import { alpha } from '../../theme';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import Button from '../../components/Button';
import { Field, Input } from '../../components/Input';

const schema = z.object({ email: z.string().email('Email inválido') });
type FormData = z.infer<typeof schema>;

export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async ({ email }: FormData) => {
    setLoading(true);
    setApiError(null);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (e: any) {
      setApiError(e.response?.data?.message ?? 'No se pudo enviar la solicitud. Revisá tu conexión e intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: theme.colors.background }]}>
      <View style={s.back}>
        <Button
          title="Volver"
          variant="ghost"
          size="sm"
          icon={<Ionicons name="chevron-back" size={16} color={theme.colors.primary} />}
          onPress={() => navigation.goBack()}
          style={{ alignSelf: 'flex-start' }}
        />
      </View>

      <View style={s.content}>
        <AppText variant="h2">Recuperar contraseña</AppText>
        <AppText color="textSecondary">
          Ingresá tu correo y te enviaremos un link para restablecer tu contraseña.
        </AppText>

        {sent ? (
          <View style={s.sentBox}>
            <View style={[s.sentText, { backgroundColor: alpha(theme.colors.success, 0.1), borderRadius: theme.radii.md }]}>
              <AppText color="textSecondary">
                Si el email existe, recibirás un link para restablecer tu contraseña.
              </AppText>
            </View>
            <Button title="Volver al inicio de sesión" onPress={() => navigation.goBack()} />
          </View>
        ) : (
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
              title="Enviar link"
              variant="gradient"
              loading={loading}
              onPress={handleSubmit(onSubmit)}
              style={{ marginTop: 8 }}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  back: { paddingHorizontal: 16, paddingTop: 12 },
  content: { paddingHorizontal: 24, paddingTop: 24, gap: 12 },
  form: { gap: 16, marginTop: 8 },
  sentBox: { gap: 20, marginTop: 16 },
  sentText: { padding: 16 },
  apiError: { padding: 12 },
});
