import type { AvailabilityRow, AvailabilityStatus, BookingStatus, ClassCode, Quota, Train } from '../types';
import { CLASS_META } from '../data/trains';
import { perPassengerFare } from './fare';
import { clamp, daysBetweenIso, isoWeekday, seededRandom, todayIso } from '../lib/utils';

export const QUOTAS: Array<{ code: Quota; label: string; description: string }> = [
  { code: 'GENERAL', label: 'General', description: 'Open to all passengers.' },
  { code: 'LADIES', label: 'Ladies', description: 'Reserved quota for female passengers.' },
  { code: 'SENIOR_CITIZEN', label: 'Senior Citizen', description: 'Lower berth quota for passengers aged 58+.' },
  { code: 'TATKAL', label: 'Tatkal', description: 'Last-minute booking, booked one day before departure.' },
  { code: 'DIVYAANG', label: 'Divyaang', description: 'Reserved quota for passengers with disabilities.' },
];

export const trainRunsOn = (train: Train, journeyDate: string): boolean =>
  train.runsOn.includes(isoWeekday(journeyDate));

const QUOTA_CAPACITY: Record<Quota, number> = {
  GENERAL: 1,
  LADIES: 0.15,
  SENIOR_CITIZEN: 0.1,
  TATKAL: 0.22,
  DIVYAANG: 0.04,
};

/**
 * Deterministic DEMO availability.
 *
 * Availability is derived from a hash of (train, date, class, quota), so the
 * same query always returns the same numbers during a session — important for
 * a believable booking flow — while never pretending to be a live feed.
 */
export function classAvailability(
  train: Train,
  journeyDate: string,
  classCode: ClassCode,
  quota: Quota = 'GENERAL',
): AvailabilityRow {
  const trainClass = train.classes.find((c) => c.code === classCode);
  const meta = CLASS_META[classCode];
  const fromStop = train.stops[0];
  const toStop = train.stops[train.stops.length - 1];
  const fare = trainClass ? perPassengerFare(train, classCode, fromStop, toStop) : 0;
  const base: AvailabilityRow = {
    classCode,
    className: trainClass?.name ?? meta.name,
    quota,
    availableSeats: 0,
    racSeats: 0,
    waitlistSeats: 0,
    status: 'NOT_AVAILABLE',
    fare,
    source: 'demo',
  };
  if (!trainClass || !trainRunsOn(train, journeyDate)) return base;

  const daysAhead = daysBetweenIso(todayIso(), journeyDate);
  if (daysAhead < 0) return { ...base, status: 'NOT_AVAILABLE' };

  const rnd = seededRandom(`${train.id}|${journeyDate}|${classCode}|${quota}`);
  const capacity = Math.max(8, Math.round(trainClass.seats * QUOTA_CAPACITY[quota]));

  // Booking pressure: higher close to departure, with class + weekday noise.
  const proximity = 1 - clamp(daysAhead, 0, 60) / 60;
  const weekend = [5, 6, 7].includes(isoWeekday(journeyDate)) ? 0.12 : 0;
  const classPressure = classCode === '1A' ? 0.35 : classCode === '2A' ? 0.2 : classCode === 'EC' ? 0.18 : 0;
  const pressure = clamp(0.18 + proximity * 0.72 + weekend + classPressure + (rnd() - 0.5) * 0.34, 0, 1.35);

  const sold = Math.round(capacity * pressure);
  const remaining = capacity - sold;

  if (remaining > 0) {
    return { ...base, availableSeats: remaining, status: 'AVAILABLE' };
  }

  const overshoot = Math.abs(remaining);
  const racCapacity = Math.max(6, Math.round(capacity * 0.35));
  if (overshoot <= racCapacity) {
    return { ...base, racSeats: racCapacity - overshoot, status: 'RAC' };
  }
  const waitlist = clamp(overshoot * 3, 1, 220);
  return { ...base, waitlistSeats: Math.round(waitlist), status: 'WAITLIST' };
}

export function availabilityForTrain(train: Train, journeyDate: string, quota: Quota = 'GENERAL'): AvailabilityRow[] {
  return train.classes.map((c) => classAvailability(train, journeyDate, c.code, quota));
}

/** Coach/berth plan for a confirmed booking (demo allocation). */
const COACH_CAPACITY: Record<ClassCode, number> = { '1A': 24, '2A': 46, '3A': 72, SL: 72, CC: 78, EC: 56, '2S': 108 };
const BERTH_CYCLE = ['LOWER', 'MIDDLE', 'UPPER', 'LOWER', 'MIDDLE', 'UPPER', 'SIDE_LOWER', 'SIDE_UPPER'];

export interface SeatAllocation {
  coach: string;
  berth: string;
  berthType: string;
}

export function allocateBerths(
  train: Train,
  classCode: ClassCode,
  seed: string,
  count: number,
  status: BookingStatus = 'CONFIRMED',
): SeatAllocation[] {
  const meta = CLASS_META[classCode];
  const perCoach = COACH_CAPACITY[classCode];
  const coaches = Math.max(1, Math.ceil(meta.seats / perCoach));
  const rnd = seededRandom(`${train.id}|${classCode}|${seed}`);

  return Array.from({ length: count }, (_, i) => {
    if (status === 'WAITLIST') {
      return { coach: '—', berth: `WL ${1 + Math.floor(rnd() * 40) + i}`, berthType: 'WAITLIST' };
    }
    if (status === 'RAC') {
      return { coach: 'RAC', berth: `RAC ${1 + Math.floor(rnd() * 30) + i}`, berthType: 'RAC' };
    }
    const coachNo = 1 + Math.floor(rnd() * coaches);
    const seatNo = 1 + Math.floor(rnd() * perCoach);
    const isChair = classCode === 'CC' || classCode === 'EC' || classCode === '2S';
    return {
      coach: `${meta.coachPrefix}${coachNo}`,
      berth: String(seatNo),
      berthType: isChair
        ? ['WINDOW', 'MIDDLE', 'AISLE'][seatNo % 3]!
        : BERTH_CYCLE[(seatNo - 1) % 8]!,
    };
  });
}

export const statusFromAvailability = (row: AvailabilityRow): AvailabilityStatus => row.status;
