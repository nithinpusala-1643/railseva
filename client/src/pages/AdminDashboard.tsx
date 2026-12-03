import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, BarChart3, IndianRupee, RefreshCw, ShieldCheck, Ticket, TrainFront, TrendingUp, Users,
} from 'lucide-react';
import { Badge, Button, Card, CardTitle, EmptyState, Modal, SectionHeading, StatusBadge, TableSkeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import { inr, inrPlain, prettyDate, prettyDateTime, runsOnLabel, today } from '../lib/format';
import type { AdminDashboard as DashboardData, Booking, PaymentRecord, RefundRecord } from '../types';

type Tab = 'overview' | 'users' | 'trains' | 'bookings' | 'payments' | 'refunds' | 'messages' | 'audit';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users' },
  { id: 'trains', label: 'Trains' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'payments', label: 'Payments' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'messages', label: 'Inbox' },
  { id: 'audit', label: 'Audit log' },
];

interface AdminUserRow {
  id: string; name: string; email: string; phone: string | null; role: string;
  emailVerified: boolean; createdAt: string; bookings: number; spend: number;
}

interface AdminTrainRow {
  id: string; number: string; name: string; type: string; sourceCode: string; destCode: string;
  sourceName: string; destName: string; runsOn: number[]; distanceKm: number; durationMin: number;
  classes: string[]; active: boolean; stops: number;
}

interface ContactMessage {
  id: string; name: string; email: string; subject: string; message: string; status: string; createdAt: string;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('overview');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [trains, setTrains] = useState<AdminTrainRow[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [audit, setAudit] = useState<Array<{ id: string; action: string; entity: string; actorRole: string; createdAt: string; ip: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [d, u, t, b, p, r, m, a] = await Promise.all([
        api.get<DashboardData>('/admin/dashboard'),
        api.get<{ users: AdminUserRow[] }>('/admin/users'),
        api.get<{ trains: AdminTrainRow[] }>('/admin/trains'),
        api.get<{ bookings: Booking[] }>('/admin/bookings'),
        api.get<{ payments: PaymentRecord[] }>('/admin/payments'),
        api.get<{ refunds: RefundRecord[] }>('/admin/refunds'),
        api.get<{ messages: ContactMessage[] }>('/admin/messages'),
        api.get<{ logs: typeof audit }>('/admin/audit'),
      ]);
      setDashboard(d);
      setUsers(u.users);
      setTrains(t.trains);
      setBookings(b.bookings);
      setPayments(p.payments);
      setRefunds(r.refunds);
      setMessages(m.messages);
      setAudit(a.logs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const toggleTrain = async (train: AdminTrainRow) => {
    try {
      await api.patch(`/admin/trains/${train.id}/status`, { active: !train.active });
      setTrains((prev) => prev.map((t) => (t.id === train.id ? { ...t, active: !t.active } : t)));
      toast.success(train.active ? 'Train disabled' : 'Train enabled', `${train.number} ${train.name}`);
    } catch {
      toast.error('Could not update the train');
    }
  };

  const deleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.del(`/admin/users/${deleteTarget.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      toast.success('User removed', `${deleteTarget.name} has been deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Could not delete this user', err instanceof ApiError ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  };

  const filteredBookings = useMemo(
    () => (statusFilter ? bookings.filter((b) => b.status === statusFilter) : bookings),
    [bookings, statusFilter],
  );

  const maxTrend = Math.max(1, ...(dashboard?.trend.map((t) => Math.max(t.bookings, t.revenue / 500)) ?? [1]));

  return (
    <div className="container-page py-8">
      <SectionHeading
        eyebrow="Control panel"
        title="Admin dashboard"
        description={`Signed in as ${user?.name ?? 'admin'} · every endpoint here requires the ADMIN role.`}
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void loadAll()} icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden />}>
              Refresh
            </Button>
            <Link to="/" className="btn-ghost btn-sm">
              View site
            </Link>
          </div>
        }
      />

      <div className="mb-5 flex gap-1.5 overflow-x-auto no-scrollbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`chip whitespace-nowrap ${tab === t.id ? 'chip-active' : ''}`}
            aria-pressed={tab === t.id}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      ) : null}

      {loading ? (
        <Card><TableSkeleton rows={6} cols={5} /></Card>
      ) : tab === 'overview' && dashboard ? (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Registered users', value: dashboard.stats.totalUsers, icon: Users, tone: 'text-navy-700 dark:text-saffron-400' },
              { label: 'Demo bookings', value: dashboard.stats.totalBookings, icon: Ticket, tone: 'text-navy-700 dark:text-saffron-400' },
              { label: 'Simulated revenue', value: inrPlain(dashboard.stats.revenue), icon: IndianRupee, tone: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Active trains', value: `${dashboard.stats.activeTrains}/${dashboard.stats.totalTrains}`, icon: TrainFront, tone: 'text-navy-700 dark:text-saffron-400' },
            ].map((s) => (
              <Card key={s.label} className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{s.label}</p>
                  <s.icon className={`h-4 w-4 ${s.tone}`} aria-hidden />
                </div>
                <p className="mt-1.5 font-display text-2xl font-extrabold">{s.value}</p>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Card>
              <CardTitle subtitle="Bookings created and simulated revenue collected, last 7 days">
                Booking trend
              </CardTitle>
              <div className="flex h-48 items-end gap-2">
                {dashboard.trend.map((t) => {
                  const height = Math.max(4, (t.bookings / maxTrend) * 100);
                  return (
                    <div key={t.date} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-500">{t.bookings}</span>
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className="w-full rounded-t-md bg-navy-800 transition-all hover:bg-saffron-500 dark:bg-saffron-500/80 dark:hover:bg-saffron-400"
                          style={{ height: `${height}%` }}
                          title={`${t.bookings} bookings · ${inrPlain(t.revenue)}`}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {prettyDate(t.date, { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-xs dark:border-white/5">
                <span className="text-slate-500">
                  Net revenue <strong className="font-mono text-navy-900 dark:text-white">{inr(dashboard.stats.netRevenue)}</strong>
                </span>
                <span className="text-slate-500">
                  Refunded <strong className="font-mono text-navy-900 dark:text-white">{inr(dashboard.stats.refunded)}</strong>
                </span>
                <span className="text-slate-500">
                  Cancelled <strong className="font-mono text-navy-900 dark:text-white">{dashboard.stats.cancelledBookings}</strong>
                </span>
              </div>
            </Card>

            <Card>
              <CardTitle subtitle="Every booking in the store">Status breakdown</CardTitle>
              <div className="space-y-2.5">
                {dashboard.statusBreakdown.map((s) => {
                  const pct = dashboard.stats.totalBookings ? (s.count / dashboard.stats.totalBookings) * 100 : 0;
                  return (
                    <div key={s.status}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-semibold">{s.status}</span>
                        <span className="text-slate-500">{s.count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-navy-700 dark:bg-saffron-500"
                          style={{ width: `${Math.max(pct, s.count > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500 dark:bg-white/5 dark:text-slate-400">
                Data provider: <strong>{dashboard.provider.provider}</strong> · mode{' '}
                <strong>{dashboard.provider.mode}</strong>
                {dashboard.provider.demo ? ' (demo dataset)' : ' (authorised feed)'}
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card padded={false} className="overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-4 dark:border-white/5">
                <h3 className="font-display text-base font-bold">Recent bookings</h3>
              </div>
              <div className="overflow-x-auto p-4">
                <table className="table-base min-w-[520px]">
                  <thead>
                    <tr><th>PNR</th><th>Train</th><th>Date</th><th>Amount</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {dashboard.recentBookings.map((b) => (
                      <tr key={b.id}>
                        <td className="font-mono text-xs font-bold">{b.pnr}</td>
                        <td className="text-xs">{b.trainNumber}</td>
                        <td className="text-xs">{prettyDate(b.journeyDate, { day: 'numeric', month: 'short' })}</td>
                        <td className="font-mono text-xs">{inrPlain(b.fare.totalFare)}</td>
                        <td><StatusBadge status={b.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card padded={false} className="overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-4 dark:border-white/5">
                <h3 className="font-display text-base font-bold">Top routes</h3>
              </div>
              <div className="p-5">
                {dashboard.topRoutes.length === 0 ? (
                  <p className="text-sm text-slate-500">No bookings yet.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {dashboard.topRoutes.map((r, i) => (
                      <li key={r.route} className="flex items-center gap-3">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-navy-50 text-[11px] font-bold text-navy-700 dark:bg-white/5 dark:text-saffron-400">
                          {i + 1}
                        </span>
                        <span className="flex-1 text-sm font-semibold">{r.route}</span>
                        <span className="text-xs text-slate-500">{r.count} booking{r.count > 1 ? 's' : ''}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          </div>
        </div>
      ) : tab === 'users' ? (
        <Card padded={false} className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/5">
            <h3 className="font-display text-base font-bold">Users ({users.length})</h3>
            <Badge tone="slate">Role-based access</Badge>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="table-base min-w-[720px]">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Bookings</th><th>Spend</th><th>Joined</th><th /></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="font-semibold">{u.name}</td>
                    <td className="text-xs text-slate-500">{u.email}</td>
                    <td><Badge tone={u.role === 'ADMIN' ? 'blue' : 'slate'}>{u.role}</Badge></td>
                    <td>{u.bookings}</td>
                    <td className="font-mono text-xs">{inrPlain(u.spend)}</td>
                    <td className="text-xs text-slate-500">{prettyDate(u.createdAt.slice(0, 10), { day: 'numeric', month: 'short', year: '2-digit' })}</td>
                    <td className="text-right">
                      {u.role !== 'ADMIN' ? (
                        <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(u)}>
                          Delete
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : tab === 'trains' ? (
        <Card padded={false} className="overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-white/5">
            <h3 className="font-display text-base font-bold">Train catalogue ({trains.length})</h3>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="table-base min-w-[820px]">
              <thead>
                <tr><th>Number</th><th>Name</th><th>Type</th><th>Route</th><th>Classes</th><th>Runs</th><th>Status</th><th /></tr>
              </thead>
              <tbody>
                {trains.map((t) => (
                  <tr key={t.id}>
                    <td className="font-mono text-xs font-bold">{t.number}</td>
                    <td className="text-sm font-semibold">{t.name}</td>
                    <td><Badge tone="blue">{t.type}</Badge></td>
                    <td className="text-xs">{t.sourceCode} → {t.destCode}</td>
                    <td className="text-xs">{t.classes.join(', ')}</td>
                    <td className="text-xs">{runsOnLabel(t.runsOn)}</td>
                    <td><Badge tone={t.active ? 'green' : 'red'}>{t.active ? 'Active' : 'Disabled'}</Badge></td>
                    <td className="text-right">
                      <Button size="sm" variant="outline" onClick={() => toggleTrain(t)}>
                        {t.active ? 'Disable' : 'Enable'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : tab === 'bookings' ? (
        <Card padded={false} className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 dark:border-white/5">
            <h3 className="font-display text-base font-bold">Bookings ({filteredBookings.length})</h3>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto py-1.5 text-xs">
              <option value="">All statuses</option>
              {['CONFIRMED', 'RAC', 'WAITLIST', 'CANCELLED', 'COMPLETED'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="table-base min-w-[860px]">
              <thead>
                <tr><th>PNR</th><th>Train</th><th>Route</th><th>Date</th><th>Pax</th><th>Amount</th><th>Payment</th><th>Status</th></tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="font-mono text-xs font-bold">{b.pnr}</td>
                    <td className="text-xs">{b.trainNumber} {b.trainName}</td>
                    <td className="text-xs">{b.fromCode} → {b.toCode}</td>
                    <td className="text-xs">{prettyDate(b.journeyDate, { day: 'numeric', month: 'short' })}</td>
                    <td>{b.passengers.length}</td>
                    <td className="font-mono text-xs">{inrPlain(b.fare.totalFare)}</td>
                    <td><Badge tone={b.payment?.status === 'PAID' ? 'green' : b.payment?.status === 'REFUNDED' ? 'blue' : 'amber'}>{b.payment?.status ?? 'NONE'}</Badge></td>
                    <td><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : tab === 'payments' ? (
        <Card padded={false} className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/5">
            <h3 className="font-display text-base font-bold">Payment records ({payments.length})</h3>
            <Badge tone="amber">Simulated gateway</Badge>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="table-base min-w-[720px]">
              <thead>
                <tr><th>Order</th><th>Method</th><th>Amount</th><th>Provider</th><th>Status</th><th>Created</th></tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs">{p.orderId.slice(0, 22)}…</td>
                    <td className="text-xs">{p.method}</td>
                    <td className="font-mono text-xs">{inrPlain(p.amount)}</td>
                    <td className="text-xs">{p.provider}</td>
                    <td><Badge tone={p.status === 'PAID' ? 'green' : p.status === 'FAILED' ? 'red' : p.status === 'REFUNDED' ? 'blue' : 'amber'}>{p.status}</Badge></td>
                    <td className="text-xs text-slate-500">{prettyDateTime(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : tab === 'refunds' ? (
        <Card padded={false} className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/5">
            <h3 className="font-display text-base font-bold">Refund tracking ({refunds.length})</h3>
            <span className="text-xs font-semibold text-slate-500">
              Total {inrPlain(refunds.reduce((s, r) => s + r.amount, 0))}
            </span>
          </div>
          {refunds.length === 0 ? (
            <div className="p-6">
              <EmptyState title="No refunds yet" description="Cancel a booking to see the refund trail here." />
            </div>
          ) : (
            <div className="overflow-x-auto p-4">
              <table className="table-base min-w-[680px]">
                <thead><tr><th>Booking</th><th>Amount</th><th>Status</th><th>Reason</th><th>Processed</th></tr></thead>
                <tbody>
                  {refunds.map((r) => (
                    <tr key={r.id}>
                      <td className="font-mono text-xs">{r.bookingId}</td>
                      <td className="font-mono text-xs">{inrPlain(r.amount)}</td>
                      <td><Badge tone={r.status === 'PROCESSED' ? 'green' : r.status === 'FAILED' ? 'red' : 'amber'}>{r.status}</Badge></td>
                      <td className="text-xs">{r.reason}</td>
                      <td className="text-xs text-slate-500">{r.processedAt ? prettyDateTime(r.processedAt) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : tab === 'messages' ? (
        <Card padded={false} className="overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-white/5">
            <h3 className="font-display text-base font-bold">Contact inbox ({messages.length})</h3>
          </div>
          {messages.length === 0 ? (
            <div className="p-6"><EmptyState title="Inbox is empty" description="Messages sent from the contact page land here." /></div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-white/5">
              {messages.map((m) => (
                <li key={m.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold">{m.subject}</p>
                    <Badge tone={m.status === 'OPEN' ? 'amber' : 'green'}>{m.status}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{m.name} · {m.email} · {prettyDateTime(m.createdAt)}</p>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{m.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : (
        <Card padded={false} className="overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-white/5">
            <h3 className="font-display text-base font-bold">Audit log (latest {audit.length})</h3>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="table-base min-w-[620px]">
              <thead><tr><th>Action</th><th>Entity</th><th>Actor role</th><th>IP</th><th>When</th></tr></thead>
              <tbody>
                {audit.map((a) => (
                  <tr key={a.id}>
                    <td className="font-mono text-xs font-semibold">{a.action}</td>
                    <td className="text-xs">{a.entity}</td>
                    <td><Badge tone={a.actorRole === 'ADMIN' ? 'blue' : 'slate'}>{a.actorRole}</Badge></td>
                    <td className="font-mono text-[11px] text-slate-500">{a.ip ?? '—'}</td>
                    <td className="text-xs text-slate-500">{prettyDateTime(a.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, label: 'Role-based authorisation', body: 'Every /api/admin/* route rejects non-admin tokens with 403.' },
          { icon: Activity, label: 'Audit trail', body: 'Logins, bookings, cancellations and admin actions are recorded.' },
          { icon: TrendingUp, label: 'Demo analytics', body: `Figures are simulated for ${prettyDate(today())} and reset with the in-memory store.` },
        ].map((c) => (
          <Card key={c.label} className="p-4">
            <c.icon className="h-4 w-4 text-navy-600 dark:text-saffron-400" aria-hidden />
            <p className="mt-2 text-sm font-bold">{c.label}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{c.body}</p>
          </Card>
        ))}
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500 dark:text-slate-400">
        <BarChart3 className="h-3.5 w-3.5" aria-hidden /> Admin analytics reflect demo data only — no real railway figures.
      </p>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this user?"
        description={deleteTarget ? `${deleteTarget.name} · ${deleteTarget.email}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={deleteUser}>Delete user</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Their bookings, saved passengers and notifications are removed with the account. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
