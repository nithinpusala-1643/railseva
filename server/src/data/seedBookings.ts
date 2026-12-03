import type { Booking, BookingPassenger, PaymentRecord, RefundRecord } from '../types';
import { TRAIN_BY_NUMBER } from './trains';
import { computeFare } from '../services/fare';
import { allocateBerths } from '../services/availability';
import { addDaysIso, todayIso } from '../lib/utils';

const passenger = (
  name: string, age: number, gender: 'MALE' | 'FEMALE',
  berthPreference: BookingPassenger['berthPreference'],
): BookingPassenger => ({
  name, age, gender, berthPreference,
  nationality: 'Indian',
  seniorCitizen: age >= 60,
  status: 'CONFIRMED',
  coach: null, berth: null, berthType: null,
});

/** Builds one seeded booking + its payment (and refund when cancelled). */
export function buildSeedBooking(opts: {
  id: string;
  pnr: string;
  userId: string;
  trainNumber: string;
  fromCode: string;
  toCode: string;
  journeyDate: string;
  classCode: '1A' | '2A' | '3A' | 'SL' | 'CC' | 'EC' | '2S';
  passengers: BookingPassenger[];
  status: Booking['status'];
  createdAt: string;
  contact: { name: string; email: string; phone: string };
}): { booking: Booking; payment: PaymentRecord; refund?: RefundRecord } {
  const train = TRAIN_BY_NUMBER[opts.trainNumber]!;
  const fromStop = train.stops.find((s) => s.stationCode === opts.fromCode) ?? train.stops[0];
  const toStop = train.stops.find((s) => s.stationCode === opts.toCode) ?? train.stops[train.stops.length - 1];
  const trainClass = train.classes.find((c) => c.code === opts.classCode)!;
  const fare = computeFare({
    train, classCode: opts.classCode, fromStop, toStop,
    passengerCount: opts.passengers.length, quota: 'GENERAL',
  });
  const seats = allocateBerths(train, opts.classCode, `${opts.id}-seed`, opts.passengers.length, opts.status);
  const passengers = opts.passengers.map((p, i) => ({
    ...p,
    status: (opts.status === 'CANCELLED' ? 'CANCELLED' : opts.status) as BookingPassenger['status'],
    coach: opts.status === 'CANCELLED' ? null : seats[i]?.coach ?? null,
    berth: opts.status === 'CANCELLED' ? null : seats[i]?.berth ?? null,
    berthType: opts.status === 'CANCELLED' ? null : seats[i]?.berthType ?? null,
  }));

  const booking: Booking = {
    id: opts.id,
    pnr: opts.pnr,
    userId: opts.userId,
    trainId: train.id,
    trainNumber: train.number,
    trainName: train.name,
    trainType: train.type,
    journeyDate: opts.journeyDate,
    fromCode: fromStop.stationCode,
    toCode: toStop.stationCode,
    fromName: fromStop.stationName,
    toName: toStop.stationName,
    departure: fromStop.departure,
    arrival: toStop.arrival,
    durationMin:
      (toStop.day - fromStop.day) * 1440 +
      (toStop.arrival ? Number(toStop.arrival.slice(0, 2)) * 60 + Number(toStop.arrival.slice(3, 5)) : 0) -
      (fromStop.departure ? Number(fromStop.departure.slice(0, 2)) * 60 + Number(fromStop.departure.slice(3, 5)) : 0),
    distanceKm: toStop.distanceKm - fromStop.distanceKm,
    classCode: opts.classCode,
    className: trainClass.name,
    quota: 'GENERAL',
    status: opts.status,
    coach: opts.status === 'CANCELLED' ? null : seats[0]?.coach ?? null,
    boardingPoint: fromStop.stationName,
    passengers,
    fare,
    contactName: opts.contact.name,
    contactEmail: opts.contact.email,
    contactPhone: opts.contact.phone,
    chartPrepared: opts.status === 'COMPLETED',
    refundAmount: opts.status === 'CANCELLED' ? Math.round(fare.totalFare * 0.75) : 0,
    cancelledAt: opts.status === 'CANCELLED' ? addDaysIso(todayIso(), -2) + 'T09:20:00.000Z' : null,
    createdAt: opts.createdAt,
  };

  const payment: PaymentRecord = {
    id: `pay-${opts.id}`,
    bookingId: opts.id,
    orderId: `order_seed_${opts.id}`,
    provider: 'simulated',
    method: 'UPI',
    amount: fare.totalFare,
    currency: 'INR',
    status: opts.status === 'CANCELLED' ? 'REFUNDED' : 'PAID',
    providerPaymentId: `sim_seed_${opts.id}`,
    signatureVerified: true,
    createdAt: opts.createdAt,
  };

  const refund: RefundRecord | undefined =
    opts.status === 'CANCELLED'
      ? {
          id: `ref-${opts.id}`,
          bookingId: opts.id,
          paymentId: payment.id,
          amount: booking.refundAmount,
          status: 'PROCESSED',
          reason: 'User cancelled the ticket (demo refund policy)',
          processedAt: addDaysIso(todayIso(), -1) + 'T10:00:00.000Z',
          createdAt: addDaysIso(todayIso(), -2) + 'T09:20:00.000Z',
        }
      : undefined;

  return { booking, payment, refund };
}

export const SEED_PASSENGERS = {
  nitin: passenger('Nithin Pusala', 24, 'MALE', 'LOWER'),
  lakshmi: passenger('Lakshmi Pusala', 52, 'FEMALE', 'MIDDLE'),
  arjun: passenger('Arjun Mehta', 31, 'MALE', 'UPPER'),
  sara: passenger('Sara Khan', 27, 'FEMALE', 'SIDE_LOWER'),
};
