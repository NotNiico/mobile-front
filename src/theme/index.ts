export const empleadoTheme = {
  // Brand palette - orden original
  primary: '#359492',
  primaryDark: '#357D99',
  secondary: '#35629E',
  accent: '#3643A3',
  cta: '#4A36A8',

  // UI base
  background: '#F4F6F8',
  card: '#FFFFFF',
  text: '#111827',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',
  border: '#E5E7EB',
  divider: '#F3F4F6',

  // Semáforos de estado
  statusConfirmed: '#359492',
  statusPending: '#F59E0B',
  statusRejected: '#EF4444',
  statusCancelled: '#9CA3AF',

  // Tab bar
  tabActive: '#359492',
  tabInactive: '#9CA3AF',
};

export const externoTheme = {
  // Brand palette - orden invertido (cta se convierte en primary)
  primary: '#4A36A8',
  primaryDark: '#3643A3',
  secondary: '#35629E',
  accent: '#357D99',
  cta: '#359492',

  // UI base - igual
  background: '#F4F6F8',
  card: '#FFFFFF',
  text: '#111827',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',
  border: '#E5E7EB',
  divider: '#F3F4F6',

  // Semáforos de estado - el "confirmed" toma el nuevo primary
  statusConfirmed: '#4A36A8',
  statusPending: '#F59E0B',
  statusRejected: '#EF4444',
  statusCancelled: '#9CA3AF',

  // Tab bar
  tabActive: '#4A36A8',
  tabInactive: '#9CA3AF',
};

export type Theme = typeof empleadoTheme;
