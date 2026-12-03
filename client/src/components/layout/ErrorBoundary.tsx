import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  error: Error | null;
}

/** Catches render errors so a single broken screen never blanks the app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[RailSeva] render error:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400">
            <AlertTriangle className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="font-display text-2xl font-bold">Something went wrong on this screen</h1>
          <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            The rest of RailSeva is still working. Reload the page to try again — your booking draft is kept in this
            tab.
          </p>
          <pre className="mt-4 max-w-lg overflow-auto rounded-lg bg-slate-100 p-3 text-left text-[11px] text-slate-600 dark:bg-white/5 dark:text-slate-300">
            {this.state.error.message}
          </pre>
          <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-6">
            <RefreshCw className="h-4 w-4" aria-hidden /> Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
