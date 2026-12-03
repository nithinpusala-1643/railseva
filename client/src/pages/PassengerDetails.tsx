import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Plus, Trash2, UserPlus, Users } from 'lucide-react';
import { Button, Card, CardTitle, Field, Input, Select } from '../components/ui';
import { useBooking } from '../context/BookingContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { BERTH_LABEL, GENDER_LABEL, inrPlain, prettyDate, time12 } from '../lib/format';
import type { BerthPreference, Gender, PassengerInput, SavedPassenger } from '../types';

const emptyPassenger = (): PassengerInput => ({
  name: '',
  age: 0,
  gender: 'MALE',
  berthPreference: 'NO_PREFERENCE',
  nationality: 'Indian',
  seniorCitizen: false,
});

export default function PassengerDetails() {
  const navigate = useNavigate();
  const { selection, draft, setDraft } = useBooking();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [passengers, setPassengers] = useState<PassengerInput[]>(
    draft.passengers.length ? draft.passengers : [emptyPassenger()],
  );
  const [contact, setContact] = useState(draft.contact);
  const [boardingPoint, setBoardingPoint] = useState(draft.boardingPoint || selection?.fromName || '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<SavedPassenger[]>([]);

  useEffect(() => {
    if (!selection) navigate('/trains', { replace: true });
  }, [selection, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      api
        .get<{ passengers: SavedPassenger[] }>('/auth/passengers')
        .then((res) => setSaved(res.passengers))
        .catch(() => undefined);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (user && !contact.name) {
      setContact({ name: user.name, email: user.email, phone: user.phone ?? '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!selection) return null;

  const update = (index: number, patch: Partial<PassengerInput>) => {
    setPassengers((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  };

  const addPassenger = () => {
    if (passengers.length >= 6) {
      toast.info('Six passengers maximum', 'Split a larger group into a second booking.');
      return;
    }
    setPassengers((prev) => [...prev, emptyPassenger()]);
  };

  const removePassenger = (index: number) => {
    if (passengers.length === 1) {
      toast.info('At least one passenger', 'A booking needs one traveller.');
      return;
    }
    setPassengers((prev) => prev.filter((_, i) => i !== index));
  };

  const addSaved = (p: SavedPassenger) => {
    if (passengers.length >= 6) return;
    const next = { ...p, age: p.age } as PassengerInput;
    const firstEmpty = passengers.findIndex((x) => !x.name.trim());
    if (firstEmpty >= 0) {
      setPassengers((prev) => prev.map((x, i) => (i === firstEmpty ? next : x)));
    } else {
      setPassengers((prev) => [...prev, next]);
    }
    toast.success(`${p.name} added`, 'Check the details before continuing.');
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    passengers.forEach((p, i) => {
      if (p.name.trim().length < 2) next[`name-${i}`] = 'Enter the passenger name as on their ID';
      if (!p.age || p.age < 1 || p.age > 120) next[`age-${i}`] = 'Enter an age between 1 and 120';
      if (p.age > 0 && p.age < 5 && p.gender === 'MALE') next[`age-${i}`] = 'Check the age — infants travel on a child fare';
    });
    if (contact.name.trim().length < 2) next.contactName = 'Contact name is required';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.email)) next.contactEmail = 'Enter a valid email for your ticket';
    if (!/^[0-9+\-\s]{10,15}$/.test(contact.phone)) next.contactPhone = 'Enter a 10-digit mobile number';
    if (selection.quota === 'LADIES' && passengers.some((p) => p.gender !== 'FEMALE'))
      next.quota = 'The ladies quota is only for female passengers';
    if (selection.quota === 'SENIOR_CITIZEN' && passengers.some((p) => p.age < 58))
      next.quota = 'Every passenger must be 58 or older for the senior citizen quota';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Check the highlighted fields', 'Some passenger details need attention.');
      return;
    }
    setDraft({
      passengers: passengers.map((p) => ({ ...p, seniorCitizen: p.age >= 60 || p.seniorCitizen })),
      contact,
      boardingPoint,
    });
    navigate('/booking/review');
  };

  const total = selection.farePerPassenger * passengers.length;

  return (
    <form onSubmit={submit} className="container-page py-8" noValidate>
      <Link to={`/trains/${selection.trainId}/availability`} className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to availability
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {errors.quota ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {errors.quota}
            </div>
          ) : null}

          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <CardTitle subtitle="Names must match the photo ID carried while travelling">
                Passenger details
              </CardTitle>
              <span className="text-xs font-semibold text-slate-500">{passengers.length}/6</span>
            </div>

            <div className="space-y-5">
              {passengers.map((p, i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Passenger {i + 1}</p>
                    {passengers.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removePassenger(i)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 transition hover:underline dark:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                      </button>
                    ) : null}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Full name" htmlFor={`name-${i}`} error={errors[`name-${i}`]} required className="sm:col-span-2">
                      <Input
                        id={`name-${i}`}
                        value={p.name}
                        onChange={(e) => update(i, { name: e.target.value })}
                        placeholder="As printed on the ID"
                        error={Boolean(errors[`name-${i}`])}
                      />
                    </Field>

                    <Field label="Age" htmlFor={`age-${i}`} error={errors[`age-${i}`]} required>
                      <Input
                        id={`age-${i}`}
                        type="number"
                        min={1}
                        max={120}
                        value={p.age || ''}
                        onChange={(e) => update(i, { age: Number(e.target.value) })}
                        error={Boolean(errors[`age-${i}`])}
                      />
                    </Field>

                    <Field label="Gender" htmlFor={`gender-${i}`} required>
                      <Select
                        id={`gender-${i}`}
                        value={p.gender}
                        onChange={(e) => update(i, { gender: e.target.value as Gender })}
                        options={Object.entries(GENDER_LABEL).map(([value, label]) => ({ value, label }))}
                      />
                    </Field>

                    <Field label="Berth preference" htmlFor={`berth-${i}`}>
                      <Select
                        id={`berth-${i}`}
                        value={p.berthPreference}
                        onChange={(e) => update(i, { berthPreference: e.target.value as BerthPreference })}
                        options={Object.entries(BERTH_LABEL).map(([value, label]) => ({ value, label }))}
                      />
                    </Field>

                    <Field label="Nationality" htmlFor={`nat-${i}`}>
                      <Input id={`nat-${i}`} value={p.nationality} onChange={(e) => update(i, { nationality: e.target.value })} />
                    </Field>

                    <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={p.seniorCitizen || p.age >= 60}
                        onChange={(e) => update(i, { seniorCitizen: e.target.checked })}
                        disabled={p.age >= 60}
                        className="h-4 w-4 rounded border-slate-300 accent-navy-800 dark:border-white/20 dark:accent-saffron-500"
                      />
                      Senior citizen (58+) — lower berth preference where available
                      {p.age >= 60 ? <span className="text-xs text-slate-400">· set automatically</span> : null}
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={addPassenger} icon={<Plus className="h-4 w-4" aria-hidden />} disabled={passengers.length >= 6}>
                Add passenger
              </Button>
              {saved.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-500">Saved:</span>
                  {saved.map((s) => (
                    <button key={s.id} type="button" onClick={() => addSaved(s)} className="chip">
                      <UserPlus className="h-3 w-3" aria-hidden /> {s.name.split(' ')[0]} ({s.age})
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </Card>

          <Card>
            <CardTitle subtitle="The ticket and all updates go to this contact">Contact details</CardTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Contact name" htmlFor="contact-name" error={errors.contactName} required>
                <Input
                  id="contact-name"
                  value={contact.name}
                  onChange={(e) => setContact({ ...contact, name: e.target.value })}
                  error={Boolean(errors.contactName)}
                />
              </Field>
              <Field label="Mobile number" htmlFor="contact-phone" error={errors.contactPhone} required>
                <Input
                  id="contact-phone"
                  type="tel"
                  value={contact.phone}
                  onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                  placeholder="98765 43210"
                  error={Boolean(errors.contactPhone)}
                />
              </Field>
              <Field label="Email address" htmlFor="contact-email" error={errors.contactEmail} required className="sm:col-span-2">
                <Input
                  id="contact-email"
                  type="email"
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  error={Boolean(errors.contactEmail)}
                />
              </Field>
              <Field label="Boarding point" htmlFor="boarding" hint="Change only if you plan to board at a later halt." className="sm:col-span-2">
                <Input id="boarding" value={boardingPoint} onChange={(e) => setBoardingPoint(e.target.value)} />
              </Field>
            </div>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="lg:sticky lg:top-24">
            <CardTitle>Booking summary</CardTitle>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Train</span>
                <span className="text-right font-semibold">
                  {selection.trainNumber} {selection.trainName}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Route</span>
                <span className="text-right font-semibold">
                  {selection.fromCode} → {selection.toCode}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Date</span>
                <span className="text-right font-semibold">{prettyDate(selection.journeyDate)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Departure</span>
                <span className="text-right font-semibold">{time12(selection.departure)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Class</span>
                <span className="text-right font-semibold">
                  {selection.classCode} · {selection.className}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Passengers</span>
                <span className="text-right font-semibold">{passengers.length}</span>
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-slate-300 pt-3 dark:border-white/15">
              <span className="text-sm font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Estimated total
              </span>
              <span className="font-mono text-xl font-extrabold">{inrPlain(total)}</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Final amount including charges is shown on the review screen.
            </p>
            <Button type="submit" variant="accent" size="lg" fullWidth className="mt-4" iconRight={<ArrowRight className="h-4 w-4" aria-hidden />}>
              Review booking
            </Button>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <Users className="h-3 w-3" aria-hidden /> Passenger details are stored only with this booking.
            </p>
          </Card>
        </aside>
      </div>
    </form>
  );
}
