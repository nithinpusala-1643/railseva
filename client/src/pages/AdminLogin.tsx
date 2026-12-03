import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Button, Card, Field, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';

export default function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [email, setEmail] = useState('admin@railseva.demo');
  const [password, setPassword] = useState('Admin@12345');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      if (user.role !== 'ADMIN') {
        setError('This account does not have admin access.');
        toast.error('Access denied', 'That account is not an administrator.');
        return;
      }
      toast.success('Admin signed in', 'Welcome to the control panel.');
      navigate('/admin');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not sign in.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-saffron-400 dark:bg-saffron-500 dark:text-navy-950">
            <ShieldCheck className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-3 font-display text-2xl font-extrabold">Admin sign in</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Restricted area — role-based access control applies to every admin API.
          </p>
        </div>

        <Card>
          <form onSubmit={submit} className="space-y-4" noValidate>
            {error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" role="alert">
                {error}
              </p>
            ) : null}
            <Field label="Admin email" htmlFor="admin-email" required>
              <Input id="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            <Field label="Password" htmlFor="admin-password" required>
              <Input id="admin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </Field>
            <Button type="submit" loading={loading} fullWidth size="lg" icon={<ShieldCheck className="h-4 w-4" aria-hidden />}>
              Sign in to admin
            </Button>
            <p className="rounded-lg bg-slate-50 p-2.5 text-center text-[11px] text-slate-500 dark:bg-white/5 dark:text-slate-400">
              Local demo credentials are pre-filled: <span className="font-mono">admin@railseva.demo / Admin@12345</span>
            </p>
          </form>
        </Card>

        <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
          <Link to="/login" className="font-semibold hover:underline">
            Traveller sign in
          </Link>{' '}
          ·{' '}
          <Link to="/" className="font-semibold hover:underline">
            Back to site
          </Link>
        </p>
      </div>
    </div>
  );
}
