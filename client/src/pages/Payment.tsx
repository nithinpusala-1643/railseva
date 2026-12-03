import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft, Building2, CheckCircle2, CreditCard, Landmark, Loader2, Lock, ShieldCheck, Smartphone, Wallet, XCircle,
} from 'lucide-react';
import { Badge, Button, Card, CardTitle } from '../components/ui';
import { useBooking } from '../context/BookingContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import { inr, prettyDate } from '../lib/format';
import type { Booking, Order, PaymentMethod } from '../types';

const METHODS: Array<{ id: PaymentMethod; label: string; icon: typeof Smartphone; note: string }> = [
  { id: 'UPI', label: 'UPI', icon: Smartphone, note: 'GPay, PhonePe, Paytm and any UPI app' },
  { id: 'CARD', label: 'Debit / Credit card', icon: CreditCard, note: 'Visa, Mastercard, RuPay' },
  { id: 'NETBANKING', label: 'Net banking', icon: Landmark, note: 'All major Indian banks' },
  { id: 'WALLET', label: 'Wallet', icon: Wallet, note: 'Paytm, Amazon Pay, Mobikwik' },
];

const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank', 'Punjab National Bank'];
const WALLETS = ['Paytm', 'Amazon Pay', 'Mobikwik', 'Freecharge'];

type Stage = 'idle' | 'creating' | 'gateway' | 'verifying' | 'success' | 'failed';

export default function Payment() {
  const navigate = useNavigate();
  const { booking, setBooking } = useBooking();
  const toast = useToast();

  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('');
  const [bank, setBank] = useState(BANKS[0]!);
  const [wallet, setWallet] = useState(WALLETS[0]!);
  const [stage, setStage] = useState<Stage>('idle');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!booking) navigate('/bookings', { replace: true });
  }, [booking, navigate]);

  if (!booking) return null;

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (method === 'UPI' && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim()))
      next.upi = 'Enter a valid UPI ID, for example name@bank';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const pay = async () => {
    if (!validate()) return;
    setStage('creating');
    setMessage('');
    try {
      const created = await api.post<{ order: Order }>('/payments/create', {
        bookingId: booking.id,
        method,
      });
      setOrder(created.order);
      setStage('gateway');
      await new Promise((r) => setTimeout(r, 700));
      setStage('verifying');

      const verified = await api.post<{ success: boolean; booking: Booking; payment: unknown }>('/payments/verify', {
        orderId: created.order.orderId,
        simulate: simulateFailure ? 'failure' : 'success',
      });
      await new Promise((r) => setTimeout(r, 450));

      if (verified.success) {
        setBooking(verified.booking);
        setStage('success');
        toast.success('Payment successful', 'Your ticket is confirmed.');
        setTimeout(() => navigate(`/booking/confirmation/${verified.booking.id}`), 900);
      } else {
        setStage('failed');
        setMessage('The simulated gateway declined this payment.');
      }
    } catch (err) {
      const apiMessage = err instanceof ApiError ? err.message : 'Payment could not be completed.';
      setStage('failed');
      setMessage(apiMessage);
      toast.error('Payment failed', apiMessage);
    }
  };

  const busy = stage === 'creating' || stage === 'gateway' || stage === 'verifying';

  return (
    <div className="container-page py-8">
      <Link to="/booking/review" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to review
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <CardTitle subtitle="Choose how you would like to pay">Payment method</CardTitle>
              <Badge tone="amber">Demo gateway</Badge>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  disabled={busy}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                    method === m.id
                      ? 'border-navy-800 bg-navy-50/60 ring-1 ring-navy-800 dark:border-saffron-500 dark:bg-saffron-500/5 dark:ring-saffron-500'
                      : 'border-slate-200 hover:border-navy-300 dark:border-white/10 dark:hover:border-white/25'
                  }`}
                  aria-pressed={method === m.id}
                >
                  <m.icon className="mt-0.5 h-5 w-5 shrink-0 text-navy-700 dark:text-saffron-400" aria-hidden />
                  <span>
                    <span className="block text-sm font-bold">{m.label}</span>
                    <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">{m.note}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 p-4 dark:border-white/10">
              {method === 'UPI' ? (
                <div>
                  <label className="label" htmlFor="upi-id">UPI ID</label>
                  <input
                    id="upi-id"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okhdfcbank"
                    className={`input ${errors.upi ? 'input-error' : ''}`}
                    disabled={busy}
                  />
                  {errors.upi ? <p className="error-text">{errors.upi}</p> : null}
                  <p className="hint-text">
                    Demo only — the UPI ID is validated in the browser and never sent to the server.
                  </p>
                </div>
              ) : null}

              {method === 'CARD' ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 rounded-lg bg-navy-50 p-3 text-xs leading-relaxed text-navy-800 dark:bg-white/5 dark:text-slate-300">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    RailSeva never asks for your card number, expiry or CVV. In production the provider's hosted
                    checkout collects them directly; this demo uses the test instrument below.
                  </div>
                  <div className="rounded-lg border border-dashed border-slate-300 p-3 font-mono text-sm dark:border-white/20">
                    Test card · **** **** **** 4242 · 12/34 · CVV not required
                  </div>
                </div>
              ) : null}

              {method === 'NETBANKING' ? (
                <div>
                  <label className="label" htmlFor="bank">Select your bank</label>
                  <select id="bank" value={bank} onChange={(e) => setBank(e.target.value)} className="input" disabled={busy}>
                    {BANKS.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                  <p className="hint-text">You would be redirected to {bank}'s secure page in production.</p>
                </div>
              ) : null}

              {method === 'WALLET' ? (
                <div>
                  <label className="label" htmlFor="wallet">Select a wallet</label>
                  <select id="wallet" value={wallet} onChange={(e) => setWallet(e.target.value)} className="input" disabled={busy}>
                    {WALLETS.map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                  <p className="hint-text">Wallets are shown for completeness; the demo charges the simulated gateway.</p>
                </div>
              ) : null}
            </div>

            <label className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-amber-600"
              />
              <span>
                <strong className="font-bold">Demo control:</strong> force the gateway to decline this payment so you can
                see the failure path. Leave unchecked for a successful payment.
              </span>
            </label>
          </Card>

          <Card>
            <CardTitle subtitle="Every line of the fare, before you pay">Fare breakdown</CardTitle>
            <dl className="space-y-2 text-sm">
              {[
                ['Base fare', booking.fare.baseFare],
                ['Reservation charge', booking.fare.reservationFee],
                ['Superfast / premium surcharge', booking.fare.superfastFee],
                ['GST', booking.fare.gst],
                ['Convenience fee', booking.fare.convenienceFee],
              ].map(([label, value]) => (
                <div key={String(label)} className="flex justify-between gap-4">
                  <dt className="text-slate-600 dark:text-slate-300">{label}</dt>
                  <dd className="font-mono font-semibold">{inr(Number(value))}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-slate-300 pt-3 dark:border-white/15">
              <span className="text-sm font-bold uppercase tracking-wide">Total payable</span>
              <span className="font-mono text-xl font-extrabold">{inr(booking.fare.totalFare)}</span>
            </div>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="lg:sticky lg:top-24">
            <CardTitle>Order summary</CardTitle>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">PNR</span>
                <span className="font-mono font-bold">{booking.pnr}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Train</span>
                <span className="text-right font-semibold">{booking.trainNumber} {booking.trainName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Date</span>
                <span className="text-right font-semibold">{prettyDate(booking.journeyDate)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Passengers</span>
                <span className="text-right font-semibold">{booking.passengers.length}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Class</span>
                <span className="text-right font-semibold">{booking.classCode}</span>
              </div>
            </div>
            <Button variant="accent" size="lg" fullWidth className="mt-5" onClick={pay} loading={busy} disabled={busy}>
              <Lock className="h-4 w-4" aria-hidden /> Pay {inr(booking.fare.totalFare)}
            </Button>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <Building2 className="h-3 w-3" aria-hidden /> Simulated gateway · no money moves
            </p>
          </Card>
        </aside>
      </div>

      {/* Processing overlay */}
      <AnimatePresence>
        {stage !== 'idle' && stage !== 'failed' ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-lift dark:bg-navy-900"
            >
              {stage === 'success' ? (
                <>
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" aria-hidden />
                  <h2 className="mt-3 font-display text-lg font-bold">Payment successful</h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Taking you to your ticket…</p>
                </>
              ) : (
                <>
                  <Loader2 className="mx-auto h-10 w-10 animate-spin text-navy-700 dark:text-saffron-400" aria-hidden />
                  <h2 className="mt-3 font-display text-lg font-bold">
                    {stage === 'creating' ? 'Creating a secure order…' : stage === 'gateway' ? 'Contacting the gateway…' : 'Verifying payment…'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {order ? `Order ${order.orderId.slice(0, 18)}…` : 'Please keep this window open.'}
                  </p>
                </>
              )}
              <ol className="mt-5 space-y-2 text-left text-xs">
                {[
                  { key: 'creating', label: 'Order created' },
                  { key: 'gateway', label: 'Gateway authorisation' },
                  { key: 'verifying', label: 'Server-side verification' },
                ].map((s) => {
                  const order2 = ['creating', 'gateway', 'verifying', 'success'];
                  const done = order2.indexOf(stage) > order2.indexOf(s.key) || stage === 'success';
                  const active = stage === s.key;
                  return (
                    <li key={s.key} className="flex items-center gap-2">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden />
                      ) : active ? (
                        <Loader2 className="h-4 w-4 animate-spin text-navy-600 dark:text-saffron-400" aria-hidden />
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-slate-300 dark:border-white/20" aria-hidden />
                      )}
                      <span className={done || active ? 'font-semibold' : 'text-slate-400'}>{s.label}</span>
                    </li>
                  );
                })}
              </ol>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {stage === 'failed' ? (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-lift dark:bg-navy-900">
            <XCircle className="mx-auto h-12 w-12 text-red-500" aria-hidden />
            <h2 className="mt-3 font-display text-lg font-bold">Payment failed</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{message}</p>
            <p className="mt-2 text-xs text-slate-400">Your booking is still held. Nothing has been charged.</p>
            <div className="mt-5 flex gap-2">
              <Button variant="outline" fullWidth onClick={() => navigate('/bookings')}>
                My bookings
              </Button>
              <Button fullWidth onClick={() => { setStage('idle'); setSimulateFailure(false); }}>
                Try again
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
