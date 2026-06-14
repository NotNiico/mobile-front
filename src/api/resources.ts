import { client } from './client';
import type { Resource, ResourceAvailability } from '../types/api';

export const resourcesApi = {
  list: () =>
    client.get<Resource[]>('/resources'),

  detail: (id: number) =>
    client.get<Resource>(`/resources/${id}`),

  availability: (id: number, from: string, to: string) =>
    client.get<ResourceAvailability>(`/resources/${id}/availability`, { params: { from, to } }),
};
