import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Clock, Info } from 'lucide-react';
import type { SearchResult } from '../../types';
import { availabilityText, duration, inrPlain, runsOnLabel, statusTone, time12 } from '../../lib/format';
import { Badge } from '../ui';
import { JourneyBar } from './RouteTimeline';

interface TrainCardProps {
  train: SearchResult;
  journeyDate: string;
  quota: string;
  passengers: number;
  selectedClass?: string;
  onSelectClass?: (classCode: string) => void;
}

export function TrainCard({ train, journeyDate, quota, passengers, selectedClass, onSelectClass }: TrainCardProps) {
  const navigate = useNavigate();
  const bookHref = (classCode: string) =>
    `/trains/${train.id}/availability?date=${journeyDate}&class=${classCode}&from=${train.from.code}&to=${train.to.code}&quota=${quota}&passengers=${passengers}`;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="card card-hover overflow-hidden"
    >
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/trains/${train.id}/schedule`}
              className="font-display text-base font-bold text-navy-900 hover:underline dark:text-white"
            >
              {train.number} · {train.name}
            </Link>
            <Badge tone="blue">{train.type}</Badge>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {runsOnLabel(train.runsOn)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden /> {duration(train.durationMin)}
            </span>
            <span>{train.distanceKm} km</span>
          </p>
        </div>
        <div className="sm:w-72">
          <JourneyBar
            departure={train.from.departure}
            arrival={train.to.arrival}
            durationMin={train.durationMin}
            fromCode={train.from.code}
            toCode={train.to.code}
          />
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4 dark:border-white/5 dark:bg-white/[0.02]">
        <div className="flex flex-wrap gap-2">
          {train.classes.map((c) => {
            const tone = statusTone(c.status);
            const active = selectedClass === c.classCode;
            return (
              <button
                key={c.classCode}
                type="button"
                onClick={() => (onSelectClass ? onSelectClass(c.classCode) : navigate(bookHref(c.classCode)))}
                className={`group flex min-w-[132px] flex-col rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-navy-800 bg-white ring-1 ring-navy-800 dark:border-saffron-500 dark:ring-saffron-500'
                    : 'border-slate-200 bg-white hover:border-navy-300 hover:shadow-sm dark:border-white/10 dark:bg-navy-900 dark:hover:border-white/25'
                }`}
                aria-label={`Select ${c.className}, ${availabilityText(c)}, ${inrPlain(c.fare)}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy-900 dark:text-white">{c.classCode}</span>
                  <span
                    className={`text-[10px] font-bold uppercase ${
                      tone === 'green'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : tone === 'amber'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {availabilityText(c)}
                  </span>
                </span>
                <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{c.className}</span>
                <span className="mt-1.5 flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-navy-900 dark:text-white">{inrPlain(c.fare)}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-navy-700 dark:group-hover:text-saffron-400" aria-hidden />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Info className="h-3 w-3" aria-hidden />
            Fare shown per passenger for {passengers} passenger{passengers > 1 ? 's' : ''} · {train.from.departure ? time12(train.from.departure) : '—'} departure
          </span>
          <span>Demo availability · not an official railway feed</span>
        </div>
      </div>
    </motion.article>
  );
}
