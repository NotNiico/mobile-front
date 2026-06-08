import { useAuthStore } from '../store/authStore';
import { empleadoTheme, externoTheme, Theme } from '../theme';

export function useTheme(): Theme {
  const user = useAuthStore((s) => s.user);
  return user?.role === 'EmpleadoExterno' ? externoTheme : empleadoTheme;
}
