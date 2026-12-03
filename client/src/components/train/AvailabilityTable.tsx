import { ArrowRight, Info } from 'lucide-react';
import type { AvailabilityRow, Quota } from '../../types';
import { availabilityText, inrPlain, statusTone } from '../../lib/format';
import { Badge, Button } from '../ui';

export function AvailabilityTable({
  rows,
  quota,
  onSelect,
  selected,
  passengers,
}: {
  rows: AvailabilityRow[];
  quota: Quota;
  onSelect: (row: AvailabilityRow) => void;
  selected?: string;
  passengers: number;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="table-base min-w-[720px]">
        <thead>
          <tr>
            <th>Class</th>
            <th>Availability</th>
            <th>Fare / passenger</th>
            <th>Total ({passengers})</th>
            <th className="text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const tone = statusTone(row.status);
            const short = row.status === 'AVAILABLE' && row.availableSeats < passengers;
            return (
              <tr key={row.classCode} className={selected === row.classCode ? 'bg-navy-50/60 dark:bg-white/5' : ''}>
                <td>
                  <p className="font-bold text-navy-900 dark:text-white">{row.classCode}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{row.className}</p>
                </td>
                <td>
                  <Badge tone={tone}>{availabilityText(row)}</Badge>
                  {row.status === 'RAC' ? (
                    <p className="mt-1 text-[11px] text-slate-500">Shared berth until confirmation</p>
                  ) : null}
                  {short ? (
                    <p className="mt-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      Only {row.availableSeats} left
                    </p>
                  ) : null}
                </td>
                <td className="font-mono font-semibold">{inrPlain(row.fare)}</td>
                <td className="font-mono font-bold text-navy-900 dark:text-white">{inrPlain(row.fareBreakdown.totalFare)}</td>
                <td className="text-right">
                  <Button
                    size="sm"
                    variant={selected === row.classCode ? 'primary' : 'outline'}
                    onClick={() => onSelect(row)}
                    disabled={!row.canBook}
                    iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden />}
                  >
                    {selected === row.classCode ? 'Selected' : 'Select'}
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
        Availability is generated demo data for the {quota.replace('_', ' ').toLowerCase()} quota. Waitlisted and RAC
        tickets are only confirmed when the chart prepares with a cleared position.
      </p>
    </div>
  );
}
