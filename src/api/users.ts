import { client } from './client';
import type { AuthResponse } from '../types/api';

export const usersApi = {
  updateProfile: (body: { fullName: string; email: string; currentPassword?: string }) =>
    client.put<{ message: string; pendingEmail: string | null }>('/users/me', body),

  cancelEmailChange: () =>
    client.delete('/users/me/pending-email'),

  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    client.put<AuthResponse>('/users/me/password', body),
};
