import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { AuthShell } from './AuthShell';
import { Button, Field, Input } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { api, ApiError } from '../../lib/api';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (token.length < 10) next.token = 'Paste the reset token from your email';
    if (password.length < 8) next.password = 'Use at least 8 characters';
    else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password))
      next.password = 'Include at least one letter and one number';
    if (password !== confirm) next.confirm = 'Passwords do not match';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      toast.success('Password updated', 'Sign in with your new password.');
      navigate('/login');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not reset your password.';
      setErrors({ form: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password you have not used before."
      footer={
        <Link to="/login" className="font-semibold text-navy-800 hover:underline dark:text-saffron-400">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" role="alert">
            {errors.form}
          </div>
        ) : null}
        <Field label="Reset token" htmlFor="token" error={errors.token} required hint="Pre-filled when you arrive from the emailed link.">
          <Input id="token" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste the token" error={Boolean(errors.token)} className="font-mono text-xs" />
        </Field>
        <Field label="New password" htmlFor="password" error={errors.password} required>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} error={Boolean(errors.password)} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm" error={errors.confirm} required>
          <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={Boolean(errors.confirm)} autoComplete="new-password" />
        </Field>
        <Button type="submit" loading={loading} fullWidth size="lg" icon={<KeyRound className="h-4 w-4" aria-hidden />}>
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}
