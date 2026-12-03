import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CalendarDays, CheckCircle2, Info, Search, Ticket, TrainFront } from 'lucide-react';
import { Badge, Button, Card, CardTitle, EmptyState, SectionHeading } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { prettyDate, statusTone } from '../lib/format';
import type { PnrEnquiry } from '../types';

export default function PnrStatus() {
  const [params] = useSearchParams();
  const [pnr, setPnr] = useState(params.get('pnr') ?? '');
  const [result, setResult] = useState<PnrEnquiry | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pnr.replace(/\D/g, '');
    if (clean.length !== 10) {
      setError('A PNR is exactly 10 digits. Please check and try again.');
      setResult(null);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.get<PnrEnquiry>(`/pnr/${clean}`, { auth: false });
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(err instanceof ApiError ? err.message : 'Could not fetch this PNR.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-3xl">
        <SectionHeading
          eyebrow="PNR enquiry"
          title="Check your PNR status"
          description="Enter the 10-digit PNR from your ticket to see passenger-wise booking and current status."
        />

        <Card>
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end" noValidate>
            <div className="flex-1">
              <label className="label" htmlFor="pnr">PNR number</label>
              <input
                id="pnr"
                inputMode="numeric"
                value={pnr}
                onChange={(e) => setPnr(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="Enter 10-digit PNR"
                className={`input font-mono text-base tracking-[0.2em] ${error ? 'input-error' : ''}`}
                maxLength={10}
                aria-describedby={error ? 'pnr-error' : undefined}
              />
              {error ? <p id="pnr-error" className="error-text">{error}</p> : null}
            </div>
            <Button type="submit" loading={loading} size="lg" icon={<Search className="h-4 w-4" aria-hidden />}>
              Get status
            </Button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Try a demo PNR:</span>
            {['4567890123', '2345678901'].map((p) => (
              <button key={p} type="button" onClick={() => setPnr(p)} className="chip font-mono">
                {p}
              </button>
            ))}
          </div>
        </Card>

        {loading ? (
          <div className="mt-6 space-y-3">
            <div className="skeleton h-24" />
            <div className="skeleton h-40" />
          </div>
        ) : null}

        {result && !loading ? (
          <div className="mt-6 space-y-4">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-lg font-bold">{result.trainNumber} · {result.trainName}</p>
                    <Badge tone={statusTone(result.bookingStatus)}>{result.bookingStatus}</Badge>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                    <span>{result.fromName} → {result.toName}</span>
                    <span className="text-slate-300">|</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {prettyDate(result.journeyDate)}
                    </span>
                    <span className="text-slate-300">|</span>
                    <span>{result.classCode} · {result.className}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">PNR</p>
                  <p className="font-mono text-lg font-extrabold tracking-wider">{result.pnr}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Chart status</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold">
                    {result.chartPrepared ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden /> Prepared
                      </>
                    ) : (
                      <>
                        <Info className="h-4 w-4 text-amber-500" aria-hidden /> Not prepared yet
                      </>
                    )}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Quota</p>
                  <p className="mt-0.5 text-sm font-bold capitalize">{result.quota.replace('_', ' ').toLowerCase()}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Data source</p>
                  <p className="mt-0.5 text-sm font-bold">{result.found ? 'Your RailSeva booking' : 'Demo generator'}</p>
                </div>
              </div>
            </Card>

            <Card padded={false} className="overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-4 dark:border-white/5">
                <h2 className="font-display text-base font-bold">Passenger-wise status</h2>
              </div>
              <div className="overflow-x-auto p-5">
                <table className="table-base min-w-[560px]">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Booking status</th>
                      <th>Current status</th>
                      <th>Coach</th>
                      <th>Berth</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.passengers.map((p) => (
                      <tr key={p.passenger}>
                        <td className="text-slate-400">{p.passenger}</td>
                        <td><Badge tone={statusTone(p.bookingStatus.split(' ')[0] ?? '')}>{p.bookingStatus}</Badge></td>
                        <td className="font-semibold">{p.currentStatus}</td>
                        <td className="font-mono">{p.coach ?? '—'}</td>
                        <td className="font-mono">
                          {p.berth ?? '—'}
                          {p.berthType ? <span className="ml-1 text-[10px] text-slate-400">{p.berthType}</span> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-start gap-2 border-t border-slate-100 bg-amber-50 px-5 py-3 text-[11px] leading-relaxed text-amber-900 dark:border-white/10 dark:bg-amber-500/10 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                {result.disclaimer}
              </div>
            </Card>

            <div className="flex flex-wrap gap-2">
              <Link to={`/live?train=${result.trainNumber}`} className="btn-outline btn-sm">
                <TrainFront className="h-3.5 w-3.5" aria-hidden /> Live running status
              </Link>
              <Link to="/bookings" className="btn-outline btn-sm">
                <Ticket className="h-3.5 w-3.5" aria-hidden /> My bookings
              </Link>
            </div>
          </div>
        ) : null}

        {!result && !loading && !error ? (
          <div className="mt-6">
            <EmptyState
              icon={<Ticket className="h-6 w-6" aria-hidden />}
              title="Your PNR status will appear here"
              description="Bookings you create in RailSeva return their real stored PNR. Any other valid 10-digit number returns demo data so you can explore the page."
            />
          </div>
        ) : null}

        <Card className="mt-6">
          <CardTitle subtitle="How PNR status works in RailSeva">Good to know</CardTitle>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            <li>• A PNR is issued when a booking is created, before payment is completed.</li>
            <li>• RAC passengers share a berth; the status upgrades only when the chart prepares.</li>
            <li>• Live railway PNR data requires an authorised provider — demo data is clearly labelled.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
