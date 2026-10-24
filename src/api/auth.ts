import { client } from './client';
import type { AuthResponse, UserProfile } from '../types/api';

export const authApi = {
  login: (email: string, password: string) =>
    client.post<AuthResponse>('/auth/login', { email, password, client: 'mobile' }),

  logout: (refreshToken: string) =>
    client.post('/auth/logout', { refreshToken }),

  refresh: (refreshToken: string) =>
    client.post<AuthResponse>('/auth/refresh', { refreshToken }),

  me: () =>
    client.get<UserProfile>('/auth/me'),

  forgotPassword: (email: string) =>
    client.post('/auth/forgot-password', { email }),
};
