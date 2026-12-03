import { Loader2 } from 'lucide-react';

export function Spinner({ className = '', label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 ${className}`} role="status">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function FullPageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
      <Loader2 className="h-7 w-7 animate-spin text-navy-700 dark:text-saffron-400" aria-hidden />
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}
