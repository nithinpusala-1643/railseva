import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, Clock, MapPin, Radio, RefreshCw, Search, TrainFront, TrendingUp } from 'lucide-react';
import { RouteTimeline } from '../components/train/RouteTimeline';
import { Badge, Button, Card, CardTitle, EmptyState, SectionHeading, TableSkeleton } from '../components/ui';
import { api, ApiError, queryString } from '../lib/api';
import { prettyDate, relativeTime, time12, today } from '../lib/format';
import type { LiveStatus as LiveStatusType } from '../types';

export default function LiveStatus() {
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('train') ?? '');
  const [date, setDate] = useState(params.get('date') ?? today());
  const [data, setData] = useState<LiveStatusType | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (q: string, d: string) => {
      if (!q.trim()) {
        setError('Enter a train number or name, for example 12951 or Rajdhani.');
        return;
      }
      setLoading(true);
      setError('');
      try {
        const res = await api.get<LiveStatusType>(`/live/status${queryString({ q, date: d })}`, { auth: false });
        setData(res);
      } catch (err) {
        setData(null);
        setError(err instanceof ApiError ? err.message : 'Could not load running status.');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const q = params.get('train');
    if (q) void load(q, date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void load(query, date);
  };

  return (
    <div className="container-page py-8">
      <SectionHeading
        eyebrow="Live running status"
        title="Where is my train?"
        description="Search by train number or name to see the last station cleared, the next halt and any delay."
      />

      <Card>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_180px_auto]" noValidate>
          <div>
            <label className="label" htmlFor="train-query">Train number or name</label>
            <div className="relative">
              <TrainFront className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                id="train-query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="12951 or Rajdhani"
                className={`input pl-9 ${error ? 'input-error' : ''}`}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="live-date">Journey date</label>
            <input id="live-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
          </div>
          <div className="flex items-end">
            <Button type="submit" loading={loading} size="lg" icon={<Search className="h-4 w-4" aria-hidden />}>
              Track train
            </Button>
          </div>
        </form>
        {error ? <p className="error-text mt-2">{error}</p> : null}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="text-xs text-slate-500">Try:</span>
          {['12951', '12002', 'Vande Bharat', 'Coromandel'].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuery(q);
                void load(q, date);
              }}
              className="chip"
            >
              {q}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <Card className="mt-6">
          <TableSkeleton rows={6} cols={3} />
        </Card>
      ) : null}

      {data && !loading ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
          <Card padded={false} className="overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 dark:border-white/5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold">
                    {data.trainNumber} · {data.trainName}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {prettyDate(data.journeyDate)} · updated {relativeTime(data.lastUpdated)}
                  </p>
                </div>
                <Badge tone={data.delayMin > 0 ? 'amber' : 'green'}>
                  {data.delayMin > 0 ? `${data.delayMin} min late` : 'On time'}
                </Badge>
              </div>
            </div>
            <div className="p-5">
              <RouteTimeline
                stops={data.timeline as never}
                currentStationCode={data.currentStationCode}
              />
            </div>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardTitle subtitle="Position as of the last poll">Right now</CardTitle>
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 rounded-xl bg-navy-50 p-3 dark:bg-white/5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-700 dark:text-saffron-400" aria-hidden />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Current station</p>
                    <p className="text-sm font-bold">{data.currentStationName ?? 'In transit'}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Previous</p>
                    <p className="mt-0.5 truncate text-sm font-semibold">{data.previousStation?.stationName ?? '—'}</p>
                    <p className="text-[11px] text-slate-500">{time12(data.previousStation?.departure ?? null)}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Next halt</p>
                    <p className="mt-0.5 truncate text-sm font-semibold">{data.nextStation?.stationName ?? 'Destination'}</p>
                    <p className="text-[11px] text-slate-500">{time12(data.nextStation?.arrival ?? null)}</p>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
                  <p className="flex items-start gap-1.5">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                    {data.statusText}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                fullWidth
                className="mt-4"
                onClick={() => void load(data.trainNumber, date)}
                icon={<RefreshCw className="h-4 w-4" aria-hidden />}
              >
                Refresh status
              </Button>
            </Card>

            <Card>
              <CardTitle>How this works</CardTitle>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                This position is derived from the timetable and the current clock with a stable simulated delay. Real
                live tracking needs an authorised railway data feed — RailSeva labels demo data everywhere it appears.
              </p>
              <Link to="/help" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-navy-800 hover:underline dark:text-saffron-400">
                Read the FAQ
              </Link>
            </Card>
          </div>
        </div>
      ) : null}

      {!data && !loading && !error ? (
        <div className="mt-6">
          <EmptyState
            icon={<Radio className="h-6 w-6" aria-hidden />}
            title="Track any train on any date"
            description="Search a number like 12951 or a name like Rajdhani. The timeline shows every halt with expected times."
          />
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5" aria-hidden /> Delay is recalculated on every request from a fixed seed.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden /> Not an official railway feed.
        </span>
      </div>
    </div>
  );
}
