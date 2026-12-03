import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { Card, FullPageLoader, SectionHeading } from '../components/ui';
import { api } from '../lib/api';
import { prettyDate } from '../lib/format';
import type { Policy } from '../types';

const SLUGS = [
  { slug: 'privacy', label: 'Privacy' },
  { slug: 'terms', label: 'Terms' },
  { slug: 'refund', label: 'Refunds' },
  { slug: 'cancellation', label: 'Cancellation' },
];

export default function Legal() {
  const { doc } = useParams<{ doc: string }>();
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ policies: Policy[] }>('/content/policies', { auth: false })
      .then((res) => setPolicies(res.policies))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <FullPageLoader label="Loading policy…" />;

  const policy = policies.find((p) => p.slug === doc) ?? policies[0];

  return (
    <div className="container-page py-8">
      <SectionHeading eyebrow="Legal" title="Policies & terms" description="Plain-language policies for this demonstration platform." />

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav className="card h-fit p-3" aria-label="Policy documents">
          {SLUGS.map((s) => (
            <Link
              key={s.slug}
              to={`/legal/${s.slug}`}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                policy?.slug === s.slug
                  ? 'bg-navy-800 text-white dark:bg-saffron-500 dark:text-navy-950'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden /> {s.label}
            </Link>
          ))}
        </nav>

        <Card>
          {policy ? (
            <article className="prose-legal max-w-none">
              <h1 className="font-display text-2xl font-extrabold">{policy.title}</h1>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Last updated {prettyDate(policy.updated)}
              </p>
              <p className="mt-4 rounded-xl bg-navy-50 p-4 text-sm leading-relaxed text-navy-900 dark:bg-white/5 dark:text-slate-200">
                {policy.summary}
              </p>
              {policy.sections.map((section) => (
                <section key={section.heading} className="mt-6">
                  <h2 className="font-display text-lg font-bold">{section.heading}</h2>
                  {section.body.map((para) => (
                    <p key={para} className="mt-2">{para}</p>
                  ))}
                </section>
              ))}
              <p className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                RailSeva is an independent demonstration project. It is not affiliated with IRCTC or Indian Railways and
                issues no travel authority. These policies describe the demo behaviour only.
              </p>
            </article>
          ) : (
            <p className="text-sm text-slate-500">Policy not found.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
