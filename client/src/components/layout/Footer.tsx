import { Link } from 'react-router-dom';
import { Github, Mail, MapPin, Phone, TrainFront } from 'lucide-react';

const COLUMNS = [
  {
    title: 'Book & Travel',
    links: [
      { to: '/trains', label: 'Train search' },
      { to: '/pnr', label: 'PNR status' },
      { to: '/schedule', label: 'Train schedule' },
      { to: '/live', label: 'Live running status' },
      { to: '/bookings', label: 'My bookings' },
    ],
  },
  {
    title: 'Account',
    links: [
      { to: '/login', label: 'Sign in' },
      { to: '/register', label: 'Create account' },
      { to: '/forgot-password', label: 'Forgot password' },
      { to: '/profile', label: 'Profile & passengers' },
    ],
  },
  {
    title: 'Support',
    links: [
      { to: '/help', label: 'Help & FAQ' },
      { to: '/contact', label: 'Contact us' },
      { to: '/legal/cancellation', label: 'Cancellation policy' },
      { to: '/legal/refund', label: 'Refund policy' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { to: '/legal/privacy', label: 'Privacy policy' },
      { to: '/legal/terms', label: 'Terms & conditions' },
      { to: '/admin/login', label: 'Admin sign in' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white dark:border-white/10 dark:bg-navy-950">
      <div className="container-page py-12">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-saffron-400 dark:bg-saffron-500 dark:text-navy-950">
                <TrainFront className="h-5 w-5" aria-hidden />
              </span>
              <span className="font-display text-lg font-extrabold text-navy-900 dark:text-white">RailSeva</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              An independent demonstration of a modern Indian railway reservation experience — search, book, track
              and manage journeys in one place.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-slate-400" aria-hidden />
                <a className="hover:text-navy-900 dark:hover:text-white" href="mailto:support@railseva.demo">
                  support@railseva.demo
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-slate-400" aria-hidden />
                <span>+91 90000 00000 (demo desk)</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden />
                <span>Hyderabad, Telangana, India</span>
              </li>
            </ul>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                {col.title}
              </h3>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.to + link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-slate-600 transition hover:text-navy-900 dark:text-slate-400 dark:hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <strong className="font-bold">Demo notice:</strong> RailSeva is not affiliated with IRCTC or Indian Railways.
          No real tickets are issued, no PNRs are reserved and no live train feed is used. Payment is simulated and no
          money is charged.
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} RailSeva. Built as an independent project for learning and demonstration.</p>
          <div className="flex items-center gap-4">
            <Link to="/legal/terms" className="hover:text-navy-900 dark:hover:text-white">
              Terms
            </Link>
            <Link to="/legal/privacy" className="hover:text-navy-900 dark:hover:text-white">
              Privacy
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 hover:text-navy-900 dark:hover:text-white"
            >
              <Github className="h-3.5 w-3.5" aria-hidden /> Source
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
