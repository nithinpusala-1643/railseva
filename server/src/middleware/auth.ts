import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { ApiError } from './errors';

export interface AuthUser {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(user: AuthUser): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, config.auth.jwtSecret, {
    expiresIn: config.auth.jwtExpiresIn,
  } as jwt.SignOptions);
}

export function verifyToken(token: string): AuthUser | null {
  try {
    const payload = jwt.verify(token, config.auth.jwtSecret) as jwt.JwtPayload;
    if (!payload.sub || !payload.role) return null;
    return { id: String(payload.sub), email: String(payload.email ?? ''), role: payload.role as 'USER' | 'ADMIN' };
  } catch {
    return null;
  }
}

const readToken = (req: Request): string | null => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  const cookie = req.headers.cookie?.split(';').find((c) => c.trim().startsWith('railseva_token='));
  return cookie ? decodeURIComponent(cookie.split('=')[1] ?? '') : null;
};

/** Attaches req.user when a valid token is present; never rejects. */
export const optionalAuth: RequestHandler = (req, _res, next) => {
  const token = readToken(req);
  if (token) {
    const user = verifyToken(token);
    if (user) req.user = user;
  }
  next();
};

export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = readToken(req);
  const user = token ? verifyToken(token) : null;
  if (!user) return next(ApiError.unauthorized());
  req.user = user;
  return next();
};

export const requireAdmin: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
  requireAuth(req, res, (err?: unknown) => {
    if (err) return next(err);
    if (req.user?.role !== 'ADMIN') return next(ApiError.forbidden('Admin access required'));
    return next();
  });
};
