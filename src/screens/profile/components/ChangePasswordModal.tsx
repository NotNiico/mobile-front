import { useState } from 'react';
import { Text, TextInput, Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useTheme } from '../../../hooks/useTheme';
import { usersApi } from '../../../api/users';
import { authApi } from '../../../api/auth';
import { STORAGE_KEYS } from '../../../api/client';
import { FormModal, Field, formStyles } from './FormModal';

export default function ChangePasswordModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useTheme();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setCurrent('');
    setNext('');
    setConfirm('');
    setError(null);
  };

  const handleSave = async () => {
    if (!current) return setError('Ingresá tu contraseña actual.');
    if (next.length < 8) return setError('La nueva contraseña debe tener al menos 8 caracteres.');
    if (next !== confirm) return setError('Las contraseñas no coinciden.');

    setSaving(true);
    setError(null);
    try {
      await usersApi.changePassword({ currentPassword: current, newPassword: next });
      // Tras cambiar la contraseña, renovamos los tokens para obtener un JWT actualizado.
      const refreshToken = await SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
      if (refreshToken) {
        const { data } = await authApi.refresh(refreshToken);
        await SecureStore.setItemAsync(STORAGE_KEYS.ACCESS_TOKEN, data.token);
        await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
      }
      reset();
      onClose();
      Alert.alert('Listo', 'Tu contraseña fue actualizada.');
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'No se pudo cambiar la contraseña.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormModal
      visible={visible}
      title="Cambiar contraseña"
      onClose={() => { reset(); onClose(); }}
      onShow={reset}
      saving={saving}
      onSave={handleSave}
    >
      <Field label="Contraseña actual">
        <TextInput
          style={[formStyles.input, { borderColor: theme.border, color: theme.text }]}
          value={current}
          onChangeText={setCurrent}
          secureTextEntry
          placeholder="Tu contraseña actual"
          placeholderTextColor={theme.textLight}
        />
      </Field>
      <Field label="Nueva contraseña">
        <TextInput
          style={[formStyles.input, { borderColor: theme.border, color: theme.text }]}
          value={next}
          onChangeText={setNext}
          secureTextEntry
          placeholder="Mínimo 8 caracteres"
          placeholderTextColor={theme.textLight}
        />
      </Field>
      <Field label="Confirmar nueva contraseña">
        <TextInput
          style={[formStyles.input, { borderColor: theme.border, color: theme.text }]}
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          placeholder="Repetí la nueva contraseña"
          placeholderTextColor={theme.textLight}
        />
      </Field>
      {error && <Text style={[formStyles.error, { color: theme.statusRejected }]}>{error}</Text>}
    </FormModal>
  );
}
