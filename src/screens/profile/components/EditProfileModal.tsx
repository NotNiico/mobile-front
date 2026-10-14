import { useState } from 'react';
import { Alert } from 'react-native';
import { usersApi } from '../../../api/users';
import AppText from '../../../components/AppText';
import { Input } from '../../../components/Input';
import { FormModal, Field } from './FormModal';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EditProfileModal({
  visible, initialName, initialEmail, onClose, onSaved,
}: {
  visible: boolean;
  initialName: string;
  initialEmail: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [fullName, setFullName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const emailChanged = email.trim().toLowerCase() !== initialEmail.toLowerCase();

  const reset = () => {
    setFullName(initialName);
    setEmail(initialEmail);
    setPassword('');
    setError(null);
  };

  const handleSave = async () => {
    const name = fullName.trim();
    const mail = email.trim();
    if (!name) return setError('Ingresá tu nombre.');
    if (!EMAIL_RE.test(mail)) return setError('Ingresá un email válido.');
    if (emailChanged && !password) return setError('Para cambiar el email, ingresá tu contraseña actual.');

    setSaving(true);
    setError(null);
    try {
      const { data } = await usersApi.updateProfile({
        fullName: name,
        email: mail,
        currentPassword: emailChanged ? password : undefined,
      });
      await onSaved();
      reset();
      onClose();
      if (emailChanged) Alert.alert('Confirmá tu nuevo email', data.message);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'No se pudo actualizar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormModal
      visible={visible}
      title="Editar perfil"
      onClose={() => { reset(); onClose(); }}
      onShow={reset}
      saving={saving}
      onSave={handleSave}
    >
      <Field label="Nombre completo">
        <Input value={fullName} onChangeText={setFullName} placeholder="Tu nombre" />
      </Field>
      <Field label="Email">
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="tu@email.com"
          autoCapitalize="none"
          keyboardType="email-address"
        />
      </Field>
      {emailChanged && (
        <Field label="Contraseña actual">
          <Input
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Para confirmar que sos vos"
          />
        </Field>
      )}
      {error && <AppText variant="label" color="error">{error}</AppText>}
    </FormModal>
  );
}
