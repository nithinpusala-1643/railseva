import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, Clock, Info, MapPin, Route } from 'lucide-react';
import { RouteTimeline } from '../components/train/RouteTimeline';
import { Badge, Button, Card, CardTitle, FullPageLoader, SectionHeading } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { availabilityText, duration, inrPlain, prettyDate, runsOnLabel, statusTone, time12, today } from '../lib/format';
import type { AvailabilityResponse, ClassCode, Quota, Train } from '../types';

interface TrainDetailResponse {
  train: Train;
  date: string;
  runsOnDate: boolean;
  from: Train['stops'][number];
  to: Train['stops'][number];
  durationMin: number;
  distanceKm: number;
  classes: Array<{ code: ClassCode; name: string; baseFare: number; seats: number; fare: number }>;
  source: 'demo' | 'provider';
}

export default function TrainDetails() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const date = params.get('date') ?? today();
  const fromCode = params.get('from') ?? '';
  const toCode = params.get('to') ?? '';

  const [detail, setDetail] = useState<TrainDetailResponse | null>(null);
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(date);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const query = new URLSearchParams({ date: selectedDate });
    if (fromCode) query.set('from', fromCode);
    if (toCode) query.set('to', toCode);

    Promise.all([
      api.get<TrainDetailResponse>(`/trains/${id}?${query.toString()}`, { signal: controller.signal, auth: false }),
      api.get<AvailabilityResponse>(`/trains/${id}/availability?${query.toString()}`, { signal: controller.signal, auth: false }),
    ])
      .then(([d, a]) => {
        setDetail(d);
        setAvailability(a);
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Could not load this train.');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [id, selectedDate, fromCode, toCode]);

  if (loading && !detail) return <FullPageLoader label="Loading train details…" />;
  if (error || !detail) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Train not available</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error || 'This train does not exist in the demo dataset.'}</p>
        <Link to="/trains" className="btn-primary mt-6">
          Back to search
        </Link>
      </div>
    );
  }

  const goToAvailability = (classCode?: string, quota: Quota = 'GENERAL') => {
    const q = new URLSearchParams({
      date: selectedDate,
      from: detail.from.stationCode,
      to: detail.to.stationCode,
      quota,
      passengers: '1',
      ...(classCode ? { class: classCode } : {}),
    });
    navigate(`/trains/${detail.train.id}/availability?${q.toString()}`);
  };

  return (
    <div className="container-page py-8">
      <Link to="/trains" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to search
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-extrabold">
                    {detail.train.number} · {detail.train.name}
                  </h1>
                  <Badge tone="blue">{detail.train.type}</Badge>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" aria-hidden /> {detail.from.stationName} → {detail.to.stationName}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4" aria-hidden /> {duration(detail.durationMin)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Route className="h-4 w-4" aria-hidden /> {detail.distanceKm} km
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Runs on</p>
                <p className="mt-0.5 text-sm font-bold">{runsOnLabel(detail.train.runsOn)}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 dark:bg-white/5 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Departure</p>
                <p className="mt-0.5 font-mono text-lg font-bold">{time12(detail.from.departure)}</p>
                <p className="text-xs text-slate-500">
                  {detail.from.stationName} · {prettyDate(selectedDate, { day: 'numeric', month: 'short' })}
                  {detail.from.day > 1 ? ` (day ${detail.from.day})` : ''}
                </p>
              </div>
              <div className="flex items-center justify-center">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-500 shadow-sm dark:bg-navy-900">
                  {duration(detail.durationMin)}
                </span>
              </div>
              <div className="sm:text-right">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Arrival</p>
                <p className="mt-0.5 font-mono text-lg font-bold">{time12(detail.to.arrival)}</p>
                <p className="text-xs text-slate-500">
                  {detail.to.stationName}
                  {detail.to.day > 1 ? ` · day ${detail.to.day}` : ''}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div>
                <label className="label" htmlFor="detail-date">
                  Check another date
                </label>
                <input
                  id="detail-date"
                  type="date"
                  value={selectedDate}
                  min={today()}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="input py-2"
                />
              </div>
              {!detail.runsOnDate ? (
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
                  <Info className="h-3.5 w-3.5" aria-hidden /> This train does not run on the selected date.
                </p>
              ) : null}
            </div>
          </Card>

          <Card>
            <CardTitle subtitle={`${detail.train.stops.length} scheduled halts · times shown in IST`}>
              Route & timetable
            </CardTitle>
            <RouteTimeline stops={detail.train.stops} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardTitle subtitle="Fares are per passenger for this segment">Classes & availability</CardTitle>
            <div className="space-y-2.5">
              {(availability?.classes ?? []).map((row) => (
                <div
                  key={row.classCode}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-white/10"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold">
                      {row.classCode} <span className="font-normal text-slate-500">· {row.className}</span>
                    </p>
                    <p
                      className={`mt-0.5 text-xs font-bold ${
                        statusTone(row.status) === 'green'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : statusTone(row.status) === 'amber'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {availabilityText(row)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold">{inrPlain(row.fare)}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1"
                      onClick={() => goToAvailability(row.classCode)}
                      disabled={!row.canBook}
                    >
                      Select
                    </Button>
                  </div>
                </div>
              ))}
              {!availability || availability.classes.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-white/5">
                  No availability data for this date.
                </p>
              ) : null}
            </div>
            <Button
              className="mt-4"
              variant="accent"
              fullWidth
              onClick={() => goToAvailability()}
              iconRight={<ArrowRight className="h-4 w-4" aria-hidden />}
            >
              Check seat availability
            </Button>
          </Card>

          <Card>
            <CardTitle>Good to know</CardTitle>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              <li className="flex gap-2">
                <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                Booking opens 120 days before departure; Tatkal opens one day before.
              </li>
              <li className="flex gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                Coach and berth numbers shown are demo allocations, not railway-confirmed.
              </li>
              <li className="flex gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                Carry a valid photo ID matching the passenger name at booking.
              </li>
            </ul>
          </Card>
        </div>
      </div>

      <div className="mt-10">
        <SectionHeading eyebrow="Also consider" title="Other trains on this corridor" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          <Link
            to={`/trains?from=${detail.from.stationCode}&to=${detail.to.stationCode}&date=${selectedDate}&quota=GENERAL&passengers=1`}
            className="font-semibold text-navy-800 hover:underline dark:text-saffron-400"
          >
            See every train from {detail.from.stationName} to {detail.to.stationName} on {prettyDate(selectedDate)}
          </Link>
        </p>
      </div>
    </div>
  );
}
