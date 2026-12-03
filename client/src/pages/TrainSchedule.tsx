import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, Route, Search, TrainFront } from 'lucide-react';
import { RouteTimeline } from '../components/train/RouteTimeline';
import { Badge, Button, Card, CardTitle, EmptyState, FullPageLoader, SectionHeading } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { duration, prettyDate, runsOnLabel, time12, today } from '../lib/format';
import type { Train, TrainStop } from '../types';

interface ScheduleResponse {
  trainNumber: string;
  trainName: string;
  type: string;
  runsOn: number[];
  distanceKm: number;
  durationMin: number;
  stops: TrainStop[];
  source: 'demo' | 'provider';
}

export default function TrainSchedule() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('train') ?? '');
  const [data, setData] = useState<ScheduleResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState<Train[]>([]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<ScheduleResponse>(`/trains/${id}/schedule`, { auth: false })
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load this timetable.'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (id) return;
    api
      .get<{ trains: Array<{ id: string; number: string; name: string; type: string; sourceName: string; destName: string }> }>('/trains', { auth: false })
      .then((res) => setSuggestions(res.trains as never))
      .catch(() => undefined);
  }, [id]);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const match = suggestions.find((t) => t.number === q || t.name.toLowerCase().includes(q));
    if (!match) {
      setError(`No train matches "${query}". Try a number like 12951.`);
      setData(null);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.get<ScheduleResponse>(`/trains/${match.id}/schedule`, { auth: false });
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load this timetable.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <FullPageLoader label="Loading timetable…" />;

  return (
    <div className="container-page py-8">
      {id ? (
        <Link to="/schedule" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white">
          <ArrowLeft className="h-4 w-4" aria-hidden /> All timetables
        </Link>
      ) : null}

      <SectionHeading
        eyebrow="Train schedule"
        title={data ? `${data.trainNumber} · ${data.trainName}` : 'Train timetables'}
        description={
          data
            ? `${runsOnLabel(data.runsOn)} · ${data.stops.length} halts · ${data.distanceKm} km · ${duration(data.durationMin)}`
            : 'Every halt, arrival, departure, halt time and distance for any train in the demo dataset.'
        }
        action={
          data ? (
            <Link to={`/trains/${id ?? ''}/availability?date=${today()}`} className="btn-primary btn-sm">
              Check availability
            </Link>
          ) : null
        }
      />

      {!id ? (
        <Card className="mb-6">
          <form onSubmit={search} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="label" htmlFor="schedule-query">Train number or name</label>
              <div className="relative">
                <TrainFront className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <input
                  id="schedule-query"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="12002 or Shatabdi"
                  className={`input pl-9 ${error ? 'input-error' : ''}`}
                />
              </div>
              {error ? <p className="error-text">{error}</p> : null}
            </div>
            <Button type="submit" size="lg" icon={<Search className="h-4 w-4" aria-hidden />}>
              Show timetable
            </Button>
          </form>
        </Card>
      ) : null}

      {data ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Card>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-lg font-bold">
                  {data.stops[0]?.stationName} → {data.stops[data.stops.length - 1]?.stationName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Times shown in IST · day numbers roll over after midnight</p>
              </div>
              <Badge tone="blue">{data.type}</Badge>
            </div>
            <RouteTimeline stops={data.stops} />
          </Card>

          <div className="space-y-4">
            <Card>
              <CardTitle subtitle="At a glance">Timetable summary</CardTitle>
              <dl className="space-y-2.5 text-sm">
                {[
                  ['Runs on', runsOnLabel(data.runsOn)],
                  ['Departure', time12(data.stops[0]?.departure ?? null)],
                  ['Arrival', time12(data.stops[data.stops.length - 1]?.arrival ?? null)],
                  ['Duration', duration(data.durationMin)],
                  ['Halts', String(data.stops.length)],
                  ['Distance', `${data.distanceKm} km`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="text-right font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            <Card>
              <CardTitle>Notes</CardTitle>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <li className="flex gap-2"><Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Halt times under 2 minutes are usually for crew change only.</li>
                <li className="flex gap-2"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Platform numbers are indicative in this demo.</li>
                <li className="flex gap-2"><Route className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Distances are cumulative from the origin.</li>
              </ul>
            </Card>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <EmptyState
            icon={<TrainFront className="h-6 w-6" aria-hidden />}
            title="Pick a train to see its timetable"
            description="Search above, or browse the demo catalogue below."
          />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.slice(0, 12).map((t) => (
              <Link
                key={t.id}
                to={`/schedule/${t.id}`}
                className="card card-hover flex items-center justify-between gap-3 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{t.number} · {t.name}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {(t as unknown as { sourceName: string }).sourceName} → {(t as unknown as { destName: string }).destName}
                  </p>
                </div>
                <Badge tone="slate">{t.type}</Badge>
              </Link>
            ))}
          </div>
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Timetables are demo reconstructions, not official railway schedules. Last reviewed {prettyDate(today())}.
          </p>
        </div>
      )}
    </div>
  );
}
