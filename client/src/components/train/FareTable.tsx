import type { FareBreakdown } from '../../types';
import { inr } from '../../lib/format';

export function FareTable({ fare, passengers }: { fare: FareBreakdown; passengers: number }) {
  const lines: Array<{ label: string; value: number; muted?: boolean }> = [
    { label: `Base fare (${passengers} × ${inr(fare.perPassenger)})`, value: fare.baseFare },
    { label: 'Reservation charge', value: fare.reservationFee },
    { label: 'Superfast / premium surcharge', value: fare.superfastFee, muted: fare.superfastFee === 0 },
    { label: 'GST (5% on AC fare)', value: fare.gst, muted: fare.gst === 0 },
    { label: 'Convenience fee', value: fare.convenienceFee },
  ];

  return (
    <div>
      <dl className="space-y-2 text-sm">
        {lines.map((line) => (
          <div key={line.label} className="flex items-baseline justify-between gap-4">
            <dt className={line.muted ? 'text-slate-400' : 'text-slate-600 dark:text-slate-300'}>{line.label}</dt>
            <dd className={`font-mono ${line.muted ? 'text-slate-400' : 'font-semibold text-navy-900 dark:text-white'}`}>
              {inr(line.value)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-slate-300 pt-3 dark:border-white/15">
        <span className="text-sm font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
          Total payable
        </span>
        <span className="font-mono text-xl font-extrabold text-navy-900 dark:text-white">{inr(fare.totalFare)}</span>
      </div>
    </div>
  );
}
