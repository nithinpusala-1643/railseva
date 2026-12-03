import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, Info, RefreshCw, TrainFront } from 'lucide-react';
import { AvailabilityTable } from '../components/train/AvailabilityTable';
import { FareTable } from '../components/train/FareTable';
import { Badge, Button, Card, CardTitle, EmptyState, FullPageLoader, TableSkeleton } from '../components/ui';
import { useBooking } from '../context/BookingContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError, queryString } from '../lib/api';
import { prettyDate, QUOTA_LABEL, today } from '../lib/format';
import type { AvailabilityResponse, AvailabilityRow, ClassCode, Quota } from '../types';

export default function SeatAvailability() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setSelection } = useBooking();
  const toast = useToast();

  const [date, setDate] = useState(params.get('date') ?? today());
  const [quota, setQuota] = useState<Quota>((params.get('quota') as Quota) ?? 'GENERAL');
  const [passengers, setPassengers] = useState(Number(params.get('passengers') ?? 1));
  const fromCode = params.get('from') ?? '';
  const toCode = params.get('to') ?? '';
  const initialClass = params.get('class') ?? '';

  const [data, setData] = useState<AvailabilityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<AvailabilityRow | null>(null);

  const load = () => {
    if (!id) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api
      .get<AvailabilityResponse>(
        `/trains/${id}/availability${queryString({
          date,
          quota,
          passengers,
          from: fromCode || undefined,
          to: toCode || undefined,
        })}`,
        { signal: controller.signal, auth: false },
      )
      .then((res) => {
        setData(res);
        const preferred =
          res.classes.find((c) => c.classCode === initialClass && c.canBook) ??
          res.classes.find((c) => c.classCode === initialClass) ??
          res.classes.find((c) => c.canBook) ??
          res.classes[0] ??
          null;
        setSelected(preferred);
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Could not load availability.');
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  };

  useEffect(() => {
    const cleanup = load();
    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, date, quota, passengers, fromCode, toCode]);

  const proceed = () => {
    if (!data || !selected) return;
    if (!selected.canBook) {
      toast.error('This class cannot be booked', 'Choose a class with seats, RAC or a waitlist position.');
      return;
    }
    setSelection({
      trainId: data.train.id,
      trainNumber: data.train.number,
      trainName: data.train.name,
      fromCode: data.from.stationCode,
      toCode: data.to.stationCode,
      fromName: data.from.stationName,
      toName: data.to.stationName,
      departure: data.from.departure,
      arrival: data.to.arrival,
      durationMin: 0,
      journeyDate: data.journeyDate,
      classCode: selected.classCode as ClassCode,
      className: selected.className,
      quota: data.quota,
      farePerPassenger: selected.fare,
    });
    navigate('/booking/passengers');
  };

  if (loading && !data) return <FullPageLoader label="Checking seat availability…" />;

  return (
    <div className="container-page py-8">
      <Link to={`/trains/${id}/schedule`} className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Train timetable
      </Link>

      {error || !data ? (
        <EmptyState
          icon={<TrainFront className="h-6 w-6" aria-hidden />}
          title="Availability unavailable"
          description={error || 'This train could not be found.'}
          action={<Link to="/trains" className="btn-primary">Back to search</Link>}
        />
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-extrabold">
                {data.train.number} · {data.train.name}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {data.from.stationName} ({data.from.stationCode}) → {data.to.stationName} ({data.to.stationCode}) ·{' '}
                {prettyDate(data.journeyDate)} · {QUOTA_LABEL[data.quota]} quota
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label className="label" htmlFor="avail-date">Journey date</label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                  <input id="avail-date" type="date" value={date} min={today()} onChange={(e) => setDate(e.target.value)} className="input py-2 pl-9" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="avail-quota">Quota</label>
                <select id="avail-quota" value={quota} onChange={(e) => setQuota(e.target.value as Quota)} className="input py-2">
                  {Object.entries(QUOTA_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="avail-pax">Passengers</label>
                <select id="avail-pax" value={passengers} onChange={(e) => setPassengers(Number(e.target.value))} className="input py-2">
                  {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <Button variant="outline" size="sm" onClick={() => load()} icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden />}>
                Refresh
              </Button>
            </div>
          </div>

          {!data.runsOnDate ? (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              This train does not run on {prettyDate(data.journeyDate)}. Pick another date to continue.
            </div>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <Card padded={false} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 dark:border-white/5">
                <h2 className="font-display text-base font-bold">Class-wise availability</h2>
                <Badge tone={data.source === 'demo' ? 'amber' : 'green'}>
                  {data.source === 'demo' ? 'Demo data' : 'Provider data'}
                </Badge>
              </div>
              <div className="p-5">
                {loading ? (
                  <TableSkeleton rows={5} cols={5} />
                ) : (
                  <AvailabilityTable
                    rows={data.classes}
                    quota={data.quota}
                    passengers={passengers}
                    selected={selected?.classCode}
                    onSelect={setSelected}
                  />
                )}
              </div>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardTitle subtitle={selected ? `${selected.className} · ${selected.classCode}` : undefined}>
                  Fare breakdown
                </CardTitle>
                {selected ? (
                  <>
                    <FareTable fare={selected.fareBreakdown} passengers={passengers} />
                    <Button className="mt-5" variant="accent" fullWidth size="lg" onClick={proceed} disabled={!selected.canBook} iconRight={<ArrowRight className="h-4 w-4" aria-hidden />}>
                      Continue to passengers
                    </Button>
                    {!selected.canBook ? (
                      <p className="mt-2 text-center text-xs text-red-600 dark:text-red-400">
                        This class is not open for booking on this date.
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">Select a class to see the fare breakdown.</p>
                )}
              </Card>

              <Card>
                <CardTitle>Booking conditions</CardTitle>
                <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {data.conditions.map((c) => (
                    <li key={c} className="flex gap-2">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                      {c}
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
