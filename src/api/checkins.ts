import { client } from './client';
import type { Checkin } from '../types/api';

export const checkinsApi = {
  getForReservation: (reservationId: number) =>
    client.get<Checkin>(`/checkins/reservation/${reservationId}`),

  doCheckin: (qrToken: string) =>
    client.post('/checkins', { qrToken }),
};
