import { useCallback, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { usersApi } from '../../api/users';
import { useTheme } from '../../hooks/useTheme';
import { common } from '../../theme/commonStyles';
import AppText from '../../components/AppText';
import Card from '../../components/Card';
import Chip from '../../components/Chip';
import ScreenHeader from '../../components/ScreenHeader';
import EditProfileModal from './components/EditProfileModal';
import ChangePasswordModal from './components/ChangePasswordModal';

const ROLE_LABELS: Record<string, string> = {
  Empleado: 'Empleado',
  EmpleadoExterno: 'Empleado Externo',
  Administrador: 'Administrador',
};

function SettingsRow({ label, value, onPress, last, danger }: {
  label: string; value?: string; onPress?: () => void; last?: boolean; danger?: boolean;
}) {
  const theme = useTheme();
  const tone = danger ? 'error' : 'text';
  return (
    <TouchableOpacity
      style={[s.row, !last && { borderBottomWidth: 1, borderBottomColor: theme.colors.divider }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={s.rowLeft}>
        <AppText weight="medium" color={tone}>{label}</AppText>
        {value && <AppText variant="label" weight="regular" color="textSecondary">{value}</AppText>}
      </View>
      {onPress && (
        <Ionicons name="chevron-forward" size={18} color={danger ? theme.colors.error : theme.colors.textMuted} />
      )}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const refreshUser = useAuthStore((s) => s.refreshUser);

  useFocusEffect(
    useCallback(() => {
      refreshUser().catch(() => undefined);
    }, [refreshUser]),
  );

  const [editOpen, setEditOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);

  const initials = user?.fullName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() ?? 'U';

  const handleLogout = () => {
    Alert.alert('Cerrar sesión', '¿Seguro que querés cerrar sesión?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: logout },
    ]);
  };

  const cancelPendingEmail = async () => {
    try {
      await usersApi.cancelEmailChange();
      await refreshUser();
    } catch {
      Alert.alert('No se pudo cancelar el cambio de email', 'Intentá nuevamente en unos minutos.');
    }
  };

  const handlePendingEmail = () => {
    if (!user?.pendingEmail) return;
    Alert.alert(
      'Email por confirmar',
      `Te enviamos un enlace a ${user.pendingEmail} para confirmar el cambio. Hasta que lo abras, seguís ingresando con ${user.email}.`,
      [
        { text: 'Cerrar', style: 'cancel' },
        { text: 'Cancelar cambio', style: 'destructive', onPress: cancelPendingEmail },
      ],
    );
  };

  return (
    <SafeAreaView style={[common.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Perfil" style={s.header} />

        {/* Avatar */}
        <View style={s.avatarSection}>
          <View style={[s.avatar, { backgroundColor: theme.colors.primary }, theme.shadows.button]}>
            <AppText variant="h1" color="onPrimary" style={{ fontSize: 32, lineHeight: 38 }}>{initials}</AppText>
          </View>
          <AppText variant="h3" weight="bold">{user?.fullName ?? 'Usuario'}</AppText>
          <AppText variant="bodySm" color="textSecondary">{user?.email}</AppText>
          <Chip label={ROLE_LABELS[user?.role ?? ''] ?? user?.role ?? ''} style={s.roleChip} />
        </View>

        {/* Sección de datos */}
        <View style={s.ph}>
          <Card padded={false}>
            <SettingsRow label="Editar perfil" value={user?.fullName} onPress={() => setEditOpen(true)} />
            {user?.pendingEmail && (
              <SettingsRow label="Email por confirmar" value={user.pendingEmail} onPress={handlePendingEmail} />
            )}
            <SettingsRow label="Cambiar contraseña" value="••••••••" onPress={() => setPwdOpen(true)} />
            <SettingsRow label="Organización" value={user?.organizationName ?? '-'} last />
          </Card>
        </View>

        {/* Sesión */}
        <View style={s.ph}>
          <AppText variant="overline" color="textMuted" style={s.sectionHeader}>Sesión</AppText>
          <Card padded={false}>
            <SettingsRow label="Cerrar sesión" onPress={handleLogout} danger last />
          </Card>
        </View>

        {/* Version */}
        <AppText variant="label" weight="regular" color="textMuted" align="center" style={s.version}>
          Optimeet v1.0.0
        </AppText>

        <View style={{ height: 16 }} />
      </ScrollView>

      <EditProfileModal
        visible={editOpen}
        initialName={user?.fullName ?? ''}
        initialEmail={user?.email ?? ''}
        onClose={() => setEditOpen(false)}
        onSaved={refreshUser}
      />
      <ChangePasswordModal
        visible={pwdOpen}
        onClose={() => setPwdOpen(false)}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { paddingBottom: 8 },

  avatarSection: { alignItems: 'center', paddingVertical: 24, gap: 6 },
  avatar: {
    width: 88, height: 88, borderRadius: 44,
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  roleChip: { alignSelf: 'center', marginTop: 4 },

  ph: { paddingHorizontal: 24, marginBottom: 16 },
  sectionHeader: { marginBottom: 8 },

  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  rowLeft: { flex: 1, gap: 2 },

  version: { paddingVertical: 8 },
});
