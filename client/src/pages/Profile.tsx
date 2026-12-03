import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CreditCard, Save, Trash2, UserPlus, Users } from 'lucide-react';
import { Badge, Button, Card, CardTitle, Field, Input, Modal, SectionHeading, Select, TableSkeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import { BERTH_LABEL, GENDER_LABEL, initials, prettyDate, relativeTime } from '../lib/format';
import type { AppNotification, BerthPreference, Gender, SavedPassenger } from '../types';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);

  const [passengers, setPassengers] = useState<SavedPassenger[]>([]);
  const [loadingPassengers, setLoadingPassengers] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [newPassenger, setNewPassenger] = useState({
    name: '', age: '', gender: 'MALE' as Gender, berthPreference: 'NO_PREFERENCE' as BerthPreference, nationality: 'Indian',
  });
  const [passengerError, setPassengerError] = useState('');
  const [savingPassenger, setSavingPassenger] = useState(false);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadPassengers = () => {
    setLoadingPassengers(true);
    api
      .get<{ passengers: SavedPassenger[] }>('/auth/passengers')
      .then((res) => setPassengers(res.passengers))
      .catch(() => undefined)
      .finally(() => setLoadingPassengers(false));
  };

  useEffect(() => {
    loadPassengers();
    api
      .get<{ notifications: AppNotification[] }>('/auth/notifications')
      .then((res) => setNotifications(res.notifications.slice(0, 5)))
      .catch(() => undefined);
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Enter your full name');
      return;
    }
    if (phone && !/^[0-9+\-\s]{10,15}$/.test(phone)) {
      toast.error('Enter a valid mobile number');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() || null });
      toast.success('Profile updated', 'Your details are saved.');
    } catch (err) {
      toast.error('Could not save', err instanceof ApiError ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const addPassenger = async () => {
    const age = Number(newPassenger.age);
    if (newPassenger.name.trim().length < 2) return setPassengerError('Enter the passenger name');
    if (!age || age < 1 || age > 120) return setPassengerError('Enter an age between 1 and 120');
    setPassengerError('');
    setSavingPassenger(true);
    try {
      const res = await api.post<{ passenger: SavedPassenger }>('/auth/passengers', {
        name: newPassenger.name.trim(),
        age,
        gender: newPassenger.gender,
        berthPreference: newPassenger.berthPreference,
        nationality: newPassenger.nationality || 'Indian',
        seniorCitizen: age >= 60,
      });
      setPassengers((prev) => [...prev, res.passenger]);
      setAddOpen(false);
      setNewPassenger({ name: '', age: '', gender: 'MALE', berthPreference: 'NO_PREFERENCE', nationality: 'Indian' });
      toast.success('Passenger saved', 'You can add them in one tap at booking.');
    } catch (err) {
      setPassengerError(err instanceof ApiError ? err.message : 'Could not save this passenger.');
    } finally {
      setSavingPassenger(false);
    }
  };

  const removePassenger = async (id: string) => {
    try {
      await api.del(`/auth/passengers/${id}`);
      setPassengers((prev) => prev.filter((p) => p.id !== id));
      toast.success('Passenger removed');
    } catch {
      toast.error('Could not remove this passenger');
    }
  };

  if (!user) return null;

  return (
    <div className="container-page py-8">
      <SectionHeading eyebrow="My account" title="Profile & settings" description="Manage your details, saved passengers and preferences." />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <div className="mb-5 flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-800 text-lg font-extrabold text-white dark:bg-saffron-500 dark:text-navy-950">
                {initials(user.name)}
              </span>
              <div>
                <p className="font-display text-lg font-bold">{user.name}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
                <div className="mt-1 flex gap-1.5">
                  <Badge tone={user.role === 'ADMIN' ? 'blue' : 'slate'}>{user.role}</Badge>
                  <Badge tone={user.emailVerified ? 'green' : 'amber'}>{user.emailVerified ? 'Verified' : 'Unverified'}</Badge>
                </div>
              </div>
            </div>

            <form onSubmit={saveProfile} className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" htmlFor="profile-name" required>
                <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Mobile number" htmlFor="profile-phone">
                <Input id="profile-phone" value={phone ?? ''} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" />
              </Field>
              <Field label="Email address" htmlFor="profile-email" hint="Email changes need re-verification and are disabled in the demo.">
                <Input id="profile-email" value={user.email} disabled />
              </Field>
              <Field label="Member since" htmlFor="profile-since">
                <Input id="profile-since" value={prettyDate(user.createdAt.slice(0, 10))} disabled />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" loading={saving} icon={<Save className="h-4 w-4" aria-hidden />}>
                  Save changes
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <CardTitle subtitle="Reuse details at booking — no retyping">Saved passengers</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setAddOpen(true)} icon={<UserPlus className="h-3.5 w-3.5" aria-hidden />}>
                Add
              </Button>
            </div>
            {loadingPassengers ? (
              <TableSkeleton rows={3} cols={4} />
            ) : passengers.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-white/5 dark:text-slate-400">
                No saved passengers yet. Add family members to book faster.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-white/5">
                {passengers.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {p.name} <span className="font-normal text-slate-500">· {p.age} yrs · {GENDER_LABEL[p.gender]}</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {BERTH_LABEL[p.berthPreference]} · {p.nationality}
                        {p.seniorCitizen ? ' · senior citizen' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePassenger(p.id)}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                      aria-label={`Remove ${p.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardTitle subtitle="The latest activity on your account">Recent notifications</CardTitle>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Nothing yet.</p>
            ) : (
              <ul className="space-y-3">
                {notifications.map((n) => (
                  <li key={n.id} className="flex gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700 dark:bg-white/5 dark:text-saffron-400">
                      <Bell className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{n.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{n.body}</p>
                      <p className="mt-0.5 text-[10px] uppercase tracking-wide text-slate-400">{relativeTime(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardTitle>Appearance</CardTitle>
            <div className="flex gap-2">
              {(['light', 'dark'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`chip flex-1 justify-center capitalize ${theme === t ? 'chip-active' : ''}`}
                  aria-pressed={theme === t}
                >
                  {t} mode
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <CardTitle subtitle="Only tokenised references are kept">Payment preferences</CardTitle>
            <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              RailSeva stores the payment method and order reference of each booking, never a card number, CVV or UPI
              PIN. There is nothing sensitive to manage here.
            </div>
            <Link to="/bookings" className="btn-outline btn-sm mt-3 w-full">
              View transactions
            </Link>
          </Card>

          <Card>
            <CardTitle>Account</CardTitle>
            <div className="space-y-2">
              <Link to="/bookings" className="btn-outline w-full justify-start">
                <Users className="h-4 w-4" aria-hidden /> My bookings
              </Link>
              <Link to="/help" className="btn-ghost w-full justify-start">
                Help & support
              </Link>
              <Link to="/legal/privacy" className="btn-ghost w-full justify-start">
                Privacy policy
              </Link>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add a saved passenger"
        description="Details are reused at booking and can be edited then."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button loading={savingPassenger} onClick={addPassenger}>Save passenger</Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name" htmlFor="np-name" required className="sm:col-span-2">
            <Input id="np-name" value={newPassenger.name} onChange={(e) => setNewPassenger({ ...newPassenger, name: e.target.value })} />
          </Field>
          <Field label="Age" htmlFor="np-age" required>
            <Input id="np-age" type="number" min={1} max={120} value={newPassenger.age} onChange={(e) => setNewPassenger({ ...newPassenger, age: e.target.value })} />
          </Field>
          <Field label="Gender" htmlFor="np-gender">
            <Select
              id="np-gender"
              value={newPassenger.gender}
              onChange={(e) => setNewPassenger({ ...newPassenger, gender: e.target.value as Gender })}
              options={Object.entries(GENDER_LABEL).map(([value, label]) => ({ value, label }))}
            />
          </Field>
          <Field label="Berth preference" htmlFor="np-berth" className="sm:col-span-2">
            <Select
              id="np-berth"
              value={newPassenger.berthPreference}
              onChange={(e) => setNewPassenger({ ...newPassenger, berthPreference: e.target.value as BerthPreference })}
              options={Object.entries(BERTH_LABEL).map(([value, label]) => ({ value, label }))}
            />
          </Field>
          {passengerError ? <p className="error-text sm:col-span-2">{passengerError}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
