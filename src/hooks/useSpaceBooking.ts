import { useMemo, useState } from 'react';
import { useFetch } from './useFetch';
import { spacesApi } from '../api/spaces';
import type { Space, SpaceAvailability } from '../types/api';
import {
  DAYS_AHEAD,
  buildDates,
  buildDurationOptions,
  buildSlots,
  busyIntervalsFor,
  dayLabel,
  dayRangeServer,
  formatDuration,
  isClosed,
  scheduleFor,
  toMinutes,
  toServerTime,
  type DateCell,
  type Slot,
} from '../utils/schedule';

const FALLBACK_MIN_DURATION = 60;
const FALLBACK_MAX_DURATION = 720;

export function useSpaceBooking(spaceId: number) {
  const [pickedDate, setPickedDate] = useState<string | null>(null);

  const space = useFetch<Space>(() => spacesApi.detail(spaceId), [spaceId]);

  const dates = useMemo(() => buildDates(DAYS_AHEAD), []);
  const schedule = space.data?.businessHours ?? [];

  const days = dates.map((d) => ({ ...d, closed: isClosed(schedule, d.dow) }));
  const firstOpen = days.find((d) => !d.closed) ?? days[0];
  const dateStr = pickedDate ?? firstOpen.iso;
  const selectedDate = days.find((d) => d.iso === dateStr) ?? firstOpen;

  const availability = useFetch<SpaceAvailability>(
    () => {
      const { from, to } = dayRangeServer(dateStr);
      return spacesApi.availability(spaceId, from, to);
    },
    [spaceId, dateStr],
  );

  const step = space.data?.minDurationMinutes ?? FALLBACK_MIN_DURATION;
  const maxDuration = space.data?.maxDurationMinutes ?? FALLBACK_MAX_DURATION;

  const daySchedule = scheduleFor(schedule, selectedDate.dow);
  const openMinutes = daySchedule?.isOpen ? toMinutes(daySchedule.openTime) : 0;
  const closeMinutes = daySchedule?.isOpen ? toMinutes(daySchedule.closeTime) : 0;
  const dayWindow = closeMinutes - openMinutes;

  const intervals = useMemo(
    () => busyIntervalsFor(dateStr, availability.data?.busySlots ?? []),
    [availability.data, dateStr],
  );

  const durationOptions = useMemo(
    () => buildDurationOptions(step, maxDuration, dayWindow),
    [step, maxDuration, dayWindow],
  );

  const slotsFor = (duration: number): Slot[] =>
    buildSlots({
      dateStr,
      duration,
      step,
      openMinutes,
      closeMinutes,
      intervals,
      totalUnits: 1,
      quantity: 1,
      showUnits: false,
    });

  return {
    space,
    days,
    dateStr,
    selectDate: setPickedDate,
    dateLabel: dayLabel(selectedDate),
    isOpenToday: !!daySchedule?.isOpen,
    scheduleLabel: daySchedule?.isOpen
      ? `Disponible de ${daySchedule.openTime} a ${daySchedule.closeTime} · reservas de ${formatDuration(step)} a ${formatDuration(Math.min(maxDuration, dayWindow))}`
      : 'Este espacio no se puede reservar este día.',
    durationOptions,
    slotsFor,
    formatDuration,
    canReserve: !!daySchedule?.isOpen && durationOptions.length > 0 && !availability.loading,
    refreshAvailability: availability.refetch,
    serverRange: (start: number, duration: number) => ({
      startTime: toServerTime(dateStr, start),
      endTime: toServerTime(dateStr, start + duration),
    }),
  };
}

export type SpaceBooking = ReturnType<typeof useSpaceBooking>;
export type BookingDay = DateCell & { closed: boolean };
