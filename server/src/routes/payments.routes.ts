import { Router } from 'express';
import { z } from 'zod';
import { getRepository } from '../repo';
import { ApiError, asyncHandler } from '../middleware/errors';
import { requireAuth } from '../middleware/auth';
import { paymentLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import { createOrder, isPaymentMethod, verifyPayment } from '../services/payments';
import { audit } from '../services/audit';
import { notify, sendEmail, sendSms } from '../services/notifications';
import { config } from '../config';

export const paymentsRouter = Router();

const createSchema = z.object({
  bookingId: z.string().min(1),
  method: z.string().refine(isPaymentMethod, 'Choose a payment method'),
});

const verifySchema = z.object({
  orderId: z.string().min(1),
  providerPaymentId: z.string().optional(),
  signature: z.string().optional(),
  simulate: z.enum(['success', 'failure']).optional(),
});

/** POST /api/payments/create */
paymentsRouter.post(
  '/create',
  requireAuth,
  paymentLimiter,
  validateBody(createSchema),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const { bookingId, method } = req.body as z.infer<typeof createSchema>;
    const booking = await repo.getBookingById(bookingId);
    if (!booking) throw ApiError.notFound('Booking not found');
    if (booking.userId !== req.user!.id) throw ApiError.forbidden('This booking belongs to another account');
    if (booking.status === 'CANCELLED') throw ApiError.conflict('This booking has been cancelled');
    if (booking.payment?.status === 'PAID') throw ApiError.conflict('This booking is already paid');

    try {
      const { order, payment } = await createOrder(repo, booking, method);
      await audit(repo, req, 'payment.order.create', 'Payment', payment.id, {
        orderId: order.orderId, amount: order.amount, provider: order.provider,
      });
      res.status(201).json({ order, payment });
    } catch (err) {
      throw new ApiError(502, `Could not start the payment: ${(err as Error).message}`, 'PAYMENT_PROVIDER_ERROR');
    }
  }),
);

/** POST /api/payments/verify */
paymentsRouter.post(
  '/verify',
  requireAuth,
  paymentLimiter,
  validateBody(verifySchema),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const input = req.body as z.infer<typeof verifySchema>;
    const result = await verifyPayment(repo, input);
    const booking = await repo.getBookingById(result.payment.bookingId);
    if (!booking) throw ApiError.notFound('Booking not found');
    if (booking.userId !== req.user!.id) throw ApiError.forbidden('This booking belongs to another account');

    if (!result.success) {
      await audit(repo, req, 'payment.failed', 'Payment', result.payment.id, { orderId: input.orderId });
      res.status(402).json({ success: false, payment: result.payment, message: result.message });
      return;
    }

    await notify(
      repo,
      booking.userId,
      `Payment received — ₹${booking.fare.totalFare.toLocaleString('en-IN')}`,
      `PNR ${booking.pnr} for ${booking.trainNumber} ${booking.trainName} on ${booking.journeyDate}.`,
      'PAYMENT',
    );
    await sendEmail(
      booking.contactEmail,
      `RailSeva: booking confirmed — PNR ${booking.pnr}`,
      `Your demo ticket is confirmed.\n\nTrain: ${booking.trainNumber} ${booking.trainName}\nJourney: ${booking.journeyDate}\nFrom: ${booking.fromName} (${booking.departure})\nTo: ${booking.toName} (${booking.arrival})\nClass: ${booking.classCode} ${booking.className}\nPassengers: ${booking.passengers.map((p) => `${p.name} (${p.coach ?? '-'}/${p.berth ?? '-'})`).join(', ')}\nPaid: ₹${booking.fare.totalFare}\n\nDEMO TICKET — RailSeva is not affiliated with IRCTC and this is not valid for travel.`,
    );
    await sendSms(
      booking.contactPhone,
      `RailSeva: booking confirmed. PNR ${booking.pnr}, ${booking.trainNumber} on ${booking.journeyDate}. (Demo ticket)`,
    );
    await audit(repo, req, 'payment.success', 'Payment', result.payment.id, {
      orderId: input.orderId, amount: result.payment.amount, bookingId: booking.id,
    });

    const fresh = await repo.getBookingById(booking.id);
    res.json({
      success: true,
      payment: result.payment,
      booking: fresh ?? booking,
      message: result.message,
      receiptNote: config.payments.provider === 'simulated'
        ? 'Simulated payment — no money was charged and no card details were stored.'
        : 'Razorpay test mode — no real money was charged.',
    });
  }),
);

/** GET /api/payments/config — safe, public payment configuration for the UI */
paymentsRouter.get('/config', (_req, res) => {
  res.json({
    provider: config.payments.provider,
    keyId: config.payments.provider === 'razorpay-test' ? config.payments.razorpayKeyId : null,
    methods: ['UPI', 'CARD', 'NETBANKING', 'WALLET'],
    gstPercent: config.payments.gstPercent,
    convenienceFee: config.payments.convenienceFee,
    demo: config.payments.provider === 'simulated',
    note: 'RailSeva never stores card numbers, CVV or UPI PINs.',
  });
});
