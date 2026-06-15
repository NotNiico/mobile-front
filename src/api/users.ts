import { client } from './client';
import type { UserProfile } from '../types/api';

export const usersApi = {
  me: () =>
    client.get<UserProfile>('/users/me'),

  updateProfile: (body: { fullName: string; email: string }) =>
    client.put('/users/me', body),

  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    client.put('/users/me/password', body),
};
