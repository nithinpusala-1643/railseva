import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Mail } from 'lucide-react';
import { AuthShell } from './AuthShell';
import { Button, Field, Input } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { api, ApiError } from '../../lib/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState<{ message: string; devResetToken?: string } | null>(null);
  const toast = useToast();
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError('Enter a valid email address');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ message: string; devResetToken?: string }>('/auth/forgot-password', {
        email: email.trim(),
      });
      setSent(res);
      toast.success('Reset link sent', 'Check your inbox for the password reset link.');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not send the reset link.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter the email on your account and we will send a reset link valid for 30 minutes."
      footer={
        <>
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-navy-800 hover:underline dark:text-saffron-400">
            Back to sign in
          </Link>
        </>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <p className="font-semibold">Reset link sent</p>
            <p className="mt-1 text-xs leading-relaxed">{sent.message}</p>
          </div>
          {sent.devResetToken ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <p className="font-semibold">Development mode</p>
              <p className="mt-1 leading-relaxed">
                Email delivery is mocked, so here is the token directly. It is also printed in the API console.
              </p>
              <button
                type="button"
                onClick={() => navigate(`/reset-password?token=${sent.devResetToken}`)}
                className="btn-outline btn-sm mt-3"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden /> Open reset page
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email address" htmlFor="email" error={error} required>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              error={Boolean(error)}
              autoComplete="email"
            />
          </Field>
          <Button type="submit" loading={loading} fullWidth size="lg" icon={<Mail className="h-4 w-4" aria-hidden />}>
            Send reset link
          </Button>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            For security we always show the same confirmation, whether or not an account exists for that address.
          </p>
        </form>
      )}
    </AuthShell>
  );
}
