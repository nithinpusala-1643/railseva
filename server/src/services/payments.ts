import crypto from 'node:crypto';
import { config } from '../config';
import type { Repository } from '../repo/types';
import type { Booking, PaymentMethod, PaymentRecord } from '../types';
import { hmacSha256, newId } from '../lib/utils';

export interface PaymentOrder {
  orderId: string;
  bookingId: string;
  amount: number;
  currency: string;
  provider: 'simulated' | 'razorpay-test';
  /** Public key for the browser checkout (never the secret). */
  keyId: string | null;
  receipt: string;
  demo: boolean;
  notes: string;
}

const methods: PaymentMethod[] = ['UPI', 'CARD', 'NETBANKING', 'WALLET'];
export const isPaymentMethod = (m: string): m is PaymentMethod => methods.includes(m as PaymentMethod);

/**
 * Creates a payment order for a booking.
 *
 * `simulated` (default) needs no credentials and never touches a network.
 * `razorpay-test` calls the Razorpay Orders API with test keys from env and
 * returns only the public key id to the browser. Card data is never seen,
 * stored or forwarded by RailSeva in either mode.
 */
export async function createOrder(
  repo: Repository,
  booking: Booking,
  method: PaymentMethod,
): Promise<{ order: PaymentOrder; payment: PaymentRecord }> {
  const existing = (await repo.listPayments()).find(
    (p) => p.bookingId === booking.id && p.status === 'PENDING',
  );

  let orderId = existing?.orderId ?? `order_${newId('')}`;
  const provider = config.payments.provider;

  if (provider === 'razorpay-test') {
    if (!config.payments.razorpayKeyId || !config.payments.razorpayKeySecret) {
      throw new Error('RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured');
    }
    const auth = Buffer.from(`${config.payments.razorpayKeyId}:${config.payments.razorpayKeySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: booking.fare.totalFare * 100, // paise
        currency: 'INR',
        receipt: booking.id.slice(0, 40),
        notes: { pnr: booking.pnr, train: booking.trainNumber },
      }),
    });
    if (!response.ok) throw new Error(`Razorpay order failed (${response.status})`);
    const data = (await response.json()) as { id: string };
    orderId = data.id;
  }

  const payment: PaymentRecord = existing
    ? { ...existing, method }
    : {
        id: newId('pay-'),
        bookingId: booking.id,
        orderId,
        provider,
        method,
        amount: booking.fare.totalFare,
        currency: 'INR',
        status: 'PENDING',
        providerPaymentId: null,
        signatureVerified: false,
        createdAt: new Date().toISOString(),
      };

  const saved = existing ? (await repo.updatePayment(existing.id, { method })) ?? payment : await repo.createPayment(payment);

  return {
    order: {
      orderId,
      bookingId: booking.id,
      amount: booking.fare.totalFare,
      currency: 'INR',
      provider,
      keyId: provider === 'razorpay-test' ? config.payments.razorpayKeyId : null,
      receipt: booking.id,
      demo: provider === 'simulated',
      notes: provider === 'simulated'
        ? 'Simulated payment — no money moves and no card details are collected.'
        : 'Razorpay TEST mode — use test cards only.',
    },
    payment: saved,
  };
}

export interface VerifyInput {
  orderId: string;
  providerPaymentId?: string;
  signature?: string;
  simulate?: 'success' | 'failure';
}

/**
 * Verifies a payment. For Razorpay the HMAC signature is checked exactly as the
 * real integration does; for the simulated provider the outcome comes from
 * `simulate` (default success) so the failure path is demonstrable.
 */
export async function verifyPayment(
  repo: Repository,
  input: VerifyInput,
): Promise<{ payment: PaymentRecord; success: boolean; message: string }> {
  const payment = await repo.getPaymentByOrderId(input.orderId);
  if (!payment) throw new Error('Payment order not found');
  if (payment.status === 'PAID') {
    return { payment, success: true, message: 'Payment already captured.' };
  }

  if (payment.provider === 'razorpay-test') {
    if (!input.providerPaymentId || !input.signature) {
      const failed = (await repo.updatePayment(payment.id, { status: 'FAILED' })) ?? payment;
      return { payment: failed, success: false, message: 'Missing Razorpay signature — payment not captured.' };
    }
    const expected = hmacSha256(`${input.orderId}|${input.providerPaymentId}`, config.payments.razorpayKeySecret);
    const valid = safeEqual(expected, input.signature);
    if (!valid) {
      const failed = (await repo.updatePayment(payment.id, { status: 'FAILED' })) ?? payment;
      return { payment: failed, success: false, message: 'Signature verification failed — payment rejected.' };
    }
    const paid = (await repo.updatePayment(payment.id, {
      status: 'PAID',
      providerPaymentId: input.providerPaymentId,
      signatureVerified: true,
    })) ?? payment;
    return { payment: paid, success: true, message: 'Payment captured.' };
  }

  // Simulated provider
  if (input.simulate === 'failure') {
    const failed = (await repo.updatePayment(payment.id, { status: 'FAILED' })) ?? payment;
    return { payment: failed, success: false, message: 'Payment declined by the simulated gateway. You can retry.' };
  }
  const paid = (await repo.updatePayment(payment.id, {
    status: 'PAID',
    providerPaymentId: `sim_${newId('')}`,
    signatureVerified: true,
  })) ?? payment;
  return { payment: paid, success: true, message: 'Simulated payment captured.' };
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
