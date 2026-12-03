import type { Request } from 'express';
import type { Repository } from '../repo/types';
import { newId } from '../lib/utils';

/** Fire-and-forget audit trail for security-relevant actions. */
export async function audit(
  repo: Repository,
  req: Request,
  action: string,
  entity: string,
  entityId: string | null = null,
  meta: Record<string, unknown> | null = null,
): Promise<void> {
  try {
    await repo.createAuditLog({
      id: newId('aud-'),
      actorId: req.user?.id ?? null,
      actorRole: req.user?.role ?? 'GUEST',
      action,
      entity,
      entityId,
      meta,
      ip: (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || null,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[audit] failed to persist log', (err as Error).message);
  }
}
