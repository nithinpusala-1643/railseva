import { Link } from 'react-router-dom';
import { Compass, Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-50 text-navy-600 dark:bg-white/5 dark:text-saffron-400">
        <Compass className="h-8 w-8" aria-hidden />
      </span>
      <p className="font-mono text-sm font-bold uppercase tracking-[0.3em] text-slate-400">Error 404</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold">This platform has no such stop</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
        The page you asked for does not exist. Let us get you back on a running line.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to="/" className="btn-primary">
          <Home className="h-4 w-4" aria-hidden /> Back home
        </Link>
        <Link to="/trains" className="btn-outline">
          <Search className="h-4 w-4" aria-hidden /> Search trains
        </Link>
      </div>
    </div>
  );
}
