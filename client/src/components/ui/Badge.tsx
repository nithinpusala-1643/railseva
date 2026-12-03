import type { ReactNode } from 'react';
import { statusLabel, statusTone } from '../../lib/format';

export function Badge({
  children,
  tone = 'slate',
  className = '',
}: {
  children: ReactNode;
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'slate';
  className?: string;
}) {
  const map = {
    green: 'badge-green',
    amber: 'badge-amber',
    red: 'badge-red',
    blue: 'badge-blue',
    slate: 'badge-slate',
  } as const;
  return <span className={`${map[tone]} ${className}`}>{children}</span>;
}

export function StatusBadge({ status, className = '' }: { status: string; className?: string }) {
  return (
    <Badge tone={statusTone(status)} className={className}>
      {statusLabel(status)}
    </Badge>
  );
}
