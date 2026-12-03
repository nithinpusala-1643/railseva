import { Router } from 'express';
import { z } from 'zod';
import { getRepository } from '../repo';
import { ApiError, asyncHandler } from '../middleware/errors';
import { requireAdmin } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { audit } from '../services/audit';
import { providerInfo } from '../services/provider';
import { addDaysIso, todayIso } from '../lib/utils';

export const adminRouter = Router();

// Every admin route sits behind role-based authorisation.
adminRouter.use(requireAdmin);

/** GET /api/admin/dashboard */
adminRouter.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const repo = await getRepository();
    const [users, bookings, payments, refunds, trains, audits] = await Promise.all([
      repo.listUsers(),
      repo.listBookings(),
      repo.listPayments(),
      repo.listRefunds(),
      repo.listTrains(),
      repo.listAuditLogs(20),
    ]);

    const paid = payments.filter((p) => p.status === 'PAID' || p.status === 'REFUNDED');
    const revenue = paid.reduce((sum, p) => sum + p.amount, 0);
    const refunded = refunds.filter((r) => r.status === 'PROCESSED').reduce((sum, r) => sum + r.amount, 0);
    const activeBookings = bookings.filter((b) => b.status !== 'CANCELLED');

    // 7-day booking + revenue trend
    const trend = Array.from({ length: 7 }, (_, i) => {
      const date = addDaysIso(todayIso(), -(6 - i));
      const dayBookings = bookings.filter((b) => b.createdAt.slice(0, 10) === date);
      const dayRevenue = paid.filter((p) => p.createdAt.slice(0, 10) === date).reduce((s, p) => s + p.amount, 0);
      return { date, bookings: dayBookings.length, revenue: dayRevenue };
    });

    const routeCounts = new Map<string, number>();
    bookings.forEach((b) => {
      const key = `${b.fromCode} → ${b.toCode}`;
      routeCounts.set(key, (routeCounts.get(key) ?? 0) + 1);
    });
    const topRoutes = [...routeCounts.entries()]
      .map(([route, count]) => ({ route, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    res.json({
      stats: {
        totalUsers: users.length,
        totalBookings: bookings.length,
        activeBookings: activeBookings.length,
        cancelledBookings: bookings.filter((b) => b.status === 'CANCELLED').length,
        revenue,
        refunded,
        netRevenue: revenue - refunded,
        activeTrains: trains.filter((t) => t.active).length,
        totalTrains: trains.length,
        pendingRefunds: refunds.filter((r) => r.status === 'PENDING').length,
      },
      trend,
      statusBreakdown: ['CONFIRMED', 'RAC', 'WAITLIST', 'CANCELLED', 'COMPLETED'].map((status) => ({
        status,
        count: bookings.filter((b) => b.status === status).length,
      })),
      topRoutes,
      recentBookings: bookings.slice(0, 8),
      recentAudit: audits,
      provider: providerInfo(),
      generatedAt: new Date().toISOString(),
    });
  }),
);

/** GET /api/admin/users */
adminRouter.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const repo = await getRepository();
    const users = await repo.listUsers();
    const bookings = await repo.listBookings();
    res.json({
      count: users.length,
      users: users.map((u) => {
        const own = bookings.filter((b) => b.userId === u.id);
        return {
          id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role,
          emailVerified: u.emailVerified, createdAt: u.createdAt,
          bookings: own.length,
          spend: own.reduce((s, b) => s + b.fare.totalFare, 0),
        };
      }),
    });
  }),
);

/** DELETE /api/admin/users/:id */
adminRouter.delete(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const target = await repo.findUserById(req.params.id);
    if (!target) throw ApiError.notFound('User not found');
    if (target.role === 'ADMIN') throw ApiError.forbidden('Admin accounts cannot be deleted from the panel');
    await repo.deleteUser(target.id);
    await audit(repo, req, 'admin.user.delete', 'User', target.id, { email: target.email });
    res.json({ success: true, message: `${target.name} has been removed.` });
  }),
);

/** GET /api/admin/bookings */
adminRouter.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const bookings = await repo.listBookings();
    const filtered = status ? bookings.filter((b) => b.status === status) : bookings;
    res.json({ count: filtered.length, bookings: filtered });
  }),
);

/** GET /api/admin/payments */
adminRouter.get(
  '/payments',
  asyncHandler(async (_req, res) => {
    const repo = await getRepository();
    const payments = await repo.listPayments();
    res.json({
      count: payments.length,
      collected: payments.filter((p) => p.status === 'PAID').reduce((s, p) => s + p.amount, 0),
      payments,
    });
  }),
);

/** GET /api/admin/refunds */
adminRouter.get(
  '/refunds',
  asyncHandler(async (_req, res) => {
    const repo = await getRepository();
    const refunds = await repo.listRefunds();
    res.json({
      count: refunds.length,
      total: refunds.reduce((s, r) => s + r.amount, 0),
      refunds,
    });
  }),
);

/** GET /api/admin/trains */
adminRouter.get(
  '/trains',
  asyncHandler(async (_req, res) => {
    const repo = await getRepository();
    const trains = await repo.listTrains();
    res.json({
      count: trains.length,
      trains: trains.map((t) => ({
        id: t.id, number: t.number, name: t.name, type: t.type,
        sourceCode: t.sourceCode, destCode: t.destCode,
        sourceName: t.sourceName, destName: t.destName,
        runsOn: t.runsOn, distanceKm: t.distanceKm, durationMin: t.durationMin,
        classes: t.classes.map((c) => c.code), active: t.active, stops: t.stops.length,
      })),
    });
  }),
);

/** PATCH /api/admin/trains/:id/status */
adminRouter.patch(
  '/trains/:id/status',
  validateBody(z.object({ active: z.boolean() })),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const { active } = req.body as { active: boolean };
    const ok = await repo.setTrainActive(req.params.id, active);
    if (!ok) throw ApiError.notFound('Train not found');
    await audit(repo, req, 'admin.train.status', 'Train', req.params.id, { active });
    res.json({ success: true, active });
  }),
);

/** GET /api/admin/stations */
adminRouter.get(
  '/stations',
  asyncHandler(async (_req, res) => {
    const repo = await getRepository();
    const stations = await repo.listStations();
    res.json({ count: stations.length, stations });
  }),
);

/** GET /api/admin/audit */
adminRouter.get(
  '/audit',
  asyncHandler(async (_req, res) => {
    const repo = await getRepository();
    res.json({ logs: await repo.listAuditLogs(100) });
  }),
);

/** GET /api/admin/messages — contact form inbox */
adminRouter.get(
  '/messages',
  asyncHandler(async (_req, res) => {
    const repo = await getRepository();
    res.json({ messages: await repo.listContactMessages() });
  }),
);
