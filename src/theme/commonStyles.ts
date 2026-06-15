import { StyleSheet } from 'react-native';

export const common = StyleSheet.create({
  safe: { flex: 1 },

  headerRow: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 12 },
  screenTitle: { fontSize: 28, fontWeight: '700', color: '#111827' },

  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111827', marginBottom: 12 },

  toggle: { flexDirection: 'row', borderRadius: 10, padding: 3 },
  toggleTab: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  toggleText: { fontSize: 15 },

  center: { paddingVertical: 40, alignItems: 'center', gap: 8 },
  centerAll: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  stateText: { fontSize: 15, textAlign: 'center', paddingHorizontal: 24 },
  retry: { fontSize: 15, fontWeight: '600' },

  pillBtn: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  pillBtnText: { fontSize: 13, fontWeight: '500' },
});
