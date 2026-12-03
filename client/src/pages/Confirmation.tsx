import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle, CalendarDays, CheckCircle2, Clock, Copy, Download, Mail, MapPin, Printer, Share2, Ticket, TrainFront, XCircle,
} from 'lucide-react';
import { Badge, Button, Card, CardTitle, FullPageLoader, Modal, StatusBadge } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import { BERTH_LABEL, duration, inr, prettyDate, time12 } from '../lib/format';
import { downloadTicketPdf } from '../lib/pdf';
import type { Booking } from '../types';

export default function Confirmation() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setBooking } = useBooking();
  const toast = useToast();

  const [booking, setLocalBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [refund, setRefund] = useState<{ amount: number; note: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .get<{ booking: Booking }>(`/bookings/${id}`)
      .then((res) => {
        setLocalBooking(res.booking);
        setBooking(res.booking);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load this booking.'))
      .finally(() => setLoading(false));
  }, [id, setBooking]);

  if (loading) return <FullPageLoader label="Fetching your ticket…" />;
  if (error || !booking) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Ticket not found</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>
        <Link to="/bookings" className="btn-primary mt-6">Go to my bookings</Link>
      </div>
    );
  }

  const share = async () => {
    const text = `RailSeva demo ticket — PNR ${booking.pnr}\n${booking.trainNumber} ${booking.trainName}\n${booking.fromName} → ${booking.toName}\n${prettyDate(booking.journeyDate)} · ${booking.classCode}\nThis is a demo and not valid for travel.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `RailSeva PNR ${booking.pnr}`, text });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success('Copied', 'Booking details copied to your clipboard.');
      }
    } catch {
      toast.info('Sharing cancelled');
    }
  };

  const emailTicket = async () => {
    try {
      const res = await api.post<{ message: string; success: boolean }>(`/bookings/${booking.id}/email`);
      if (res.success) toast.success('Ticket emailed', res.message);
      else toast.error('Email not delivered', res.message);
    } catch (err) {
      toast.error('Could not email the ticket', err instanceof ApiError ? err.message : undefined);
    }
  };

  const cancel = async () => {
    setCancelling(true);
    try {
      const res = await api.post<{ booking: Booking; refund: { amount: number; note: string }; message: string }>(
        `/bookings/${booking.id}/cancel`,
        { reason: 'Cancelled by user from the ticket page' },
      );
      setLocalBooking(res.booking);
      setRefund(res.refund);
      setCancelOpen(false);
      toast.success('Ticket cancelled', res.message);
    } catch (err) {
      toast.error('Cancellation failed', err instanceof ApiError ? err.message : undefined);
    } finally {
      setCancelling(false);
    }
  };

  const paid = booking.payment?.status === 'PAID';

  return (
    <div className="container-page py-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mb-6 flex items-start gap-3 rounded-2xl border p-5 ${
          booking.status === 'CANCELLED'
            ? 'border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10'
            : 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
        }`}
      >
        {booking.status === 'CANCELLED' ? (
          <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600 dark:text-red-400" aria-hidden />
        ) : (
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
        )}
        <div>
          <h1 className="font-display text-xl font-extrabold">
            {booking.status === 'CANCELLED' ? 'This ticket has been cancelled' : 'Your ticket is confirmed'}
          </h1>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            {booking.status === 'CANCELLED'
              ? refund
                ? `A demo refund of ${inr(refund.amount)} has been recorded. ${refund.note}`
                : 'A refund has been recorded against the original payment.'
              : paid
                ? 'Payment received. Your demo e-ticket is below — download it or show it at the gate in a real system.'
                : 'Your booking is created but the payment is still pending. Complete it from My Bookings.'}
          </p>
        </div>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Ticket */}
        <Card padded={false} className="print-ticket overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-slate-300 bg-navy-900 p-5 text-white dark:border-white/15">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-saffron-400">
                <TrainFront className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-display text-lg font-extrabold leading-tight">RailSeva</p>
                <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400">Electronic reservation slip</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wide text-slate-400">PNR</p>
              <p className="font-mono text-xl font-extrabold tracking-wider">{booking.pnr}</p>
            </div>
          </div>

          <div className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-display text-lg font-bold">
                  {booking.trainNumber} · {booking.trainName}
                </p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  {booking.classCode} · {booking.className} · {booking.quota.replace('_', ' ').toLowerCase()} quota
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={booking.status} />
                <Badge tone={paid ? 'green' : 'amber'}>{paid ? 'Paid' : 'Payment pending'}</Badge>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 dark:bg-white/5 sm:grid-cols-4">
              <div className="col-span-2 sm:col-span-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">From</p>
                <p className="mt-0.5 font-bold">{booking.fromName}</p>
                <p className="text-xs text-slate-500">
                  {booking.fromCode} · {time12(booking.departure)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-2 sm:text-right">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">To</p>
                <p className="mt-0.5 font-bold">{booking.toName}</p>
                <p className="text-xs text-slate-500">
                  {booking.toCode} · {time12(booking.arrival)}
                </p>
              </div>
              <div className="col-span-2 flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300 sm:col-span-4">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {prettyDate(booking.journeyDate)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden /> {duration(booking.durationMin)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" aria-hidden /> Boarding: {booking.boardingPoint}
                </span>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="table-base min-w-[560px]">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Passenger</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Coach / Berth</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.passengers.map((p, i) => (
                    <tr key={`${p.name}-${i}`}>
                      <td className="text-slate-400">{i + 1}</td>
                      <td className="font-semibold">
                        {p.name}
                        {p.seniorCitizen ? <span className="ml-1.5 text-[10px] font-bold text-saffron-600">SENIOR</span> : null}
                      </td>
                      <td>{p.age}</td>
                      <td>{p.gender.charAt(0)}</td>
                      <td className="font-mono">
                        {p.coach && p.berth ? `${p.coach} / ${p.berth}` : '—'}
                        {p.berthType && p.coach !== 'RAC' && p.coach !== '—' ? (
                          <span className="ml-1 text-[10px] text-slate-400">{BERTH_LABEL[p.berthPreference] ?? p.berthType}</span>
                        ) : null}
                      </td>
                      <td>
                        <Badge tone={p.status === 'CONFIRMED' ? 'green' : p.status === 'RAC' ? 'amber' : 'red'}>{p.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-dashed border-slate-300 pt-4 dark:border-white/15">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <p className="font-bold uppercase tracking-wide">Contact</p>
                <p className="mt-1">{booking.contactName} · {booking.contactPhone}</p>
                <p>{booking.contactEmail}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Total paid</p>
                <p className="font-mono text-xl font-extrabold">{inr(booking.fare.totalFare)}</p>
                {booking.payment ? (
                  <p className="text-[11px] text-slate-500">
                    {booking.payment.method} · {booking.payment.orderId.slice(0, 16)}…
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 bg-amber-50 px-5 py-3 text-[11px] leading-relaxed text-amber-900 dark:border-white/10 dark:bg-amber-500/10 dark:text-amber-200">
            <strong className="font-bold">DEMO TICKET — NOT VALID FOR TRAVEL.</strong> RailSeva is not affiliated with
            IRCTC or Indian Railways. No reservation exists in any railway system and no payment was captured.
          </div>
        </Card>

        {/* Actions */}
        <aside className="space-y-4 no-print">
          <Card>
            <CardTitle>Ticket actions</CardTitle>
            <div className="space-y-2">
              <Button fullWidth onClick={() => downloadTicketPdf(booking)} icon={<Download className="h-4 w-4" aria-hidden />}>
                Download PDF ticket
              </Button>
              <Button fullWidth variant="outline" onClick={() => window.print()} icon={<Printer className="h-4 w-4" aria-hidden />}>
                Print ticket
              </Button>
              <Button fullWidth variant="outline" onClick={emailTicket} icon={<Mail className="h-4 w-4" aria-hidden />}>
                Email ticket
              </Button>
              <Button fullWidth variant="outline" onClick={share} icon={<Share2 className="h-4 w-4" aria-hidden />}>
                Share booking
              </Button>
              <Button
                fullWidth
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(booking.pnr);
                  toast.success('PNR copied', booking.pnr);
                }}
                icon={<Copy className="h-4 w-4" aria-hidden />}
              >
                Copy PNR
              </Button>
            </div>
          </Card>

          <Card>
            <CardTitle>Journey checklist</CardTitle>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex gap-2">
                <Ticket className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Reach the station 20 minutes before departure.
              </li>
              <li className="flex gap-2">
                <Ticket className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Carry a photo ID matching the passenger name.
              </li>
              <li className="flex gap-2">
                <Ticket className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Coach and berth are demo allocations only.
              </li>
            </ul>
          </Card>

          {booking.status !== 'CANCELLED' ? (
            <Card>
              <CardTitle subtitle="Refund depends on how close you are to departure">Need to cancel?</CardTitle>
              <Button variant="danger" fullWidth onClick={() => setCancelOpen(true)} icon={<AlertTriangle className="h-4 w-4" aria-hidden />}>
                Cancel ticket
              </Button>
            </Card>
          ) : null}

          <Card>
            <CardTitle>What next?</CardTitle>
            <div className="space-y-2">
              <Button variant="outline" fullWidth onClick={() => navigate('/bookings')}>
                My bookings
              </Button>
              <Button variant="ghost" fullWidth onClick={() => navigate('/trains')}>
                Book another journey
              </Button>
              <Button variant="ghost" fullWidth onClick={() => navigate(`/pnr?pnr=${booking.pnr}`)}>
                Check PNR status
              </Button>
            </div>
          </Card>
        </aside>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this ticket?"
        description="The refund is calculated from how long is left before departure. This cannot be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelOpen(false)}>
              Keep ticket
            </Button>
            <Button variant="danger" loading={cancelling} onClick={cancel}>
              Yes, cancel ticket
            </Button>
          </>
        }
      >
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
          <li>• More than 48h before departure: 90% of fare refunded</li>
          <li>• 12–48h: 75% refunded</li>
          <li>• 4–12h: 50% refunded</li>
          <li>• Under 4h: no refund</li>
          <li className="text-xs text-slate-500">The convenience fee is never refunded.</li>
        </ul>
        {user?.role === 'ADMIN' ? (
          <p className="mt-3 rounded-lg bg-navy-50 p-2 text-xs text-navy-800 dark:bg-white/5 dark:text-slate-300">
            You are signed in as an admin, so you can cancel on the traveller's behalf. The action is audit-logged.
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
