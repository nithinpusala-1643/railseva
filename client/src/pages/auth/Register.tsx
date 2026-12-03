import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, UserPlus } from 'lucide-react';
import { AuthShell } from './AuthShell';
import { Button, Field, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, ApiError } from '../../lib/api';

const passwordScore = (pw: string): number => {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
};

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [otpStage, setOtpStage] = useState<{ email: string; devOtp?: string } | null>(null);
  const [otp, setOtp] = useState('');

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) next.email = 'Enter a valid email address';
    if (form.phone && !/^[0-9+\-\s]{10,15}$/.test(form.phone)) next.phone = 'Enter a valid mobile number';
    if (form.password.length < 8) next.password = 'Use at least 8 characters';
    else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password))
      next.password = 'Include at least one letter and one number';
    if (form.password !== form.confirm) next.confirm = 'Passwords do not match';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const res = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      if (res.requiresOtp) {
        setOtpStage({ email: form.email.trim(), devOtp: res.devOtp });
        toast.info('Verify your email', 'Enter the 6-digit code we sent you.');
      } else {
        toast.success('Account created', 'Welcome to RailSeva.');
        navigate('/');
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not create your account.';
      setErrors({ form: message });
      toast.error('Registration failed', message);
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpStage) return;
    if (!/^\d{6}$/.test(otp)) {
      setErrors({ otp: 'Enter the 6-digit code' });
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ token: string }>('/auth/verify-otp', { email: otpStage.email, code: otp });
      localStorage.setItem('railseva_token', res.token);
      toast.success('Email verified', 'Your account is active.');
      navigate('/');
      window.location.reload();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Verification failed.';
      setErrors({ otp: message });
    } finally {
      setLoading(false);
    }
  };

  if (otpStage) {
    return (
      <AuthShell title="Verify your email" subtitle={`We sent a 6-digit code to ${otpStage.email}.`}>
        <form onSubmit={verifyOtp} className="space-y-4" noValidate>
          {otpStage.devOtp ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              Development mode: your code is <span className="font-mono font-bold">{otpStage.devOtp}</span>. In production
              this is emailed only.
            </p>
          ) : null}
          <Field label="Verification code" htmlFor="otp" error={errors.otp} required>
            <Input
              id="otp"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="text-center font-mono text-lg tracking-[0.4em]"
              error={Boolean(errors.otp)}
            />
          </Field>
          <Button type="submit" loading={loading} fullWidth icon={<ShieldCheck className="h-4 w-4" aria-hidden />}>
            Verify and continue
          </Button>
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await api.post<{ devOtp?: string }>('/auth/resend-otp', { email: otpStage.email });
                setOtpStage({ ...otpStage, devOtp: res.devOtp });
                toast.success('New code sent');
              } catch {
                toast.error('Could not resend the code');
              }
            }}
            className="w-full text-center text-xs font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white"
          >
            Resend code
          </button>
        </form>
      </AuthShell>
    );
  }

  const score = passwordScore(form.password);

  return (
    <AuthShell
      title="Create your RailSeva account"
      subtitle="It takes under a minute and unlocks the full booking flow."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-navy-800 hover:underline dark:text-saffron-400">
            Sign in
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

        <Field label="Full name" htmlFor="name" error={errors.name} required>
          <Input id="name" value={form.name} onChange={set('name')} placeholder="As printed on your ID" error={Boolean(errors.name)} autoComplete="name" />
        </Field>

        <Field label="Email address" htmlFor="email" error={errors.email} required>
          <Input id="email" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" error={Boolean(errors.email)} autoComplete="email" />
        </Field>

        <Field label="Mobile number" htmlFor="phone" error={errors.phone} hint="Optional — used for booking SMS updates.">
          <Input id="phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="98765 43210" error={Boolean(errors.phone)} autoComplete="tel" />
        </Field>

        <Field label="Password" htmlFor="password" error={errors.password} required>
          <Input id="password" type="password" value={form.password} onChange={set('password')} placeholder="At least 8 characters" error={Boolean(errors.password)} autoComplete="new-password" />
          {form.password ? (
            <div className="mt-2 flex gap-1" aria-hidden>
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full ${
                    score >= i ? (score >= 3 ? 'bg-emerald-500' : 'bg-amber-400') : 'bg-slate-200 dark:bg-white/10'
                  }`}
                />
              ))}
            </div>
          ) : null}
        </Field>

        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm} required>
          <Input id="confirm" type="password" value={form.confirm} onChange={set('confirm')} placeholder="Repeat your password" error={Boolean(errors.confirm)} autoComplete="new-password" />
        </Field>

        <Button type="submit" loading={loading} fullWidth size="lg" icon={<UserPlus className="h-4 w-4" aria-hidden />}>
          Create account
        </Button>

        <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden />
          By registering you accept the{' '}
          <Link to="/legal/terms" className="font-semibold underline">
            terms
          </Link>{' '}
          and{' '}
          <Link to="/legal/privacy" className="font-semibold underline">
            privacy policy
          </Link>
          . RailSeva is a demo — no real tickets are issued.
        </p>
      </form>
    </AuthShell>
  );
}
