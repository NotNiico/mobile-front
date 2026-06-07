import { client } from './client';
import type { Reservation, PaginatedReservations, CreateReservationBody, ReservationStatus } from '../types/api';

interface ListParams {
  status?: ReservationStatus;
  from?: string;
  to?: string;
  type?: 1 | 2;
  page?: number;
  pageSize?: number;
}

export const reservationsApi = {
  list: (params?: ListParams) =>
    client.get<PaginatedReservations>('/reservations', { params }),

  detail: (id: number) =>
    client.get<Reservation>(`/reservations/${id}`),

  create: (body: CreateReservationBody) =>
    client.post<Reservation>('/reservations', body),

  cancel: (id: number) =>
    client.delete(`/reservations/${id}`),
};
