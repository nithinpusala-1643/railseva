import type { Request, RequestHandler } from 'express';
import type { ZodTypeAny, z } from 'zod';

/**
 * Validates and *replaces* the request body with the parsed value, so handlers
 * always receive typed, coerced, trimmed data.
 */
export const validateBody = (schema: ZodTypeAny): RequestHandler => (req, _res, next) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return next(parsed.error);
  req.body = parsed.data;
  return next();
};

/**
 * Parses `req.query` with a Zod schema. Throws a ZodError (-> 422) on failure,
 * so handlers can use the returned value directly with full type inference.
 */
export function parseQuery<T extends ZodTypeAny>(schema: T, req: Request): z.infer<T> {
  return schema.parse(req.query);
}
