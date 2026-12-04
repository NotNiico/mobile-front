import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS, clearTokens, setSessionExpiredHandler } from '../api/client';
import { authApi } from '../api/auth';
import type { UserProfile } from '../types/api';

interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  mustChangePassword: boolean;

  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  completePasswordChange: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  mustChangePassword: false,

  login: async (email, password) => {
    const { data } = await authApi.login(email, password);

    await SecureStore.setItemAsync(STORAGE_KEYS.ACCESS_TOKEN, data.token);
    await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
    await SecureStore.setItemAsync(STORAGE_KEYS.USER_ID, String(data.userId));

    if (data.mustChangePassword) {
      set({ mustChangePassword: true });
      return;
    }

    const { data: profile } = await authApi.me();
    set({ user: profile, isAuthenticated: true, mustChangePassword: false });
  },

  logout: async () => {
    try {
      const refreshToken = await SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
      if (refreshToken) await authApi.logout(refreshToken);
    } finally {
      await clearTokens();
      set({ user: null, isAuthenticated: false, mustChangePassword: false });
    }
  },

  hydrate: async () => {
    try {
      const token = await SecureStore.getItemAsync(STORAGE_KEYS.ACCESS_TOKEN);

      if (!token) {
        set({ isLoading: false });
        return;
      }

      const { data: profile } = await authApi.me();

      if (profile.mustChangePassword) {
        set({ mustChangePassword: true, isLoading: false });
      } else {
        set({ user: profile, isAuthenticated: true, isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },

  completePasswordChange: async () => {
    const { data: profile } = await authApi.me();
    set({ user: profile, isAuthenticated: true, mustChangePassword: false });
  },

  refreshUser: async () => {
    const { data: profile } = await authApi.me();
    set({ user: profile });
  },
}));

setSessionExpiredHandler(() =>
  useAuthStore.setState({ user: null, isAuthenticated: false, mustChangePassword: false }),
);
