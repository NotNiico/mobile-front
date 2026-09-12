import { StyleSheet } from 'react-native';

export const common = StyleSheet.create({
  safe: { flex: 1 },

  screenPad: { paddingHorizontal: 24 },
  headerRow: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 12 },
  section: { paddingHorizontal: 24, marginBottom: 24 },

  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  center: { paddingVertical: 40, alignItems: 'center', gap: 8 },
  centerAll: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
});
