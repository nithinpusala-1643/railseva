import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { TrainFront } from 'lucide-react';

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="container-page grid gap-10 py-10 lg:grid-cols-2 lg:items-center lg:py-16">
      <div className="hidden lg:block">
        <div className="relative overflow-hidden rounded-2xl bg-navy-900 p-10 text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, #fb6112 0, transparent 45%), radial-gradient(circle at 80% 80%, #2f52a6 0, transparent 50%)',
            }}
            aria-hidden
          />
          <div className="relative">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-saffron-400">
              <TrainFront className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="mt-6 font-display text-3xl font-extrabold leading-tight text-white">
              One account for every journey.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Save passengers once, reuse them at booking. Track PNRs, download tickets, cancel with a transparent
              refund and keep a full transaction history.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-slate-300">
              {[
                'Saved passengers and contact details',
                'Upcoming, past and cancelled journeys',
                'Notification centre with booking events',
                'Tokenised payment references only — no card data',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron-400" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8 rounded-xl bg-white/5 p-4 text-xs text-slate-300">
              <p className="font-semibold text-white">Demo credentials</p>
              <p className="mt-1 font-mono">nitin@example.com / Demo@12345</p>
              <p className="font-mono">admin@railseva.demo / Admin@12345</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white"
        >
          ← Back to home
        </Link>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{title}</h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        <div className="mt-6">{children}</div>
        {footer ? <div className="mt-5 text-sm text-slate-600 dark:text-slate-400">{footer}</div> : null}
      </div>
    </div>
  );
}
