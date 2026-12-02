import { useMemo, useState } from 'react';
import { useFetch } from './useFetch';
import { resourcesApi } from '../api/resources';
import type { Resource, ResourceAvailability } from '../types/api';
import {
  DAYS_AHEAD,
  bestFreeInDay,
  buildDates,
  buildDurationOptions,
  buildSlots,
  busyIntervalsFor,
  dayLabel,
  daysBetween,
  ddmm,
  formatDays,
  formatDuration,
  freeUnitsByDay,
  isClosed,
  isPastOn,
  scheduleFor,
  toMinutes,
  toServerTime,
  todayDateStr,
  windowRangeServer,
  type Slot,
} from '../utils/schedule';

const FALLBACK_MIN_DURATION = 60;
const FALLBACK_MAX_DURATION = 720;

export function useResourceBooking(resourceId: number) {
  const [requestedQuantity, setRequestedQuantity] = useState(1);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [startD, setStartD] = useState<string | null>(null);
  const [endD, setEndD] = useState<string | null>(null);

  const resource = useFetch<Resource>(() => resourcesApi.detail(resourceId), [resourceId]);

  const availability = useFetch<ResourceAvailability>(
    () => {
      const { from, to } = windowRangeServer(DAYS_AHEAD);
      return resourcesApi.availability(resourceId, from, to);
    },
    [resourceId],
  );

  const dates = useMemo(() => buildDates(DAYS_AHEAD), []);
  const schedule = resource.data?.businessHours ?? [];
  const slots = availability.data?.busySlots ?? [];
  const totalUnits = availability.data?.totalQuantity ?? resource.data?.quantity ?? 0;
  const isDaily = resource.data?.bookingMode === 'Daily';

  const minDays = resource.data?.minDurationDays ?? 1;
  const maxDays = resource.data?.maxDurationDays ?? 30;
  const step = resource.data?.minDurationMinutes ?? FALLBACK_MIN_DURATION;
  const maxDuration = resource.data?.maxDurationMinutes ?? FALLBACK_MAX_DURATION;

  const freeByDay = useMemo(
    () => freeUnitsByDay(dates, slots, totalUnits),
    [dates, slots, totalUnits],
  );

  const firstOpen = dates.find((d) => !isClosed(schedule, d.dow)) ?? dates[0];
  const dateStr = pickedDate ?? firstOpen.iso;
  const selectedDate = dates.find((d) => d.iso === dateStr) ?? firstOpen;
  const daySchedule = scheduleFor(schedule, selectedDate.dow);

  const openMinutes = daySchedule?.isOpen ? toMinutes(daySchedule.openTime) : 0;
  const closeMinutes = daySchedule?.isOpen ? toMinutes(daySchedule.closeTime) : 0;
  const dayWindow = closeMinutes - openMinutes;

  const intervals = useMemo(() => busyIntervalsFor(dateStr, slots), [dateStr, slots]);

  const today = todayDateStr();
  const todaySchedule = scheduleFor(schedule, new Date().getDay());
  const todayStarted = isDaily && !!todaySchedule?.isOpen && isPastOn(today, toMinutes(todaySchedule.openTime));
  const bookable = (iso: string) => iso > today || (iso === today && !todayStarted);
  const selectableDays = dates.filter((d) => bookable(d.iso) && !isClosed(schedule, d.dow));

  const maxSelectable = (() => {
    if (isDaily) {
      if (startD !== null) {
        const last = endD ?? startD;
        const inRange = dates.filter((d) => d.iso >= startD && d.iso <= last);
        return Math.max(0, Math.min(...inRange.map((d) => freeByDay.get(d.iso) ?? 0)));
      }
      return Math.max(0, ...selectableDays.map((d) => freeByDay.get(d.iso) ?? 0));
    }
    return bestFreeInDay({ intervals, totalUnits, openMinutes, closeMinutes, step });
  })();

  const quantity = Math.max(1, Math.min(requestedQuantity, Math.max(1, maxSelectable)));

  const dayHasStock = (iso: string) =>
    bookable(iso) && (freeByDay.get(iso) ?? totalUnits) >= quantity;

  const days = dates.map((d) => {
    const closed = isClosed(schedule, d.dow);
    return {
      ...d,
      closed,
      freeUnits: Math.max(0, freeByDay.get(d.iso) ?? totalUnits),
      disabled: closed || !dayHasStock(d.iso),
      selected: d.iso === dateStr,
      inRange:
        d.iso === startD || d.iso === endD ||
        (startD !== null && endD !== null && d.iso > startD && d.iso < endD),
    };
  });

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
      totalUnits,
      quantity,
      showUnits: true,
    });

  const changeQuantity = (delta: number) =>
    setRequestedQuantity(Math.max(1, Math.min(maxSelectable, quantity + delta)));

  const pickDay = (iso: string): string | null => {
    if (startD === null || endD !== null) {
      setStartD(iso);
      setEndD(null);
      return null;
    }
    if (iso <= startD) {
      setStartD(iso);
      return null;
    }
    for (const d of dates) {
      if (d.iso > startD && d.iso <= iso && !dayHasStock(d.iso)) {
        return 'Algún día del rango no tiene unidades suficientes.';
      }
    }
    setEndD(iso);
    return null;
  };

  const rangeDays = startD ? daysBetween(startD, endD ?? startD) : 0;
  const rangeOutOfLimits = startD !== null && (rangeDays < minDays || rangeDays > maxDays);

  const dailyServerRange = () => {
    if (startD === null) return null;
    const lastDay = endD ?? startD;
    const open = scheduleFor(schedule, dates.find((d) => d.iso === startD)?.dow ?? 0);
    const close = scheduleFor(schedule, dates.find((d) => d.iso === lastDay)?.dow ?? 0);
    if (!open?.isOpen || !close?.isOpen) return null;

    return {
      startTime: toServerTime(startD, toMinutes(open.openTime)),
      endTime: toServerTime(lastDay, toMinutes(close.closeTime)),
    };
  };

  const availableLabel = (() => {
    if (isDaily) {
      if (startD !== null) return `${maxSelectable} disponible${maxSelectable !== 1 ? 's' : ''} en el rango`;
      return `hasta ${maxSelectable} disponible${maxSelectable !== 1 ? 's' : ''} · ${totalUnits} en total`;
    }
    return `${maxSelectable} disponible${maxSelectable !== 1 ? 's' : ''} el ${dayLabel(selectedDate)} · ${totalUnits} en total`;
  })();

  return {
    resource,
    isDaily,
    totalUnits,
    quantity,
    maxSelectable,
    availableLabel,
    changeQuantity,
    days,
    loadingAvailability: availability.loading,
    refreshAvailability: availability.refetch,
    formatDuration,

    dateStr,
    selectDate: setPickedDate,
    dateLabel: dayLabel(selectedDate),
    isOpenToday: !!daySchedule?.isOpen,
    scheduleLabel: daySchedule?.isOpen
      ? `Disponible de ${daySchedule.openTime} a ${daySchedule.closeTime} · reservas de ${formatDuration(step)} a ${formatDuration(Math.min(maxDuration, dayWindow))}`
      : 'Este recurso no se puede reservar este día.',
    durationOptions,
    slotsFor,
    canReserveHourly:
      !!daySchedule?.isOpen && durationOptions.length > 0 && !availability.loading && maxSelectable > 0,
    hourlyServerRange: (start: number, duration: number) => ({
      startTime: toServerTime(dateStr, start),
      endTime: toServerTime(dateStr, start + duration),
    }),

    pickDay,
    rangeDays,
    rangeOutOfLimits,
    rangeStarted: startD !== null,
    rangeLabel: startD
      ? endD
        ? `Del ${ddmm(startD)} al ${ddmm(endD)} · ${formatDays(rangeDays)}`
        : `${ddmm(startD)} · 1 día (tocá otro día para extender)`
      : 'Tocá un día de inicio',
    limitsLabel: `Préstamo de ${formatDays(minDays)} a ${formatDays(maxDays)}`,
    outOfLimitsLabel: `El préstamo es de ${formatDays(minDays)} a ${formatDays(maxDays)}`,
    summaryLabel: `Reservar ${quantity}u · ${formatDays(rangeDays)}`,
    dailyServerRange,
  };
}
