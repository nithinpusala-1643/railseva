import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Lock, ShieldCheck, Users } from 'lucide-react';
import { FareTable } from '../components/train/FareTable';
import { Badge, Button, Card, CardTitle, FullPageLoader } from '../components/ui';
import { useBooking } from '../context/BookingContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError, queryString } from '../lib/api';
import { BERTH_LABEL, GENDER_LABEL, prettyDate, time12 } from '../lib/format';
import type { AvailabilityResponse, Booking, FareBreakdown } from '../types';

export default function Review() {
  const navigate = useNavigate();
  const { selection, draft, setBooking } = useBooking();
  const toast = useToast();
  const [fare, setFare] = useState<FareBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selection) {
      navigate('/trains', { replace: true });
      return;
    }
    api
      .get<AvailabilityResponse>(
        `/trains/${selection.trainId}/availability${queryString({
          date: selection.journeyDate,
          quota: selection.quota,
          passengers: draft.passengers.length,
          from: selection.fromCode,
          to: selection.toCode,
        })}`,
        { auth: false },
      )
      .then((res) => {
        const row = res.classes.find((c) => c.classCode === selection.classCode);
        setFare(row?.fareBreakdown ?? null);
      })
      .catch(() => setFare(null))
      .finally(() => setLoading(false));
  }, [selection, draft.passengers.length, navigate]);

  if (!selection) return null;
  if (loading) return <FullPageLoader label="Preparing your booking summary…" />;

  const estimated: FareBreakdown =
    fare ?? {
      baseFare: selection.farePerPassenger * draft.passengers.length,
      reservationFee: 0,
      superfastFee: 0,
      gst: 0,
      convenienceFee: 0,
      totalFare: selection.farePerPassenger * draft.passengers.length,
      currency: 'INR',
      perPassenger: selection.farePerPassenger,
    };

  const createBooking = async () => {
    if (!accepted) {
      toast.error('Accept the booking conditions', 'Tick the confirmation box to continue.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post<{ booking: Booking; message: string }>('/bookings', {
        trainId: selection.trainId,
        journeyDate: selection.journeyDate,
        fromCode: selection.fromCode,
        toCode: selection.toCode,
        classCode: selection.classCode,
        quota: selection.quota,
        boardingPoint: draft.boardingPoint || selection.fromName,
        passengers: draft.passengers.map((p) => ({
          name: p.name.trim(),
          age: p.age,
          gender: p.gender,
          berthPreference: p.berthPreference,
          nationality: p.nationality || 'Indian',
          seniorCitizen: p.seniorCitizen,
        })),
        contact: {
          name: draft.contact.name.trim(),
          email: draft.contact.email.trim(),
          phone: draft.contact.phone.trim(),
        },
      });
      setBooking(res.booking);
      toast.success('Seats held', 'Complete the payment to confirm your ticket.');
      navigate('/booking/payment');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not create the booking.';
      setError(message);
      toast.error('Booking failed', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page py-8">
      <Link to="/booking/passengers" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to passengers
      </Link>

      <h1 className="font-display text-2xl font-extrabold">Review your booking</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Check every detail. Once you pay, the ticket is issued and cancellation charges apply.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {error ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          ) : null}

          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Journey</p>
                <h2 className="mt-1 font-display text-lg font-bold">
                  {selection.trainNumber} · {selection.trainName}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {selection.fromName} ({selection.fromCode}) → {selection.toName} ({selection.toCode})
                </p>
              </div>
              <Badge tone="blue">{selection.classCode}</Badge>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              {[
                { label: 'Date', value: prettyDate(selection.journeyDate) },
                { label: 'Departure', value: time12(selection.departure) },
                { label: 'Class', value: selection.className },
                { label: 'Quota', value: selection.quota.replace('_', ' ').toLowerCase() },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{item.label}</dt>
                  <dd className="mt-0.5 font-semibold capitalize">{item.value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card>
            <CardTitle subtitle={`${draft.passengers.length} passenger${draft.passengers.length > 1 ? 's' : ''} · boarding at ${draft.boardingPoint || selection.fromName}`}>
              Passengers
            </CardTitle>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[520px]">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Preference</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.passengers.map((p, i) => (
                    <tr key={`${p.name}-${i}`}>
                      <td className="text-slate-400">{i + 1}</td>
                      <td className="font-semibold">
                        {p.name}
                        {p.seniorCitizen ? <span className="ml-1.5 text-[10px] font-bold text-saffron-600">SENIOR</span> : null}
                      </td>
                      <td>{p.age}</td>
                      <td>{GENDER_LABEL[p.gender]}</td>
                      <td className="text-slate-500">{BERTH_LABEL[p.berthPreference]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-sm dark:border-white/5 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Contact</p>
                <p className="mt-0.5 font-semibold">{draft.contact.name}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Mobile</p>
                <p className="mt-0.5 font-semibold">{draft.contact.phone}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Email</p>
                <p className="mt-0.5 truncate font-semibold">{draft.contact.email}</p>
              </div>
            </div>
          </Card>

          <Card>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-navy-800 dark:border-white/20 dark:accent-saffron-500"
              />
              <span>
                I confirm the passenger names and ages are correct, and I accept the{' '}
                <Link to="/legal/terms" className="font-semibold text-navy-800 underline dark:text-saffron-400">
                  terms
                </Link>{' '}
                and{' '}
                <Link to="/legal/cancellation" className="font-semibold text-navy-800 underline dark:text-saffron-400">
                  cancellation policy
                </Link>
                . I understand this is a demo booking and no real ticket will be issued.
              </span>
            </label>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="lg:sticky lg:top-24">
            <CardTitle>Fare summary</CardTitle>
            <FareTable fare={estimated} passengers={draft.passengers.length} />
            <Button variant="accent" size="lg" fullWidth className="mt-5" loading={submitting} onClick={createBooking} iconRight={<ArrowRight className="h-4 w-4" aria-hidden />}>
              Continue to payment
            </Button>
            <div className="mt-3 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <p className="flex items-center gap-1.5">
                <Lock className="h-3 w-3" aria-hidden /> Payment runs on a simulated gateway — no card data is collected.
              </p>
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="h-3 w-3" aria-hidden /> Seats are held for you while you pay.
              </p>
              <p className="flex items-center gap-1.5">
                <Users className="h-3 w-3" aria-hidden /> Carry a photo ID matching the lead passenger.
              </p>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
