import { client } from './client';
import type { Space, SpaceAvailability } from '../types/api';

export const spacesApi = {
  list: () =>
    client.get<Space[]>('/spaces'),

  detail: (id: number) =>
    client.get<Space>(`/spaces/${id}`),

  availability: (id: number, from: string, to: string) =>
    client.get<SpaceAvailability>(`/spaces/${id}/availability`, { params: { from, to } }),
};
