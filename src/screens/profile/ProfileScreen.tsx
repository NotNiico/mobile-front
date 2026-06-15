import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../hooks/useTheme';
import EditProfileModal from './components/EditProfileModal';
import ChangePasswordModal from './components/ChangePasswordModal';

const ROLE_LABELS: Record<string, string> = {
  Empleado: 'Empleado',
  EmpleadoExterno: 'Empleado Externo',
  Administrador: 'Administrador',
};

function SettingsRow({ label, value, onPress }: { label: string; value?: string; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <TouchableOpacity
      style={[s.row, { borderBottomColor: theme.divider }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={s.rowLeft}>
        <Text style={[s.rowLabel, { color: theme.text }]}>{label}</Text>
        {value && <Text style={[s.rowValue, { color: theme.textSecondary }]}>{value}</Text>}
      </View>
      {onPress && <Text style={[s.rowArrow, { color: theme.textLight }]}>›</Text>}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const refreshUser = useAuthStore((s) => s.refreshUser);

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

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: theme.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <Text style={s.title}>Perfil</Text>
        </View>

        {/* Avatar */}
        <View style={s.avatarSection}>
          <View style={[s.avatar, { backgroundColor: theme.primary }]}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
          <Text style={s.userName}>{user?.fullName ?? 'Usuario'}</Text>
          <Text style={[s.userEmail, { color: theme.textSecondary }]}>{user?.email}</Text>
          <View style={[s.roleBadge, { backgroundColor: theme.primary + '18' }]}>
            <Text style={[s.roleText, { color: theme.primary }]}>
              {ROLE_LABELS[user?.role ?? ''] ?? user?.role}
            </Text>
          </View>
        </View>

        {/* Sección de datos */}
        <View style={s.ph}>
          <View style={[s.card, { backgroundColor: theme.card }]}>
            <SettingsRow label="Editar perfil" value={user?.fullName} onPress={() => setEditOpen(true)} />
            <SettingsRow label="Cambiar contraseña" value="••••••••" onPress={() => setPwdOpen(true)} />
            <SettingsRow label="Organización" value={`ID: ${user?.organizationId ?? '-'}`} />
          </View>
        </View>

        {/* Sesión */}
        <View style={s.ph}>
          <Text style={[s.sectionHeader, { color: theme.textLight }]}>SESIÓN</Text>
          <View style={[s.card, { backgroundColor: theme.card }]}>
            <TouchableOpacity style={s.logoutRow} onPress={handleLogout} activeOpacity={0.7}>
              <Text style={[s.logoutText, { color: theme.statusRejected }]}>Cerrar sesión</Text>
              <Text style={[s.rowArrow, { color: theme.statusRejected }]}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Version */}
        <Text style={[s.version, { color: theme.textLight }]}>Optimeet v1.0.0</Text>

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
  safe: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '700', color: '#111827' },

  avatarSection: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  avatar: {
    width: 88, height: 88, borderRadius: 44,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#fff' },
  userName: { fontSize: 20, fontWeight: '700', color: '#111827' },
  userEmail: { fontSize: 14 },
  roleBadge: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, marginTop: 4,
  },
  roleText: { fontSize: 13, fontWeight: '600' },

  ph: { paddingHorizontal: 24, marginBottom: 16 },
  sectionHeader: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginBottom: 8 },

  card: {
    borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1,
  },
  rowLeft: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 15, fontWeight: '500' },
  rowValue: { fontSize: 13 },
  rowArrow: { fontSize: 22 },

  logoutRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  logoutText: { fontSize: 15, fontWeight: '500' },

  version: { textAlign: 'center', fontSize: 13, paddingVertical: 8 },
});
