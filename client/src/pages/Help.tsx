import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, FileText, LifeBuoy, Mail, MessageSquare, Search } from 'lucide-react';
import { Button, Card, EmptyState, SectionHeading } from '../components/ui';
import { api } from '../lib/api';
import type { Faq } from '../types';

export default function Help() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ faqs: Faq[] }>('/content/faqs', { auth: false })
      .then((res) => setFaqs(res.faqs))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => ['All', ...Array.from(new Set(faqs.map((f) => f.category)))], [faqs]);

  const filtered = faqs.filter((f) => {
    const matchesCategory = category === 'All' || f.category === category;
    const matchesQuery =
      !query || f.question.toLowerCase().includes(query.toLowerCase()) || f.answer.toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="container-page py-8">
      <SectionHeading
        eyebrow="Support"
        title="Help & frequently asked questions"
        description="Answers to the questions that come up most often — and a way to reach us if yours is not here."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search help articles"
                className="input pl-9"
                aria-label="Search help articles"
              />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`chip ${category === c ? 'chip-active' : ''}`}
                aria-pressed={category === c}
              >
                {c}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-16" />)}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<LifeBuoy className="h-6 w-6" aria-hidden />}
              title="No articles match that search"
              description="Try a different phrase, or send us the question directly."
              action={<Link to="/contact" className="btn-primary">Contact support</Link>}
            />
          ) : (
            <div className="space-y-2">
              {filtered.map((f) => {
                const isOpen = open === f.id;
                return (
                  <div key={f.id} className="card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : f.id)}
                      className="flex w-full items-center justify-between gap-4 p-4 text-left"
                      aria-expanded={isOpen}
                    >
                      <span>
                        <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-saffron-600 dark:text-saffron-400">
                          {f.category}
                        </span>
                        <span className="text-sm font-semibold text-navy-900 dark:text-white">{f.question}</span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition ${isOpen ? 'rotate-180' : ''}`}
                        aria-hidden
                      />
                    </button>
                    {isOpen ? (
                      <p className="border-t border-slate-100 px-4 py-3 text-sm leading-relaxed text-slate-600 dark:border-white/5 dark:text-slate-300">
                        {f.answer}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="font-display text-base font-bold">Still stuck?</h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Send us the details and we will get back within one working day.
            </p>
            <div className="mt-4 space-y-2">
              <Link to="/contact" className="btn-primary w-full" >
                <MessageSquare className="h-4 w-4" aria-hidden /> Contact support
              </Link>
              <a href="mailto:support@railseva.demo" className="btn-outline w-full">
                <Mail className="h-4 w-4" aria-hidden /> support@railseva.demo
              </a>
            </div>
          </Card>

          <Card>
            <h2 className="font-display text-base font-bold">Policies</h2>
            <div className="mt-3 space-y-1.5">
              {[
                { to: '/legal/refund', label: 'Refund policy' },
                { to: '/legal/cancellation', label: 'Cancellation policy' },
                { to: '/legal/privacy', label: 'Privacy policy' },
                { to: '/legal/terms', label: 'Terms & conditions' },
              ].map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                >
                  <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden /> {l.label}
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="font-display text-base font-bold">Demo reminders</h2>
            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              <li>• No real tickets are issued and no PNR is reserved.</li>
              <li>• Payments are simulated; no money is charged.</li>
              <li>• Live running status is derived from the demo timetable.</li>
            </ul>
            <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => window.print()}>
              Print this page
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
