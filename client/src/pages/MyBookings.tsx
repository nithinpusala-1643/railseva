import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Download, Ticket, TrainFront, XCircle } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Modal, SectionHeading, StatusBadge, TableSkeleton } from '../components/ui';
import { useBooking } from '../context/BookingContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import { duration, inr, prettyDate, time12, today } from '../lib/format';
import { downloadTicketPdf } from '../lib/pdf';
import type { Booking } from '../types';

type Tab = 'upcoming' | 'past' | 'cancelled' | 'all';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'all', label: 'All bookings' },
];

export default function MyBookings() {
  const navigate = useNavigate();
  const toast = useToast();
  const { setBooking } = useBooking();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .get<{ bookings: Booking[] }>('/bookings')
      .then((res) => setBookings(res.bookings))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load your bookings.'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = useMemo(() => {
    const now = today();
    switch (tab) {
      case 'upcoming':
        return bookings.filter((b) => b.status !== 'CANCELLED' && b.journeyDate >= now);
      case 'past':
        return bookings.filter((b) => b.status === 'COMPLETED' || (b.journeyDate < now && b.status !== 'CANCELLED'));
      case 'cancelled':
        return bookings.filter((b) => b.status === 'CANCELLED');
      default:
        return bookings;
    }
  }, [bookings, tab]);

  const cancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await api.post<{ booking: Booking; refund: { amount: number }; message: string }>(
        `/bookings/${cancelTarget.id}/cancel`,
        { reason: 'Cancelled by user from My Bookings' },
      );
      setBookings((prev) => prev.map((b) => (b.id === res.booking.id ? res.booking : b)));
      setCancelTarget(null);
      toast.success('Ticket cancelled', res.message);
    } catch (err) {
      toast.error('Cancellation failed', err instanceof ApiError ? err.message : undefined);
    } finally {
      setCancelling(false);
    }
  };

  const open = (b: Booking) => {
    setBooking(b);
    navigate(`/booking/confirmation/${b.id}`);
  };

  return (
    <div className="container-page py-8">
      <SectionHeading
        eyebrow="My journeys"
        title="My bookings"
        description="Every ticket you have booked in RailSeva — upcoming, completed and cancelled."
        action={
          <Link to="/trains" className="btn-primary btn-sm">
            Book a new journey <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        }
      />

      <div className="mb-5 flex gap-1.5 overflow-x-auto no-scrollbar">
        {TABS.map((t) => {
          const count =
            t.id === 'all'
              ? bookings.length
              : t.id === 'upcoming'
                ? bookings.filter((b) => b.status !== 'CANCELLED' && b.journeyDate >= today()).length
                : t.id === 'cancelled'
                  ? bookings.filter((b) => b.status === 'CANCELLED').length
                  : bookings.filter((b) => b.status === 'COMPLETED' || (b.journeyDate < today() && b.status !== 'CANCELLED')).length;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`chip whitespace-nowrap ${tab === t.id ? 'chip-active' : ''}`}
              aria-pressed={tab === t.id}
            >
              {t.label}
              <span className="rounded-full bg-black/10 px-1.5 text-[10px] font-bold dark:bg-white/15">{count}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <Card>
          <TableSkeleton rows={4} cols={4} />
        </Card>
      ) : error ? (
        <EmptyState title="Could not load bookings" description={error} action={<Button onClick={load} variant="outline">Retry</Button>} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" aria-hidden />}
          title={tab === 'upcoming' ? 'No upcoming journeys' : 'Nothing here yet'}
          description="Book a demo ticket and it will show up here instantly with PNR, coach and berth details."
          action={<Link to="/trains" className="btn-primary">Search trains</Link>}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <motion.div key={b.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Card hover className="overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base font-bold">
                        {b.trainNumber} · {b.trainName}
                      </h2>
                      <StatusBadge status={b.status} />
                      {b.payment?.status === 'PAID' ? <Badge tone="green">Paid</Badge> : null}
                      {b.payment?.status === 'PENDING' ? <Badge tone="amber">Payment pending</Badge> : null}
                      {b.payment?.status === 'REFUNDED' ? <Badge tone="blue">Refunded</Badge> : null}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                      <span>{b.fromName} → {b.toName}</span>
                      <span className="text-slate-300">|</span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {prettyDate(b.journeyDate)}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span>{b.classCode} · {b.quota.replace('_', ' ').toLowerCase()}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">PNR</p>
                    <p className="font-mono text-base font-extrabold tracking-wider">{b.pnr}</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/5 sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Departs</p>
                    <p className="font-mono text-sm font-bold">{time12(b.departure)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Arrives</p>
                    <p className="font-mono text-sm font-bold">{time12(b.arrival)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Duration</p>
                    <p className="text-sm font-bold">{duration(b.durationMin)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Passengers</p>
                    <p className="text-sm font-bold">
                      {b.passengers.length} · {b.passengers.map((p) => p.coach ?? '—').join(', ')}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm">
                    <span className="text-slate-500">Total </span>
                    <span className="font-mono font-bold">{inr(b.fare.totalFare)}</span>
                    {b.refundAmount > 0 ? (
                      <span className="ml-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        Refund {inr(b.refundAmount)}
                      </span>
                    ) : null}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => open(b)}>
                      View ticket
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => downloadTicketPdf(b)} icon={<Download className="h-3.5 w-3.5" aria-hidden />}>
                      Download
                    </Button>
                    {b.status !== 'CANCELLED' && b.status !== 'COMPLETED' ? (
                      <Button size="sm" variant="ghost" onClick={() => setCancelTarget(b)} icon={<XCircle className="h-3.5 w-3.5" aria-hidden />}>
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel this ticket?"
        description={
          cancelTarget
            ? `${cancelTarget.trainNumber} on ${prettyDate(cancelTarget.journeyDate)} · PNR ${cancelTarget.pnr}`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelTarget(null)}>Keep ticket</Button>
            <Button variant="danger" loading={cancelling} onClick={cancel}>Confirm cancellation</Button>
          </>
        }
      >
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
          <li>• 48h+ before departure: 90% refunded</li>
          <li>• 12–48h: 75% refunded</li>
          <li>• 4–12h: 50% refunded</li>
          <li>• Under 4h: no refund</li>
        </ul>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          The exact amount is calculated by the server and shown right after you confirm.
        </p>
      </Modal>

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 dark:border-white/10 dark:bg-navy-900 dark:text-slate-400">
        <p className="flex items-center gap-1.5">
          <TrainFront className="h-3.5 w-3.5" aria-hidden /> These are demo bookings. No real reservation exists in any
          railway system.
        </p>
      </div>
    </div>
  );
}
