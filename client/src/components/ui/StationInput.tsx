import { useEffect, useId, useRef, useState } from 'react';
import { MapPin, TrainFront, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { Station } from '../../types';

interface StationInputProps {
  label: string;
  value: string;
  onChange: (station: Station | null) => void;
  placeholder?: string;
  error?: string;
  id?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}

/**
 * Station picker with type-ahead. Accepts a station code, name or city and
 * resolves to a canonical station code — the API only ever receives the code.
 */
export function StationInput({
  label,
  value,
  onChange,
  placeholder = 'Station name or code',
  error,
  id,
  disabled,
  autoFocus,
}: StationInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Station[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!value) {
      setSelectedLabel('');
      return;
    }
    if (selectedLabel) return;
    let cancelled = false;
    api
      .get<{ stations: Station[] }>(`/stations?q=${encodeURIComponent(value)}&limit=5`)
      .then((res) => {
        if (cancelled) return;
        const match = res.stations.find((s) => s.code === value);
        if (match) setSelectedLabel(`${match.name} (${match.code})`);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get<{ stations: Station[] }>(
          `/stations?q=${encodeURIComponent(query)}&limit=8`,
          { signal: controller.signal },
        );
        setResults(res.stations);
        setActive(0);
      } catch {
        /* aborted or offline */
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, open]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const select = (station: Station) => {
    onChange(station);
    setSelectedLabel(`${station.name} (${station.code})`);
    setQuery('');
    setOpen(false);
  };

  const clear = () => {
    onChange(null);
    setSelectedLabel('');
    setQuery('');
  };

  const displayValue = open ? query : selectedLabel;

  return (
    <div className="relative" ref={containerRef}>
      <label className="label" htmlFor={inputId}>
        {label}
      </label>
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          id={inputId}
          className={`input pl-9 pr-9 ${error ? 'input-error' : ''}`}
          value={displayValue}
          placeholder={placeholder}
          autoComplete="off"
          autoFocus={autoFocus}
          disabled={disabled}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${inputId}-listbox`}
          aria-autocomplete="list"
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedLabel('');
            setOpen(true);
            if (!e.target.value) onChange(null);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              setActive((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === 'Enter' && open && results[active]) {
              e.preventDefault();
              select(results[active]);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
        />
        {value ? (
          <button
            type="button"
            onClick={clear}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:text-slate-700 dark:hover:text-white"
            aria-label={`Clear ${label}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {error ? <p className="error-text">{error}</p> : null}

      {open ? (
        <div
          id={`${inputId}-listbox`}
          role="listbox"
          className="absolute z-40 mt-1.5 max-h-72 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lift dark:border-white/10 dark:bg-navy-900"
        >
          {loading && results.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-slate-500">Searching stations…</p>
          ) : null}
          {!loading && results.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-slate-500">No station matches “{query}”.</p>
          ) : null}
          {results.map((station, i) => (
            <button
              key={station.code}
              type="button"
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => select(station)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                i === active ? 'bg-navy-50 dark:bg-white/10' : ''
              }`}
            >
              <TrainFront className="h-4 w-4 shrink-0 text-navy-400" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-navy-900 dark:text-white">{station.name}</span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                  {station.city}, {station.state}
                </span>
              </span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                {station.code}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
