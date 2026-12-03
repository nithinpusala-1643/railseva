import type { ClassCode, FareBreakdown, Quota, Train, TrainStop } from '../types';
import { CLASS_META } from '../data/trains';
import { config } from '../config';
import { roundFare } from '../lib/utils';

const AC_CLASSES: ClassCode[] = ['1A', '2A', '3A', 'CC', 'EC'];
const SUPERFAST_TYPES = ['Rajdhani', 'Shatabdi', 'Vande Bharat', 'Duronto', 'Tejas', 'Superfast'];

/** Charge per passenger, in rupees. */
const RESERVATION_CHARGE: Record<ClassCode, number> = { '1A': 60, '2A': 50, '3A': 40, CC: 40, EC: 60, SL: 20, '2S': 15 };
const SUPERFAST_CHARGE: Record<ClassCode, number> = { '1A': 60, '2A': 45, '3A': 30, CC: 25, EC: 45, SL: 15, '2S': 10 };

export const isAcClass = (c: ClassCode) => AC_CLASSES.includes(c);

export function segmentDistance(from: TrainStop, to: TrainStop): number {
  return Math.max(1, to.distanceKm - from.distanceKm);
}

/** Fare for one adult passenger for the selected segment and class. */
export function perPassengerFare(train: Train, classCode: ClassCode, from: TrainStop, to: TrainStop): number {
  const trainClass = train.classes.find((c) => c.code === classCode);
  if (!trainClass) throw new Error(`Train ${train.number} does not offer class ${classCode}`);
  const meta = CLASS_META[classCode];
  const ratio = segmentDistance(from, to) / Math.max(1, train.distanceKm);
  return roundFare(Math.max(meta.minFare, trainClass.baseFare * ratio));
}

export function computeFare(input: {
  train: Train;
  classCode: ClassCode;
  fromStop: TrainStop;
  toStop: TrainStop;
  passengerCount: number;
  quota: Quota;
}): FareBreakdown {
  const { train, classCode, fromStop, toStop, passengerCount, quota } = input;
  const perPassenger = perPassengerFare(train, classCode, fromStop, toStop);
  const baseFare = perPassenger * passengerCount;

  const reservationFee = RESERVATION_CHARGE[classCode] * passengerCount;
  const superfastFee = SUPERFAST_TYPES.includes(train.type) ? SUPERFAST_CHARGE[classCode] * passengerCount : 0;

  // Tatkal carries an extra 30% of base (capped, like the real scheme).
  const tatkalPremium = quota === 'TATKAL' ? Math.min(400 * passengerCount, Math.round(baseFare * 0.3)) : 0;

  const taxableBase = baseFare + reservationFee + superfastFee + tatkalPremium;
  const gst = isAcClass(classCode) ? Math.round((taxableBase * config.payments.gstPercent) / 100) : 0;

  const convenienceFee = isAcClass(classCode)
    ? config.payments.convenienceFee.AC
    : config.payments.convenienceFee.SL;

  return {
    baseFare,
    reservationFee,
    superfastFee: superfastFee + tatkalPremium,
    gst,
    convenienceFee,
    totalFare: taxableBase + gst + convenienceFee,
    currency: 'INR',
    perPassenger,
  };
}

/** Refund policy used by the demo cancellation flow. */
export function computeRefund(input: {
  totalFare: number;
  convenienceFee: number;
  hoursToDeparture: number;
  status: string;
}): { amount: number; percent: number; note: string } {
  const { totalFare, convenienceFee, hoursToDeparture, status } = input;
  const refundable = Math.max(0, totalFare - convenienceFee);

  if (status === 'WAITLIST') {
    return { amount: refundable, percent: 100, note: 'Full refund of fare for a waitlisted ticket (convenience fee is non-refundable).' };
  }
  if (hoursToDeparture > 48) {
    return { amount: Math.round(refundable * 0.9), percent: 90, note: 'Cancelled more than 48h before departure: 90% of fare refunded, ₹60 clerkage per passenger deducted.' };
  }
  if (hoursToDeparture > 12) {
    return { amount: Math.round(refundable * 0.75), percent: 75, note: 'Cancelled 12–48h before departure: 75% of fare refunded.' };
  }
  if (hoursToDeparture > 4) {
    return { amount: Math.round(refundable * 0.5), percent: 50, note: 'Cancelled 4–12h before departure: 50% of fare refunded.' };
  }
  return { amount: 0, percent: 0, note: 'No refund: cancellation window closed (under 4 hours to departure).' };
}
