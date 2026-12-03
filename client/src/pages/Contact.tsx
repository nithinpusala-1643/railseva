import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageSquare, Phone, Send } from 'lucide-react';
import { Button, Card, CardTitle, Field, Input, SectionHeading, Textarea } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';

export default function Contact() {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [ticket, setTicket] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Tell us your name';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) next.email = 'Enter a valid email address';
    if (form.subject.trim().length < 3) next.subject = 'Add a short subject';
    if (form.message.trim().length < 10) next.message = 'Please add a few more details';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const res = await api.post<{ ticket: string; message: string }>('/contact', form, { auth: false });
      setTicket(res.ticket);
      toast.success('Message sent', res.message);
      setForm({ ...form, subject: '', message: '' });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not send your message.';
      setErrors({ form: message });
      toast.error('Message not sent', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page py-8">
      <SectionHeading
        eyebrow="Contact us"
        title="Talk to the RailSeva team"
        description="Questions about the demo, a bug, or a feature you would like to see — send it across."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          {ticket ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" aria-hidden />
              <h2 className="mt-2 font-display text-lg font-bold text-emerald-900 dark:text-emerald-200">
                Message received
              </h2>
              <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">
                Your reference is <span className="font-mono font-bold">{ticket}</span>. We reply within one working day.
              </p>
              <Button variant="outline" className="mt-4" onClick={() => setTicket(null)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" noValidate>
              {errors.form ? (
                <p className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {errors.form}
                </p>
              ) : null}
              <Field label="Your name" htmlFor="c-name" error={errors.name} required>
                <Input id="c-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={Boolean(errors.name)} />
              </Field>
              <Field label="Email address" htmlFor="c-email" error={errors.email} required>
                <Input id="c-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={Boolean(errors.email)} />
              </Field>
              <Field label="Subject" htmlFor="c-subject" error={errors.subject} required className="sm:col-span-2">
                <Input id="c-subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Booking issue, feedback, partnership…" error={Boolean(errors.subject)} />
              </Field>
              <Field label="Message" htmlFor="c-message" error={errors.message} required className="sm:col-span-2">
                <Textarea id="c-message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us what happened, including your PNR if relevant." error={Boolean(errors.message)} />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" loading={loading} size="lg" icon={<Send className="h-4 w-4" aria-hidden />}>
                  Send message
                </Button>
              </div>
            </form>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardTitle>Reach us directly</CardTitle>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden />
                <span>
                  <span className="block font-semibold">Email</span>
                  <a href="mailto:support@railseva.demo" className="text-slate-600 hover:underline dark:text-slate-400">
                    support@railseva.demo
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden />
                <span>
                  <span className="block font-semibold">Demo helpdesk</span>
                  <span className="text-slate-600 dark:text-slate-400">+91 90000 00000 · 9 am–7 pm IST</span>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden />
                <span>
                  <span className="block font-semibold">Where we are</span>
                  <span className="text-slate-600 dark:text-slate-400">Hyderabad, Telangana, India</span>
                </span>
              </li>
            </ul>
          </Card>

          <Card>
            <CardTitle subtitle="Typical response time: under 24 hours">Before you write</CardTitle>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Many questions are answered instantly in the FAQ — refund slabs, PNR behaviour and how demo payments work
              are all covered there.
            </p>
            <a href="/help" className="btn-outline btn-sm mt-3 w-full">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden /> Read the FAQ
            </a>
          </Card>
        </div>
      </div>
    </div>
  );
}
