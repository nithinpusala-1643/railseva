import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, BadgeIndianRupee, BellRing, Clock3, Compass, CreditCard, LifeBuoy,
  MapPinned, Radio, ShieldCheck, Sparkles, TicketCheck, TrainFront, Users,
} from 'lucide-react';
import { SearchWidget } from '../components/SearchWidget';
import { Card, SectionHeading } from '../components/ui';
import { api } from '../lib/api';
import { addDays, today } from '../lib/format';

const FEATURES = [
  {
    icon: Compass,
    title: 'Search every route',
    body: 'Compare 27 demo trains across 59 stations with class-wise fares, running days and live availability in one view.',
  },
  {
    icon: TicketCheck,
    title: 'Book in three steps',
    body: 'Pick a class, add passengers, pay. The fare breakdown is itemised before you confirm — no surprises.',
  },
  {
    icon: Radio,
    title: 'Track any train',
    body: 'See where a train is right now, the last station it cleared, the next halt and any delay, with a full timeline.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe by design',
    body: 'JWT sessions, bcrypt hashes, rate limiting and audit logging. Card details never touch the server.',
  },
  {
    icon: BellRing,
    title: 'Never miss a change',
    body: 'In-app notifications plus email and SMS hooks fire on booking, payment and refund events.',
  },
  {
    icon: BadgeIndianRupee,
    title: 'Transparent refunds',
    body: 'Cancellation slabs are calculated and shown before you confirm — 90%, 75%, 50% or nil, minus the fee.',
  },
];

const POPULAR_ROUTES = [
  { from: 'NDLS', to: 'BSB', label: 'Delhi → Varanasi', note: 'Vande Bharat' },
  { from: 'MMCT', to: 'NDLS', label: 'Mumbai → Delhi', note: 'Rajdhani' },
  { from: 'NDLS', to: 'RKMP', label: 'Delhi → Bhopal', note: 'Shatabdi' },
  { from: 'HWH', to: 'NDLS', label: 'Kolkata → Delhi', note: 'Rajdhani' },
  { from: 'MAS', to: 'NDLS', label: 'Chennai → Delhi', note: 'Tamil Nadu Exp' },
  { from: 'CSMT', to: 'MAO', label: 'Mumbai → Goa', note: 'Tejas' },
  { from: 'SHM', to: 'MAS', label: 'Kolkata → Chennai', note: 'Coromandel' },
  { from: 'SBC', to: 'PNBE', label: 'Bengaluru → Patna', note: 'Sanghamitra' },
];

const STEPS = [
  { icon: MapPinned, title: 'Choose your journey', body: 'Enter boarding and destination stations, a date and how many passengers are travelling.' },
  { icon: Users, title: 'Add passengers', body: 'Names, ages, berth preferences and contact details — with per-field validation as you type.' },
  { icon: CreditCard, title: 'Pay and travel', body: 'Pay with UPI, card, net banking or wallet. Download or print the ticket immediately after.' },
];

export default function Home() {
  const [stats, setStats] = useState<{ trains: number; stations: number; bookings: number; routes: number } | null>(null);
  const [board, setBoard] = useState<Array<{ id: string; number: string; name: string; type: string; sourceName: string; destName: string; durationMin: number }>>([]);

  useEffect(() => {
    api
      .get<{ trains: number; stations: number; bookings: number; routes: number }>('/content/stats', { auth: false })
      .then(setStats)
      .catch(() => undefined);
    api
      .get<{ trains: Array<{ id: string; number: string; name: string; type: string; sourceName: string; destName: string; durationMin: number }> }>('/trains', { auth: false })
      .then((res) => setBoard(res.trains.slice(0, 4)))
      .catch(() => undefined);
  }, []);

  const tomorrow = addDays(today(), 1);

  return (
    <div>
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative bg-navy-900 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 15% 20%, #fb6112 0, transparent 42%), radial-gradient(circle at 82% 12%, #2f52a6 0, transparent 46%), radial-gradient(circle at 60% 90%, #16306b 0, transparent 50%)',
          }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 64px), repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 64px)',
          }}
          aria-hidden
        />

        <div className="container-page relative pb-28 pt-12 sm:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-saffron-300 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Independent demo · not affiliated with IRCTC
            </span>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Your Journey
              <br />
              <span className="bg-gradient-to-r from-saffron-300 via-saffron-400 to-saffron-500 bg-clip-text text-transparent">
                Begins Here
              </span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
            >
              Book train tickets easily, securely and conveniently. Search across India, compare classes and fares,
              check seat availability and carry your ticket on your phone.
            </motion.p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/trains" className="btn-accent btn-lg">
                Search trains <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                to="/pnr"
                className="btn-lg inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Check PNR status
              </Link>
            </div>
          </div>

          {/* Departure board — real data from the demo API, clearly labelled */}
          <div className="hidden lg:block">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
              <div className="mb-3 flex items-center justify-between">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-300">
                  <Radio className="h-3.5 w-3.5 text-saffron-400" aria-hidden /> On the network
                </p>
                <span className="rounded-full bg-saffron-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-saffron-300">
                  Demo
                </span>
              </div>
              <ul className="space-y-1">
                {board.map((t) => (
                  <li key={t.id}>
                    <Link
                      to={`/schedule/${t.id}`}
                      className="flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-white/10"
                    >
                      <span className="font-mono text-xs font-bold text-saffron-300">{t.number}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-white">{t.name}</span>
                        <span className="block truncate text-[11px] text-slate-400">
                          {t.sourceName} → {t.destName}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[11px] font-semibold text-slate-300">
                          {Math.floor(t.durationMin / 60)}h {t.durationMin % 60}m
                        </span>
                        <span className="block text-[10px] uppercase tracking-wide text-slate-500">{t.type}</span>
                      </span>
                    </Link>
                  </li>
                ))}
                {board.length === 0
                  ? Array.from({ length: 3 }).map((_, i) => (
                      <li key={i} className="h-12 animate-pulse rounded-lg bg-white/5" aria-hidden />
                    ))
                  : null}
              </ul>
              <Link
                to="/schedule"
                className="mt-3 flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
              >
                Browse all timetables <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </div>
          </div>
        </div>

        {/* Search card overlapping the hero */}
        <div className="container-page relative z-10 -mt-24">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lift dark:border-white/10 dark:bg-navy-900 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold">Book a train ticket</h2>
              <div className="flex flex-wrap gap-1.5">
                <Link to={`/trains?from=NDLS&to=BSB&date=${tomorrow}&quota=GENERAL&passengers=1`} className="chip">
                  Delhi → Varanasi
                </Link>
                <Link to={`/trains?from=MMCT&to=NDLS&date=${tomorrow}&quota=GENERAL&passengers=1`} className="chip">
                  Mumbai → Delhi
                </Link>
                <Link to={`/trains?from=MAS&to=NDLS&date=${tomorrow}&quota=GENERAL&passengers=1`} className="chip">
                  Chennai → Delhi
                </Link>
              </div>
            </div>
            <SearchWidget />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- Stats */}
      <section className="container-page pt-16 sm:pt-20">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Demo trains', value: stats?.trains ?? '—' },
            { label: 'Stations', value: stats?.stations ?? '—' },
            { label: 'Routes covered', value: stats?.routes ?? '—' },
            { label: 'Bookings created', value: stats?.bookings ?? '—' },
          ].map((s) => (
            <div key={s.label} className="card p-4 text-center sm:p-5">
              <dd className="font-display text-2xl font-extrabold text-navy-900 dark:text-white sm:text-3xl">{s.value}</dd>
              <dt className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {s.label}
              </dt>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------------------------------------------------------- Features */}
      <section className="container-page py-14">
        <SectionHeading
          eyebrow="Everything in one place"
          title="A complete booking experience"
          description="Search, compare, book, track and cancel — with the details that matter surfaced instead of buried."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
            >
              <Card hover className="h-full">
                <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-700 dark:bg-white/5 dark:text-saffron-400">
                  <f.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="font-display text-base font-bold">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.body}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ----------------------------------------------------- Popular routes */}
      <section className="border-y border-slate-200 bg-white py-14 dark:border-white/10 dark:bg-navy-950/60">
        <div className="container-page">
          <SectionHeading
            eyebrow="Popular corridors"
            title="Start with a route people actually travel"
            description="Tap a corridor to see every train running it tomorrow, with fares and availability."
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {POPULAR_ROUTES.map((r) => (
              <Link
                key={r.label}
                to={`/trains?from=${r.from}&to=${r.to}&date=${tomorrow}&quota=GENERAL&passengers=1`}
                className="group card card-hover flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-navy-900 dark:text-white">{r.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{r.note}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-saffron-500" aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ How it works */}
      <section className="container-page py-14">
        <SectionHeading eyebrow="How it works" title="Three steps from search to seat" />
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Card key={s.title} className="relative overflow-hidden">
              <span className="absolute right-4 top-3 font-display text-5xl font-extrabold text-slate-100 dark:text-white/5">
                0{i + 1}
              </span>
              <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-saffron-50 text-saffron-600 dark:bg-saffron-500/10 dark:text-saffron-400">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="font-display text-base font-bold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{s.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------------- CTA */}
      <section className="container-page pb-16">
        <div className="overflow-hidden rounded-2xl bg-navy-900 p-6 text-white sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-saffron-300">
                <TrainFront className="h-3.5 w-3.5" aria-hidden /> RailSeva demo
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">
                Try the full booking flow — no sign-up friction
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Sign in with the demo account to see saved passengers, past journeys and refunds. Everything is
                simulated, so feel free to explore every button.
              </p>
              <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 font-mono text-xs text-slate-300">
                nitin@example.com · Demo@12345
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/login" className="btn-accent">
                Sign in to demo <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link to="/help" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/10">
                <LifeBuoy className="h-4 w-4" aria-hidden /> Help & FAQ
              </Link>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5" aria-hidden /> Book up to 120 days ahead
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Simulated payments only
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Radio className="h-3.5 w-3.5" aria-hidden /> Demo live tracking
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
