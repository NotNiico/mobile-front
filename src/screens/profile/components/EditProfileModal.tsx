import { useState } from 'react';
import { Text, TextInput } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { usersApi } from '../../../api/users';
import { FormModal, Field, formStyles } from './FormModal';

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
  const theme = useTheme();
  const [fullName, setFullName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setFullName(initialName);
    setEmail(initialEmail);
    setError(null);
  };

  const handleSave = async () => {
    const name = fullName.trim();
    const mail = email.trim();
    if (!name) return setError('Ingresá tu nombre.');
    if (!EMAIL_RE.test(mail)) return setError('Ingresá un email válido.');

    setSaving(true);
    setError(null);
    try {
      await usersApi.updateProfile({ fullName: name, email: mail });
      await onSaved();
      onClose();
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
        <TextInput
          style={[formStyles.input, { borderColor: theme.border, color: theme.text }]}
          value={fullName}
          onChangeText={setFullName}
          placeholder="Tu nombre"
          placeholderTextColor={theme.textLight}
        />
      </Field>
      <Field label="Email">
        <TextInput
          style={[formStyles.input, { borderColor: theme.border, color: theme.text }]}
          value={email}
          onChangeText={setEmail}
          placeholder="tu@email.com"
          placeholderTextColor={theme.textLight}
          autoCapitalize="none"
          keyboardType="email-address"
        />
      </Field>
      {error && <Text style={[formStyles.error, { color: theme.statusRejected }]}>{error}</Text>}
    </FormModal>
  );
}
