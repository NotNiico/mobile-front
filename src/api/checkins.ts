import { client } from './client';
import type { Checkin } from '../types/api';

export const checkinsApi = {
  getForReservation: (reservationId: number) =>
    client.get<Checkin>(`/checkins/reservation/${reservationId}`),

  doCheckin: (code: string) =>
    client.post('/checkins', { code }),
};
