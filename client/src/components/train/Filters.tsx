import { RotateCcw, SlidersHorizontal } from 'lucide-react';

export interface FilterState {
  departureSlots: string[];
  arrivalSlots: string[];
  types: string[];
  classes: string[];
  maxDuration: number;
  maxFare: number;
}

export const DEPARTURE_SLOTS = [
  { id: 'early', label: 'Before 6 am', from: 0, to: 360 },
  { id: 'morning', label: '6 am – 12 pm', from: 360, to: 720 },
  { id: 'afternoon', label: '12 pm – 6 pm', from: 720, to: 1080 },
  { id: 'night', label: 'After 6 pm', from: 1080, to: 1440 },
];

export const TRAIN_TYPES = ['Rajdhani', 'Shatabdi', 'Vande Bharat', 'Duronto', 'Tejas', 'Superfast', 'Express'];
export const CLASS_FILTERS = ['1A', '2A', '3A', 'CC', 'EC', 'SL', '2S'];

export const emptyFilters = (): FilterState => ({
  departureSlots: [],
  arrivalSlots: [],
  types: [],
  classes: [],
  maxDuration: 0,
  maxFare: 0,
});

interface FiltersProps {
  value: FilterState;
  onChange: (next: FilterState) => void;
  durationBounds: [number, number];
  fareBounds: [number, number];
}

export function Filters({ value, onChange, durationBounds, fareBounds }: FiltersProps) {
  const toggle = (key: 'departureSlots' | 'arrivalSlots' | 'types' | 'classes', item: string) => {
    const list = value[key];
    onChange({ ...value, [key]: list.includes(item) ? list.filter((x) => x !== item) : [...list, item] });
  };

  const activeCount =
    value.departureSlots.length +
    value.arrivalSlots.length +
    value.types.length +
    value.classes.length +
    (value.maxDuration ? 1 : 0) +
    (value.maxFare ? 1 : 0);

  return (
    <aside className="card sticky top-24 h-fit p-5" aria-label="Filter trains">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wide">
          <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filters
          {activeCount > 0 ? (
            <span className="rounded-full bg-navy-800 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-saffron-500 dark:text-navy-950">
              {activeCount}
            </span>
          ) : null}
        </h2>
        <button
          type="button"
          onClick={() => onChange(emptyFilters())}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition hover:text-navy-900 dark:hover:text-white"
        >
          <RotateCcw className="h-3 w-3" aria-hidden /> Reset
        </button>
      </div>

      <FilterGroup title="Departure time">
        {DEPARTURE_SLOTS.map((slot) => (
          <Check
            key={slot.id}
            label={slot.label}
            checked={value.departureSlots.includes(slot.id)}
            onChange={() => toggle('departureSlots', slot.id)}
          />
        ))}
      </FilterGroup>

      <FilterGroup title="Arrival time">
        {DEPARTURE_SLOTS.map((slot) => (
          <Check
            key={`arr-${slot.id}`}
            label={slot.label}
            checked={value.arrivalSlots.includes(slot.id)}
            onChange={() => toggle('arrivalSlots', slot.id)}
          />
        ))}
      </FilterGroup>

      <FilterGroup title="Train type">
        {TRAIN_TYPES.map((type) => (
          <Check
            key={type}
            label={type}
            checked={value.types.includes(type)}
            onChange={() => toggle('types', type)}
          />
        ))}
      </FilterGroup>

      <FilterGroup title="Travel class">
        <div className="flex flex-wrap gap-1.5">
          {CLASS_FILTERS.map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => toggle('classes', cls)}
              className={`chip ${value.classes.includes(cls) ? 'chip-active' : ''}`}
              aria-pressed={value.classes.includes(cls)}
            >
              {cls}
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Maximum duration">
        <input
          type="range"
          min={durationBounds[0]}
          max={durationBounds[1]}
          step={30}
          value={value.maxDuration || durationBounds[1]}
          onChange={(e) => onChange({ ...value, maxDuration: Number(e.target.value) })}
          className="w-full accent-navy-800 dark:accent-saffron-500"
          aria-label="Maximum journey duration in minutes"
        />
        <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          Up to {Math.floor((value.maxDuration || durationBounds[1]) / 60)}h{' '}
          {(value.maxDuration || durationBounds[1]) % 60}m
        </p>
      </FilterGroup>

      <FilterGroup title="Maximum fare" last>
        <input
          type="range"
          min={fareBounds[0]}
          max={fareBounds[1]}
          step={100}
          value={value.maxFare || fareBounds[1]}
          onChange={(e) => onChange({ ...value, maxFare: Number(e.target.value) })}
          className="w-full accent-navy-800 dark:accent-saffron-500"
          aria-label="Maximum fare in rupees"
        />
        <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          Up to ₹{(value.maxFare || fareBounds[1]).toLocaleString('en-IN')}
        </p>
      </FilterGroup>
    </aside>
  );
}

function FilterGroup({ title, children, last }: { title: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div className={`${last ? '' : 'mb-5 border-b border-slate-100 pb-5 dark:border-white/5'}`}>
      <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</p>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-slate-300 text-navy-800 accent-navy-800 dark:border-white/20 dark:accent-saffron-500"
      />
      {label}
    </label>
  );
}
