import {
  View, TouchableOpacity, StyleSheet, Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import AppText from '../../../components/AppText';
import Button from '../../../components/Button';

export { Field } from '../../../components/Input';

export function FormModal({
  visible, title, onClose, onShow, saving, onSave, children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  onShow: () => void;
  saving: boolean;
  onSave: () => void;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <Modal visible={visible} animationType="slide" transparent onShow={onShow} onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[s.overlay, { backgroundColor: theme.colors.overlay }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[s.sheet, {
          backgroundColor: theme.colors.surface,
          borderTopLeftRadius: theme.radii.xl,
          borderTopRightRadius: theme.radii.xl,
        }]}>
          <View style={s.header}>
            <AppText variant="h3" weight="bold">{title}</AppText>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={22} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>

          {children}

          <Button title="Guardar" onPress={onSave} loading={saving} style={{ marginTop: 4 }} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { padding: 24, paddingBottom: 32, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
