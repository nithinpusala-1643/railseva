import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { AuthShell } from './AuthShell';
import { Button, Field, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) next.email = 'Enter a valid email address';
    if (!password) next.password = 'Enter your password';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`, 'You are signed in.');
      navigate(user.role === 'ADMIN' && from === '/' ? '/admin' : from, { replace: true });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not sign you in. Try again.';
      setErrors({ form: message });
      toast.error('Sign-in failed', message);
    } finally {
      setLoading(false);
    }
  };

  const useDemo = () => {
    setEmail('nitin@example.com');
    setPassword('Demo@12345');
    setErrors({});
  };

  return (
    <AuthShell
      title="Sign in to RailSeva"
      subtitle="Access your bookings, saved passengers and notifications."
      footer={
        <>
          New to RailSeva?{' '}
          <Link to="/register" className="font-semibold text-navy-800 hover:underline dark:text-saffron-400">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" role="alert">
            {errors.form}
          </div>
        ) : null}

        <Field label="Email address" htmlFor="email" error={errors.email} required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={Boolean(errors.email)}
            placeholder="you@example.com"
          />
        </Field>

        <Field label="Password" htmlFor="password" error={errors.password} required>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={Boolean(errors.password)}
              placeholder="Your password"
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 transition hover:text-slate-700 dark:hover:text-white"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <div className="flex items-center justify-between text-sm">
          <Link to="/forgot-password" className="font-semibold text-navy-700 hover:underline dark:text-saffron-400">
            Forgot password?
          </Link>
          <button type="button" onClick={useDemo} className="text-xs font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white">
            Use demo credentials
          </button>
        </div>

        <Button type="submit" loading={loading} fullWidth size="lg" icon={<LogIn className="h-4 w-4" aria-hidden />}>
          Sign in
        </Button>

        <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500 dark:bg-white/5 dark:text-slate-400">
          Demo accounts — traveller: <span className="font-mono">nitin@example.com / Demo@12345</span> · admin:{' '}
          <span className="font-mono">admin@railseva.demo / Admin@12345</span>
        </p>
      </form>
    </AuthShell>
  );
}
