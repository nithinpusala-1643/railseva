import { MapPin } from 'lucide-react';
import type { TrainStop } from '../../types';
import { duration, time12 } from '../../lib/format';

interface RouteTimelineProps {
  stops: TrainStop[];
  currentStationCode?: string | null;
  compact?: boolean;
}

/** Vertical station timeline used by the schedule, train details and live status pages. */
export function RouteTimeline({ stops, currentStationCode, compact = false }: RouteTimelineProps) {
  return (
    <ol className="relative">
      {stops.map((stop, index) => {
        const isFirst = index === 0;
        const isLast = index === stops.length - 1;
        const isCurrent = currentStationCode === stop.stationCode;

        return (
          <li key={`${stop.stationCode}-${stop.seq}`} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast ? (
              <span
                className="absolute left-[11px] top-6 h-[calc(100%-1.25rem)] w-0.5 bg-slate-200 dark:bg-white/10"
                aria-hidden
              />
            ) : null}
            <span
              className={`relative z-10 mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                isCurrent
                  ? 'border-saffron-500 bg-saffron-500 text-white'
                  : isFirst || isLast
                    ? 'border-navy-800 bg-navy-800 text-white dark:border-saffron-500 dark:bg-saffron-500 dark:text-navy-950'
                    : 'border-slate-300 bg-white text-slate-400 dark:border-white/20 dark:bg-navy-900 dark:text-slate-400'
              }`}
              aria-hidden
            >
              {isCurrent ? <MapPin className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-navy-900 dark:text-white">
                    {stop.stationName}
                    <span className="ml-1.5 font-mono text-[11px] font-semibold text-slate-400">{stop.stationCode}</span>
                  </p>
                  {!compact ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {stop.city}
                      {stop.platform ? ` · Platform ${stop.platform}` : ''}
                      {stop.day > 1 ? ` · Day ${stop.day}` : ''}
                    </p>
                  ) : null}
                </div>
                <div className="text-right text-xs">
                  <p className="font-mono font-semibold text-navy-900 dark:text-white">
                    {stop.arrival ? time12(stop.arrival) : '—'}
                    {stop.departure ? <span className="text-slate-400"> → {time12(stop.departure)}</span> : null}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {stop.haltMin > 0 ? `${stop.haltMin}m halt` : isFirst ? 'Source' : isLast ? 'Destination' : ''}
                    {stop.distanceKm ? ` · ${stop.distanceKm} km` : ''}
                  </p>
                </div>
              </div>
              {isCurrent ? (
                <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-saffron-50 px-2 py-0.5 text-[11px] font-bold text-saffron-700 dark:bg-saffron-500/10 dark:text-saffron-300">
                  Train is here now
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function JourneyBar({
  departure,
  arrival,
  durationMin,
  fromCode,
  toCode,
}: {
  departure: string | null;
  arrival: string | null;
  durationMin: number;
  fromCode: string;
  toCode: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="text-left">
        <p className="font-mono text-lg font-bold leading-none text-navy-900 dark:text-white">{time12(departure)}</p>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{fromCode}</p>
      </div>
      <div className="flex flex-1 flex-col items-center">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{duration(durationMin)}</span>
        <span className="relative my-1 flex w-full items-center">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          <span className="h-px flex-1 bg-slate-300 dark:bg-white/20" />
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        </span>
        <span className="text-[10px] uppercase tracking-wide text-slate-400">Direct</span>
      </div>
      <div className="text-right">
        <p className="font-mono text-lg font-bold leading-none text-navy-900 dark:text-white">{time12(arrival)}</p>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{toCode}</p>
      </div>
    </div>
  );
}
