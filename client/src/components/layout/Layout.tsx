import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Info, X } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { api } from '../../lib/api';
import type { AppMeta } from '../../types';

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

/** Persistent, dismissible banner so demo data is never mistaken for live data. */
export function DemoBanner() {
  const [meta, setMeta] = useState<AppMeta | null>(null);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('railseva_demo_dismissed') === '1');

  useEffect(() => {
    api
      .get<AppMeta>('/meta', { auth: false })
      .then(setMeta)
      .catch(() => undefined);
  }, []);

  if (!meta || !meta.demo || dismissed) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 dark:border-amber-500/25 dark:bg-amber-500/10">
      <div className="container-page flex items-center gap-3 py-2 text-xs text-amber-900 dark:text-amber-200">
        <Info className="h-4 w-4 shrink-0" aria-hidden />
        <p className="flex-1 leading-snug">
          <strong className="font-bold">Demo mode.</strong> Trains, availability, PNRs and payments are simulated —
          nothing here is a real railway ticket. Connect an authorised provider to go live.
        </p>
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            sessionStorage.setItem('railseva_demo_dismissed', '1');
          }}
          className="rounded p-1 transition hover:bg-amber-100 dark:hover:bg-white/10"
          aria-label="Dismiss demo notice"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <DemoBanner />
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
