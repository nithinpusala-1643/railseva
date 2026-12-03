import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, Search, Users } from 'lucide-react';
import { StationInput } from './ui/StationInput';
import { Button } from './ui';
import { CLASS_LABEL, QUOTA_LABEL, today } from '../lib/format';
import type { ClassCode, Quota, Station } from '../types';

const CLASS_OPTIONS = Object.entries(CLASS_LABEL).map(([value, label]) => ({ value, label: `${value} — ${label}` }));
const QUOTA_OPTIONS = Object.entries(QUOTA_LABEL).map(([value, label]) => ({ value, label }));

interface SearchWidgetProps {
  initial?: {
    from?: string;
    to?: string;
    date?: string;
    classCode?: ClassCode | '';
    quota?: Quota;
    passengers?: number;
  };
  /** Kept for API compatibility; the widget uses one responsive grid everywhere. */
  compact?: boolean;
}

export function SearchWidget({ initial }: SearchWidgetProps) {
  const navigate = useNavigate();
  const [from, setFrom] = useState(initial?.from ?? '');
  const [to, setTo] = useState(initial?.to ?? '');
  const [date, setDate] = useState(initial?.date ?? today());
  const [classCode, setClassCode] = useState<ClassCode | ''>(initial?.classCode ?? '');
  const [quota, setQuota] = useState<Quota>(initial?.quota ?? 'GENERAL');
  const [passengers, setPassengers] = useState(initial?.passengers ?? 1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!from) next.from = 'Choose a boarding station';
    if (!to) next.to = 'Choose a destination station';
    if (from && to && from === to) next.to = 'Destination must differ from boarding station';
    if (!date) next.date = 'Pick a journey date';
    else if (date < today()) next.date = 'Journey date cannot be in the past';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const params = new URLSearchParams({
      from,
      to,
      date,
      quota,
      passengers: String(passengers),
      ...(classCode ? { class: classCode } : {}),
    });
    navigate(`/trains?${params.toString()}`);
  };

  return (
    <form onSubmit={submit} className="w-full" noValidate>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <StationInput
            label="From"
            value={from}
            onChange={(s: Station | null) => {
              setFrom(s?.code ?? '');
              setErrors((prev) => ({ ...prev, from: '' }));
            }}
            error={errors.from}
            placeholder="Boarding station"
          />
        </div>

        <div className="flex items-end justify-center sm:col-span-2 lg:col-span-1">
          <button
            type="button"
            onClick={swap}
            className="mb-0.5 rounded-xl border border-slate-200 bg-white p-2.5 text-navy-700 shadow-sm transition hover:rotate-180 hover:border-navy-300 hover:text-navy-900 dark:border-white/15 dark:bg-navy-900 dark:text-slate-200"
            aria-label="Swap boarding and destination stations"
            title="Swap stations"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="lg:col-span-4">
          <StationInput
            label="To"
            value={to}
            onChange={(s: Station | null) => {
              setTo(s?.code ?? '');
              setErrors((prev) => ({ ...prev, to: '' }));
            }}
            error={errors.to}
            placeholder="Destination station"
          />
        </div>

        <div className="lg:col-span-3">
          <label className="label" htmlFor="journey-date">
            Journey date
          </label>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              id="journey-date"
              type="date"
              value={date}
              min={today()}
              onChange={(e) => setDate(e.target.value)}
              className={`input pl-9 ${errors.date ? 'input-error' : ''}`}
            />
          </div>
          {errors.date ? <p className="error-text">{errors.date}</p> : null}
        </div>

        <div className="lg:col-span-3">
          <label className="label" htmlFor="travel-class">
            Class
          </label>
          <select
            id="travel-class"
            value={classCode}
            onChange={(e) => setClassCode(e.target.value as ClassCode | '')}
            className="input"
          >
            <option value="">All classes</option>
            {CLASS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label className="label" htmlFor="quota">
            Quota
          </label>
          <select id="quota" value={quota} onChange={(e) => setQuota(e.target.value as Quota)} className="input">
            {QUOTA_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="label" htmlFor="passenger-count">
            Passengers
          </label>
          <div className="relative">
            <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <select
              id="passenger-count"
              value={passengers}
              onChange={(e) => setPassengers(Number(e.target.value))}
              className="input pl-9"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} passenger{n > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-end sm:col-span-2 lg:col-span-4">
          <Button type="submit" variant="accent" size="lg" fullWidth icon={<Search className="h-4 w-4" aria-hidden />}>
            Search trains
          </Button>
        </div>
      </div>
    </form>
  );
}
