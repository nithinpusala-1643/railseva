import type { Repository } from './types';
import { createMemoryRepository } from './memory';
import { config } from '../config';

let repository: Repository | null = null;
let repositoryPromise: Promise<Repository> | null = null;

/**
 * Single accessor for the data layer.
 * PostgreSQL when DATABASE_URL is present, otherwise the in-memory demo store.
 */
export async function getRepository(): Promise<Repository> {
  if (repository) return repository;
  if (!repositoryPromise) {
    repositoryPromise = (async () => {
      if (config.databaseUrl) {
        try {
          const { createPrismaRepository } = await import('./prisma');
          const repo = await createPrismaRepository();
          console.log('[RailSeva] data layer: PostgreSQL connected');
          return repo;
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          console.error('[RailSeva] PostgreSQL connection failed:', message);
          // Never accept a successful-looking production deployment that silently
          // writes registrations/bookings to volatile process memory.
          throw new Error(`DATABASE_URL is configured but PostgreSQL could not be reached. Check the Supabase connection string, network access, and migrations. Details: ${message}`);
        }
      }

      if (config.env === 'production') {
        throw new Error('DATABASE_URL is required in production. Configure the Supabase PostgreSQL connection string in the hosting environment.');
      }

      console.warn('[RailSeva] data layer: in-memory demo store (data resets on restart)');
      return createMemoryRepository();
    })();
  }
  repository = await repositoryPromise;
  return repository;
}

export type { Repository };
