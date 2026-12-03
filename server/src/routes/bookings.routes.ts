import { Router } from 'express';
import { z } from 'zod';
import { getRepository } from '../repo';
import { ApiError, asyncHandler } from '../middleware/errors';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { audit } from '../services/audit';
import { notify, sendEmail, sendSms } from '../services/notifications';
import { classAvailability, allocateBerths, trainRunsOn } from '../services/availability';
import { computeFare, computeRefund } from '../services/fare';
import { generatePnr } from '../services/pnr';
import { getRailwayProvider } from '../services/provider';
import { addDaysIso, daysBetweenIso, isValidIsoDate, newId, timeToMinutes, todayIso } from '../lib/utils';
import type { Booking, BookingStatus, ClassCode, Quota } from '../types';

export const bookingsRouter = Router();

const passengerSchema = z.object({
  name: z.string().trim().min(2, 'Passenger name is required').max(60),
  age: z.coerce.number().int().min(1, 'Age must be at least 1').max(120, 'Enter a valid age'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  berthPreference: z
    .enum(['LOWER', 'MIDDLE', 'UPPER', 'SIDE_LOWER', 'SIDE_UPPER', 'NO_PREFERENCE'])
    .default('NO_PREFERENCE'),
  nationality: z.string().trim().min(2).max(40).default('Indian'),
  seniorCitizen: z.boolean().default(false),
});

const createBookingSchema = z.object({
  trainId: z.string().min(1),
  journeyDate: z.string().refine(isValidIsoDate, 'Use a valid journey date'),
  fromCode: z.string().trim().toUpperCase().min(2),
  toCode: z.string().trim().toUpperCase().min(2),
  classCode: z.enum(['1A', '2A', '3A', 'SL', 'CC', 'EC', '2S']),
  quota: z.enum(['GENERAL', 'LADIES', 'SENIOR_CITIZEN', 'TATKAL', 'DIVYAANG']).default('GENERAL'),
  boardingPoint: z.string().trim().max(80).optional(),
  passengers: z.array(passengerSchema).min(1, 'Add at least one passenger').max(6, 'A maximum of 6 passengers can be booked at once'),
  contact: z.object({
    name: z.string().trim().min(2, 'Contact name is required').max(60),
    email: z.string().trim().toLowerCase().email('Enter a valid contact email'),
    phone: z.string().trim().regex(/^[0-9+\-\s]{10,15}$/, 'Enter a valid 10-digit mobile number'),
  }),
});

/** GET /api/bookings — the signed-in user's bookings */
bookingsRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const bookings = await repo.listBookingsByUser(req.user!.id);
    res.json({ count: bookings.length, bookings });
  }),
);

/** GET /api/bookings/:id */
bookingsRouter.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const booking = await repo.getBookingById(req.params.id);
    if (!booking) throw ApiError.notFound('Booking not found');
    if (booking.userId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw ApiError.forbidden('This booking belongs to another account');
    }
    res.json({ booking });
  }),
);

/** POST /api/bookings — reserve seats and create a pending payment order */
bookingsRouter.post(
  '/',
  requireAuth,
  validateBody(createBookingSchema),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const input = req.body as z.infer<typeof createBookingSchema>;
    const provider = getRailwayProvider();

    const train = await provider.getTrain(input.trainId);
    if (!train) throw ApiError.notFound('Train not found');
    if (input.fromCode === input.toCode) throw ApiError.badRequest('Source and destination must be different');

    const fromIndex = train.stops.findIndex((s) => s.stationCode === input.fromCode);
    const toIndex = train.stops.findIndex((s) => s.stationCode === input.toCode);
    if (fromIndex < 0 || toIndex < 0) throw ApiError.badRequest('This train does not serve the selected stations');
    if (toIndex <= fromIndex) throw ApiError.badRequest('Destination must come after the boarding station on this train');

    if (daysBetweenIso(todayIso(), input.journeyDate) < 0) {
      throw ApiError.badRequest('The journey date has already passed');
    }
    if (daysBetweenIso(todayIso(), input.journeyDate) > 120) {
      throw ApiError.badRequest('Bookings open 120 days in advance');
    }
    if (!trainRunsOn(train, input.journeyDate)) {
      throw ApiError.badRequest(`Train ${train.number} does not run on ${input.journeyDate}`);
    }
    if (input.quota === 'TATKAL' && daysBetweenIso(todayIso(), input.journeyDate) > 1) {
      throw ApiError.badRequest('Tatkal booking opens only one day before departure');
    }
    if (input.quota === 'LADIES' && input.passengers.some((p) => p.gender !== 'FEMALE')) {
      throw ApiError.badRequest('The ladies quota is only for female passengers');
    }
    if (input.quota === 'SENIOR_CITIZEN' && input.passengers.some((p) => p.age < 58)) {
      throw ApiError.badRequest('The senior citizen quota needs every passenger to be 58 or older');
    }

    const fromStop = train.stops[fromIndex]!;
    const toStop = train.stops[toIndex]!;
    const trainClass = train.classes.find((c) => c.code === input.classCode);
    if (!trainClass) throw ApiError.badRequest(`Train ${train.number} has no ${input.classCode} coach`);

    const availability = classAvailability(train, input.journeyDate, input.classCode as ClassCode, input.quota as Quota);
    if (availability.status === 'NOT_AVAILABLE') {
      throw ApiError.conflict('No seats are released for this class and date. Try another class or date.');
    }

    const count = input.passengers.length;
    const status: BookingStatus =
      availability.availableSeats >= count ? 'CONFIRMED' : availability.status === 'RAC' ? 'RAC' : 'WAITLIST';

    const fare = computeFare({
      train,
      classCode: input.classCode as ClassCode,
      fromStop,
      toStop,
      passengerCount: count,
      quota: input.quota as Quota,
    });

    const id = newId('bkg-');
    const seats = allocateBerths(train, input.classCode as ClassCode, `${id}-${Date.now()}`, count, status);
    const durationMin = (toStop.day - fromStop.day) * 1440
      + timeToMinutes(toStop.arrival ?? '00:00') - timeToMinutes(fromStop.departure ?? '00:00');

    const booking: Booking = {
      id,
      pnr: generatePnr(`${id}|${req.user!.id}|${Date.now()}`),
      userId: req.user!.id,
      trainId: train.id,
      trainNumber: train.number,
      trainName: train.name,
      trainType: train.type,
      journeyDate: input.journeyDate,
      fromCode: fromStop.stationCode,
      toCode: toStop.stationCode,
      fromName: fromStop.stationName,
      toName: toStop.stationName,
      departure: fromStop.departure,
      arrival: toStop.arrival,
      durationMin,
      distanceKm: toStop.distanceKm - fromStop.distanceKm,
      classCode: input.classCode as ClassCode,
      className: trainClass.name,
      quota: input.quota as Quota,
      status,
      coach: status === 'CONFIRMED' ? seats[0]?.coach ?? null : status === 'RAC' ? 'RAC' : null,
      boardingPoint: input.boardingPoint || fromStop.stationName,
      passengers: input.passengers.map((p, i) => ({
        ...p,
        seniorCitizen: p.seniorCitizen || p.age >= 60,
        status,
        coach: seats[i]?.coach ?? null,
        berth: seats[i]?.berth ?? null,
        berthType: seats[i]?.berthType ?? null,
      })),
      fare,
      contactName: input.contact.name,
      contactEmail: input.contact.email,
      contactPhone: input.contact.phone,
      chartPrepared: false,
      refundAmount: 0,
      cancelledAt: null,
      createdAt: new Date().toISOString(),
    };

    await repo.createBooking(booking);
    await notify(
      repo,
      req.user!.id,
      `Booking created — ${train.number} ${train.name}`,
      `${booking.passengers.length} passenger(s), ${booking.classCode}, ${booking.journeyDate}. Complete payment to confirm your ticket.`,
      'BOOKING',
    );
    await audit(repo, req, 'booking.create', 'Booking', booking.id, {
      pnr: booking.pnr, train: train.number, status, amount: fare.totalFare,
    });

    res.status(201).json({
      booking,
      demo: provider.isDemo,
      message: provider.isDemo
        ? 'Demo booking created. No real ticket has been issued — complete the simulated payment to see the confirmation flow.'
        : 'Booking created. Complete payment to confirm.',
    });
  }),
);

/** POST /api/bookings/:id/cancel */
bookingsRouter.post(
  '/:id/cancel',
  requireAuth,
  validateBody(z.object({ reason: z.string().trim().max(200).optional() })),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const booking = await repo.getBookingById(req.params.id);
    if (!booking) throw ApiError.notFound('Booking not found');
    if (booking.userId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw ApiError.forbidden('This booking belongs to another account');
    }
    if (booking.status === 'CANCELLED') throw ApiError.conflict('This ticket is already cancelled');
    if (booking.status === 'COMPLETED') throw ApiError.conflict('This journey is already complete and cannot be cancelled');

    const departureDateTime = Date.parse(`${booking.journeyDate}T${booking.departure ?? '23:59'}:00+05:30`);
    const hoursToDeparture = (departureDateTime - Date.now()) / 3_600_000;
    const refund = computeRefund({
      totalFare: booking.fare.totalFare,
      convenienceFee: booking.fare.convenienceFee,
      hoursToDeparture,
      status: booking.status,
    });

    const cancelledAt = new Date().toISOString();
    const updated = await repo.updateBooking(booking.id, {
      status: 'CANCELLED',
      cancelledAt,
      refundAmount: refund.amount,
      coach: null,
      passengers: booking.passengers.map((p) => ({
        ...p, status: 'CANCELLED', coach: null, berth: null, berthType: null,
      })),
    });

    const payment = booking.payment ?? (await repo.listPayments()).find((p) => p.bookingId === booking.id) ?? null;
    if (payment && refund.amount > 0) {
      await repo.createRefund({
        id: newId('ref-'),
        bookingId: booking.id,
        paymentId: payment.id,
        amount: refund.amount,
        status: 'PROCESSED',
        reason: (req.body as { reason?: string }).reason || 'User cancelled the ticket',
        processedAt: cancelledAt,
        createdAt: cancelledAt,
      });
      await repo.updatePayment(payment.id, { status: 'REFUNDED' });
    }

    await notify(
      repo,
      booking.userId,
      `Ticket cancelled — PNR ${booking.pnr}`,
      `₹${refund.amount.toLocaleString('en-IN')} will be refunded to the original payment method. ${refund.note}`,
      'REFUND',
    );
    await sendEmail(
      booking.contactEmail,
      `RailSeva: ticket cancelled (PNR ${booking.pnr})`,
      `Your booking for ${booking.trainNumber} ${booking.trainName} on ${booking.journeyDate} has been cancelled.\nRefund: ₹${refund.amount}\n${refund.note}`,
    );
    await sendSms(
      booking.contactPhone,
      `RailSeva: PNR ${booking.pnr} cancelled. Refund Rs.${refund.amount} (demo).`,
    );
    await audit(repo, req, 'booking.cancel', 'Booking', booking.id, { refund: refund.amount, percent: refund.percent });

    res.json({
      booking: updated,
      refund: { ...refund, currency: 'INR' },
      message: refund.amount > 0
        ? `Ticket cancelled. ₹${refund.amount.toLocaleString('en-IN')} will be credited (demo refund).`
        : 'Ticket cancelled. No refund is due under the cancellation policy.',
    });
  }),
);

/** POST /api/bookings/:id/email — email the ticket again */
bookingsRouter.post(
  '/:id/email',
  requireAuth,
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const booking = await repo.getBookingById(req.params.id);
    if (!booking) throw ApiError.notFound('Booking not found');
    if (booking.userId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw ApiError.forbidden('This booking belongs to another account');
    }
    const result = await sendEmail(
      booking.contactEmail,
      `RailSeva ticket — PNR ${booking.pnr}`,
      `Train: ${booking.trainNumber} ${booking.trainName}\nDate: ${booking.journeyDate}\nFrom: ${booking.fromName}\nTo: ${booking.toName}\nClass: ${booking.classCode} (${booking.className})\nPassengers: ${booking.passengers.map((p) => `${p.name} (${p.age}${p.gender[0]})`).join(', ')}\nTotal: ₹${booking.fare.totalFare}\n\nDEMO TICKET — not valid for travel.`,
    );
    await audit(repo, req, 'booking.email', 'Booking', booking.id);
    res.json({ success: result.delivered, channel: 'email', message: result.delivered ? `Ticket sent to ${booking.contactEmail}.` : result.error });
  }),
);

export const bookingHelpers = { addDaysIso };
