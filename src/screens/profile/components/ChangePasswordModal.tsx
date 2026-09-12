import { useState } from 'react';
import { Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { usersApi } from '../../../api/users';
import { authApi } from '../../../api/auth';
import { STORAGE_KEYS } from '../../../api/client';
import AppText from '../../../components/AppText';
import { Input } from '../../../components/Input';
import { FormModal, Field } from './FormModal';

export default function ChangePasswordModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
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
        <Input value={current} onChangeText={setCurrent} secureTextEntry placeholder="Tu contraseña actual" />
      </Field>
      <Field label="Nueva contraseña">
        <Input value={next} onChangeText={setNext} secureTextEntry placeholder="Mínimo 8 caracteres" />
      </Field>
      <Field label="Confirmar nueva contraseña">
        <Input value={confirm} onChangeText={setConfirm} secureTextEntry placeholder="Repetí la nueva contraseña" />
      </Field>
      {error && <AppText variant="label" color="error">{error}</AppText>}
    </FormModal>
  );
}
