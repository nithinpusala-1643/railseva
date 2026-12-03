import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { config } from '../config';
import { getRepository } from '../repo';
import { ApiError, asyncHandler } from '../middleware/errors';
import { optionalAuth, requireAuth, signToken } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import { audit } from '../services/audit';
import { notify, sendEmail, sendOtp } from '../services/notifications';
import type { PublicUser, UserRecord } from '../types';

export const authRouter = Router();

const toPublic = (u: UserRecord): PublicUser => ({
  id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role,
  emailVerified: u.emailVerified, preferredLanguage: u.preferredLanguage, createdAt: u.createdAt,
});

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/[0-9]/, 'Password must include a number');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: z.string().trim().regex(/^[0-9+\-\s]{10,15}$/, 'Enter a valid mobile number').optional(),
  password: passwordSchema,
  preferredLanguage: z.enum(['en', 'hi', 'ta', 'te', 'bn', 'mr']).default('en'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  phone: z.string().trim().regex(/^[0-9+\-\s]{10,15}$/).nullable().optional(),
  preferredLanguage: z.enum(['en', 'hi', 'ta', 'te', 'bn', 'mr']).optional(),
});

const passengerSchema = z.object({
  name: z.string().trim().min(2, 'Passenger name is required').max(60),
  age: z.coerce.number().int().min(1, 'Age must be at least 1').max(120, 'Enter a valid age'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  berthPreference: z.enum(['LOWER', 'MIDDLE', 'UPPER', 'SIDE_LOWER', 'SIDE_UPPER', 'NO_PREFERENCE']).default('NO_PREFERENCE'),
  nationality: z.string().trim().min(2).max(40).default('Indian'),
  seniorCitizen: z.boolean().default(false),
});

const setCookie = (res: import('express').Response, token: string) => {
  res.cookie?.('railseva_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.env === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

// --- POST /api/auth/register ------------------------------------------------
authRouter.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const { name, email, phone, password, preferredLanguage } = req.body as z.infer<typeof registerSchema>;

    if (await repo.findUserByEmail(email)) {
      throw ApiError.conflict('An account with this email already exists. Try signing in instead.');
    }

    const otpCode = config.auth.otpEnabled ? String(crypto.randomInt(100000, 999999)) : null;
    const user = await repo.createUser({
      name,
      email,
      phone: phone ?? null,
      passwordHash: await bcrypt.hash(password, config.auth.bcryptRounds),
      role: 'USER',
      emailVerified: !config.auth.otpEnabled,
      otpCode,
      otpExpiresAt: otpCode ? new Date(Date.now() + 10 * 60_000).toISOString() : null,
      resetToken: null,
      resetTokenExpires: null,
      preferredLanguage,
    });

    await notify(repo, user.id, 'Welcome to RailSeva', 'Your account is ready. Explore demo train search, PNR status and live running status.', 'INFO');
    await audit(repo, req, 'auth.register', 'User', user.id, { email });

    if (otpCode) {
      await sendOtp(user.email, 'email', otpCode);
      res.status(201).json({
        user: toPublic(user),
        requiresOtp: true,
        message: 'Account created. Enter the 6-digit code sent to your email to verify.',
        ...(config.env !== 'production' ? { devOtp: otpCode } : {}),
      });
      return;
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    setCookie(res, token);
    res.status(201).json({ user: toPublic(user), token, requiresOtp: false });
  }),
);

// --- POST /api/auth/login ---------------------------------------------------
authRouter.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const user = await repo.findUserByEmail(email);

    // Same message for unknown email and wrong password: no account enumeration.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      await audit(repo, req, 'auth.login.failed', 'User', user?.id ?? null, { email });
      throw new ApiError(401, 'Email or password is incorrect', 'INVALID_CREDENTIALS');
    }
    if (config.auth.otpEnabled && !user.emailVerified) {
      throw new ApiError(403, 'Please verify your email with the OTP we sent you.', 'OTP_REQUIRED');
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    setCookie(res, token);
    await audit(repo, req, 'auth.login', 'User', user.id, { role: user.role });
    res.json({ user: toPublic(user), token });
  }),
);

// --- POST /api/auth/logout --------------------------------------------------
authRouter.post(
  '/logout',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    res.clearCookie?.('railseva_token');
    await audit(repo, req, 'auth.logout', 'User', req.user?.id ?? null);
    res.json({ success: true, message: 'Signed out.' });
  }),
);

// --- GET /api/auth/me -------------------------------------------------------
authRouter.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const repo = await getRepository();
  const user = await repo.findUserById(req.user!.id);
  if (!user) throw ApiError.unauthorized('Your session is no longer valid. Please sign in again.');
  res.json({ user: toPublic(user) });
}));

// --- PATCH /api/auth/me -----------------------------------------------------
authRouter.patch(
  '/me',
  requireAuth,
  validateBody(profileSchema),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const patch = req.body as z.infer<typeof profileSchema>;
    const updated = await repo.updateUser(req.user!.id, patch as Partial<UserRecord>);
    if (!updated) throw ApiError.notFound('Account not found');
    await audit(repo, req, 'user.profile.update', 'User', updated.id, { fields: Object.keys(patch) });
    res.json({ user: toPublic(updated) });
  }),
);

// --- POST /api/auth/forgot-password ----------------------------------------
authRouter.post(
  '/forgot-password',
  authLimiter,
  validateBody(z.object({ email: z.string().trim().toLowerCase().email() })),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const { email } = req.body as { email: string };
    const user = await repo.findUserByEmail(email);
    const genericResponse = {
      success: true,
      message: 'If an account exists for that email, a password reset link has been sent.',
    };

    if (!user) {
      res.json(genericResponse);
      return;
    }

    const token = crypto.randomBytes(24).toString('hex');
    await repo.updateUser(user.id, {
      resetToken: token,
      resetTokenExpires: new Date(Date.now() + 30 * 60_000).toISOString(),
    });
    await sendEmail(
      user.email,
      'Reset your RailSeva password',
      `Use this link to reset your password (valid 30 minutes):\n\n${config.corsOrigins[0] ?? 'http://localhost:5173'}/reset-password?token=${token}\n\nIf you did not request this, you can ignore this email.`,
    );
    await audit(repo, req, 'auth.password.reset_requested', 'User', user.id);

    res.json({
      ...genericResponse,
      // Demo convenience only: a real deployment emails the link and never returns it.
      ...(config.env !== 'production' ? { devResetToken: token } : {}),
    });
  }),
);

// --- POST /api/auth/reset-password -----------------------------------------
authRouter.post(
  '/reset-password',
  authLimiter,
  validateBody(z.object({ token: z.string().min(10), password: passwordSchema })),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const { token, password } = req.body as { token: string; password: string };
    const users = await repo.listUsers();
    const user = users.find((u) => u.resetToken === token);
    if (!user || !user.resetTokenExpires || Date.parse(user.resetTokenExpires) < Date.now()) {
      throw ApiError.badRequest('This reset link is invalid or has expired. Please request a new one.');
    }
    await repo.updateUser(user.id, {
      passwordHash: await bcrypt.hash(password, config.auth.bcryptRounds),
      resetToken: null,
      resetTokenExpires: null,
    });
    await notify(repo, user.id, 'Password changed', 'Your RailSeva password was reset successfully.', 'ALERT');
    await audit(repo, req, 'auth.password.reset', 'User', user.id);
    res.json({ success: true, message: 'Password updated. You can sign in now.' });
  }),
);

// --- POST /api/auth/verify-otp ---------------------------------------------
authRouter.post(
  '/verify-otp',
  authLimiter,
  validateBody(z.object({ email: z.string().trim().toLowerCase().email(), code: z.string().trim().length(6) })),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const { email, code } = req.body as { email: string; code: string };
    const user = await repo.findUserByEmail(email);
    if (!user) throw ApiError.badRequest('No account found for this email.');
    if (user.emailVerified) throw ApiError.badRequest('This email is already verified.');
    if (user.otpCode !== code) throw ApiError.badRequest('That code is not correct. Please try again.');
    if (user.otpExpiresAt && Date.parse(user.otpExpiresAt) < Date.now()) {
      throw ApiError.badRequest('This code has expired. Please request a new one.');
    }
    const updated = await repo.updateUser(user.id, { emailVerified: true, otpCode: null, otpExpiresAt: null });
    if (!updated) throw ApiError.notFound('Account not found');
    const token = signToken({ id: updated.id, email: updated.email, role: updated.role });
    await audit(repo, req, 'auth.otp.verified', 'User', updated.id);
    res.json({ user: toPublic(updated), token });
  }),
);

// --- POST /api/auth/resend-otp ---------------------------------------------
authRouter.post(
  '/resend-otp',
  authLimiter,
  validateBody(z.object({ email: z.string().trim().toLowerCase().email() })),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const { email } = req.body as { email: string };
    const user = await repo.findUserByEmail(email);
    if (!user) throw ApiError.badRequest('No account found for this email.');
    const code = String(crypto.randomInt(100000, 999999));
    await repo.updateUser(user.id, { otpCode: code, otpExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString() });
    await sendOtp(user.email, 'email', code);
    res.json({ success: true, message: 'A new code is on its way.', ...(config.env !== 'production' ? { devOtp: code } : {}) });
  }),
);

// --- Saved passengers -------------------------------------------------------
authRouter.get('/passengers', requireAuth, asyncHandler(async (req, res) => {
  const repo = await getRepository();
  res.json({ passengers: await repo.listSavedPassengers(req.user!.id) });
}));

authRouter.post(
  '/passengers',
  requireAuth,
  validateBody(passengerSchema),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const data = req.body as z.infer<typeof passengerSchema>;
    const saved = await repo.addSavedPassenger({
      ...data,
      userId: req.user!.id,
      seniorCitizen: data.seniorCitizen || data.age >= 60,
    });
    await audit(repo, req, 'passenger.create', 'SavedPassenger', saved.id);
    res.status(201).json({ passenger: saved });
  }),
);

authRouter.delete('/passengers/:id', requireAuth, asyncHandler(async (req, res) => {
  const repo = await getRepository();
  const ok = await repo.removeSavedPassenger(req.user!.id, req.params.id);
  if (!ok) throw ApiError.notFound('Saved passenger not found');
  await audit(repo, req, 'passenger.delete', 'SavedPassenger', req.params.id);
  res.json({ success: true });
}));

// --- Notifications ----------------------------------------------------------
authRouter.get('/notifications', requireAuth, asyncHandler(async (req, res) => {
  const repo = await getRepository();
  const items = await repo.listNotifications(req.user!.id);
  res.json({ notifications: items, unread: items.filter((n) => !n.read).length });
}));

authRouter.post('/notifications/:id/read', requireAuth, asyncHandler(async (req, res) => {
  const repo = await getRepository();
  const ok = await repo.markNotificationRead(req.user!.id, req.params.id);
  if (!ok) throw ApiError.notFound('Notification not found');
  res.json({ success: true });
}));

authRouter.post('/notifications/read-all', requireAuth, asyncHandler(async (req, res) => {
  const repo = await getRepository();
  const count = await repo.markAllNotificationsRead(req.user!.id);
  res.json({ success: true, updated: count });
}));
