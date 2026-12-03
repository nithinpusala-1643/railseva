import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUpDown, Clock, Filter, TrainFront, TrendingDown } from 'lucide-react';
import { SearchWidget } from '../components/SearchWidget';
import { TrainCard } from '../components/train/TrainCard';
import { DEPARTURE_SLOTS, Filters, emptyFilters, type FilterState } from '../components/train/Filters';
import { Button, EmptyState, SectionHeading, TrainCardSkeleton } from '../components/ui';
import { api, ApiError, queryString } from '../lib/api';
import { duration, prettyDate, runsOnLabel } from '../lib/format';
import type { SearchResponse, SearchResult } from '../types';

const HISTORY_KEY = 'railseva_recent_searches';

interface HistoryItem {
  from: string;
  to: string;
  date: string;
  fromName: string;
  toName: string;
}

const toMinutes = (t: string | null): number => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : 0);

export default function SearchResults() {
  const [params] = useSearchParams();
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const date = params.get('date') ?? '';
  const classCode = params.get('class') ?? '';
  const quota = params.get('quota') ?? 'GENERAL';
  const passengers = Number(params.get('passengers') ?? 1);

  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(from && to && date));
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<FilterState>(emptyFilters());
  const [sort, setSort] = useState<'departure' | 'duration' | 'fare'>('departure');
  const [showFilters, setShowFilters] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) setHistory(JSON.parse(raw) as HistoryItem[]);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!from || !to || !date) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api
      .get<SearchResponse>(
        `/trains/search${queryString({ from, to, date, class: classCode || undefined, quota, passengers })}`,
        { signal: controller.signal, auth: false },
      )
      .then((res) => {
        setData(res);
        setFilters(emptyFilters());
        const entry: HistoryItem = { from, to, date, fromName: res.query.from.name, toName: res.query.to.name };
        setHistory((prev) => {
          const next = [entry, ...prev.filter((h) => !(h.from === from && h.to === to && h.date === date))].slice(0, 5);
          try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
          } catch {
            /* ignore */
          }
          return next;
        });
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Could not load trains for this route.');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [from, to, date, classCode, quota, passengers]);

  const trains = data?.trains ?? [];

  const bounds = useMemo<{ durationBounds: [number, number]; fareBounds: [number, number] }>(() => {
    if (trains.length === 0) return { durationBounds: [0, 1440], fareBounds: [0, 5000] };
    const durations = trains.map((t) => t.durationMin);
    const fares = trains.map((t) => t.cheapestFare);
    return {
      durationBounds: [Math.min(...durations), Math.max(...durations)],
      fareBounds: [Math.min(...fares), Math.max(...fares)],
    };
  }, [trains]);

  const filtered = useMemo(() => {
    const inSlot = (time: string | null, slots: string[]): boolean => {
      if (slots.length === 0) return true;
      const minutes = toMinutes(time);
      return slots.some((id) => {
        const slot = DEPARTURE_SLOTS.find((s) => s.id === id);
        if (!slot) return true;
        return minutes >= slot.from && minutes < slot.to;
      });
    };

    const result = trains.filter((t: SearchResult) => {
      if (!inSlot(t.from.departure, filters.departureSlots)) return false;
      if (!inSlot(t.to.arrival, filters.arrivalSlots)) return false;
      if (filters.types.length && !filters.types.includes(t.type)) return false;
      if (filters.classes.length && !t.classes.some((c) => filters.classes.includes(c.classCode))) return false;
      if (filters.maxDuration && t.durationMin > filters.maxDuration) return false;
      if (filters.maxFare && t.cheapestFare > filters.maxFare) return false;
      return true;
    });

    return result.sort((a, b) => {
      if (sort === 'duration') return a.durationMin - b.durationMin;
      if (sort === 'fare') return a.cheapestFare - b.cheapestFare;
      return toMinutes(a.from.departure) - toMinutes(b.from.departure);
    });
  }, [trains, filters, sort]);

  const clearFilters = useCallback(() => setFilters(emptyFilters()), []);

  if (!from || !to || !date) {
    return (
      <div className="container-page py-10">
        <SectionHeading
          eyebrow="Train search"
          title="Find trains between any two stations"
          description="Pick your stations, a date and how many people are travelling."
        />
        <div className="card p-5 sm:p-6">
          <SearchWidget />
        </div>
        {history.length > 0 ? (
          <div className="mt-8">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Recent searches</h2>
            <div className="flex flex-wrap gap-2">
              {history.map((h) => (
                <Link
                  key={`${h.from}-${h.to}-${h.date}`}
                  to={`/trains?from=${h.from}&to=${h.to}&date=${h.date}&quota=GENERAL&passengers=1`}
                  className="chip"
                >
                  {h.fromName} → {h.toName} · {prettyDate(h.date, { day: 'numeric', month: 'short' })}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="card mb-6 p-5">
        <SearchWidget initial={{ from, to, date, classCode: classCode as never, quota: quota as never, passengers }} compact />
      </div>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">
            {data?.query.from.name ?? from} → {data?.query.to.name ?? to}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
            <span>{prettyDate(date)}</span>
            <span className="text-slate-300">|</span>
            <span>{quota.replace('_', ' ').toLowerCase()} quota</span>
            <span className="text-slate-300">|</span>
            <span>
              {passengers} passenger{passengers > 1 ? 's' : ''}
            </span>
            {classCode ? (
              <>
                <span className="text-slate-300">|</span>
                <span>Class {classCode}</span>
              </>
            ) : null}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="sort">
            Sort trains
          </label>
          <div className="relative">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden />
            <select
              id="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="input py-2 pl-8 text-xs font-semibold"
            >
              <option value="departure">Departure time</option>
              <option value="duration">Shortest duration</option>
              <option value="fare">Lowest fare</option>
            </select>
          </div>
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setShowFilters((v) => !v)} icon={<Filter className="h-3.5 w-3.5" aria-hidden />}>
            Filters
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <Filters value={filters} onChange={setFilters} durationBounds={bounds.durationBounds} fareBounds={bounds.fareBounds} />
        </div>

        <div>
          {loading ? (
            <div className="space-y-4">
              <TrainCardSkeleton />
              <TrainCardSkeleton />
              <TrainCardSkeleton />
            </div>
          ) : error ? (
            <EmptyState
              icon={<TrainFront className="h-6 w-6" aria-hidden />}
              title="We could not load these trains"
              description={error}
              action={
                <Button onClick={() => window.location.reload()} variant="outline">
                  Try again
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<TrendingDown className="h-6 w-6" aria-hidden />}
              title={trains.length === 0 ? 'No trains run this route on this date' : 'No trains match your filters'}
              description={
                trains.length === 0
                  ? 'Try a nearby major station, a different date, or clear the class filter. Not every demo train covers every corridor.'
                  : 'Loosen a filter or reset them to see all trains again.'
              }
              action={
                trains.length === 0 ? (
                  <Link to="/trains" className="btn-primary">
                    Change search <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                ) : (
                  <Button variant="outline" onClick={clearFilters}>
                    Reset filters
                  </Button>
                )
              }
            />
          ) : (
            <>
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" aria-hidden />
                {filtered.length} train{filtered.length > 1 ? 's' : ''} found
                {data ? ` · ${runsOnLabel([1, 2, 3, 4, 5, 6, 7]) !== 'Daily' ? '' : ''}` : ''}
                {data ? ` · ${data.source === 'demo' ? 'demo availability' : 'provider availability'}` : ''}
              </p>
              <div className="space-y-4">
                {filtered.map((train) => (
                  <TrainCard
                    key={train.id}
                    train={train}
                    journeyDate={date}
                    quota={quota}
                    passengers={passengers}
                  />
                ))}
              </div>
              {data ? (
                <p className="mt-5 rounded-xl bg-slate-100 p-3 text-[11px] leading-relaxed text-slate-500 dark:bg-white/5 dark:text-slate-400">
                  {data.disclaimer} Fares include reservation charge, superfast surcharge, GST and a convenience fee —
                  the full breakdown appears before payment. Duration shown is for the {duration(filtered[0]?.durationMin ?? 0)}{' '}
                  selected segment, not the entire train run.
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
