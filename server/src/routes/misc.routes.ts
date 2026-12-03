import { Router } from 'express';
import { z } from 'zod';
import { getRepository } from '../repo';
import { ApiError, asyncHandler } from '../middleware/errors';
import { validateBody } from '../middleware/validate';
import { getRailwayProvider, providerInfo } from '../services/provider';
import { demoLiveStatus } from '../services/liveStatus';
import { audit } from '../services/audit';
import { newId, todayIso } from '../lib/utils';
import { config, isDemoData } from '../config';
import { FAQS, POLICIES } from '../data/content';

export const miscRouter = Router();

/** GET /api/health */
miscRouter.get('/health', asyncHandler(async (_req, res) => {
  const repository = await getRepository();
  res.json({
    status: 'ok',
    service: 'railseva-api',
    mode: config.mode,
    database: repository.kind,
    demoData: isDemoData,
    time: new Date().toISOString(),
  });
}));

/** GET /api/meta — what the client needs to label the environment honestly */
miscRouter.get('/meta', (_req, res) => {
  res.json({
    appName: 'RailSeva',
    tagline: 'Your Journey Begins Here',
    ...providerInfo(),
    payments: { provider: config.payments.provider, demo: config.payments.provider === 'simulated' },
    otpEnabled: config.auth.otpEnabled,
    disclaimer:
      'RailSeva is an independent demonstration project. It is not affiliated with IRCTC or Indian Railways, and no real tickets, PNRs or live running data are provided.',
  });
});

/** GET /api/stations?q=del */
miscRouter.get(
  '/stations',
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const stations = await repo.listStations();
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const limit = Math.min(50, Number(req.query.limit ?? 20) || 20);
    const matches = q
      ? stations.filter(
          (s) =>
            s.code.toLowerCase().includes(q) ||
            s.name.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q),
        )
      : stations;
    res.json({ count: matches.length, stations: matches.slice(0, limit) });
  }),
);

/** GET /api/live/status?q=12951 — live running status by number or name */
miscRouter.get(
  '/live/status',
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) throw ApiError.badRequest('Enter a train number or train name');
    const date = typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : todayIso();

    const provider = getRailwayProvider();
    const trains = await provider.listTrains();
    const lowered = q.toLowerCase();
    const train =
      trains.find((t) => t.number === q) ??
      trains.find((t) => t.name.toLowerCase().includes(lowered)) ??
      null;
    if (!train) throw ApiError.notFound(`No train matches "${q}". Try a number like 12951 or a name like Rajdhani.`);

    const status = provider.isDemo ? demoLiveStatus(train, date) : await provider.getLiveStatus(train, date);
    res.json(status);
  }),
);

/** GET /api/content/faqs */
miscRouter.get('/content/faqs', (_req, res) => res.json({ faqs: FAQS }));

/** GET /api/content/policies */
miscRouter.get('/content/policies', (_req, res) => res.json({ policies: POLICIES }));

/** POST /api/contact */
miscRouter.post(
  '/contact',
  validateBody(
    z.object({
      name: z.string().trim().min(2, 'Please tell us your name').max(60),
      email: z.string().trim().toLowerCase().email('Enter a valid email address'),
      subject: z.string().trim().min(3, 'Add a short subject').max(120),
      message: z.string().trim().min(10, 'Please add a few more details').max(2000),
    }),
  ),
  asyncHandler(async (req, res) => {
    const repo = await getRepository();
    const body = req.body as { name: string; email: string; subject: string; message: string };
    const saved = await repo.createContactMessage({
      id: newId('msg-'),
      ...body,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    });
    await audit(repo, req, 'contact.message', 'ContactMessage', saved.id, { subject: body.subject });
    res.status(201).json({
      success: true,
      ticket: saved.id,
      message: 'Thanks — your message is in. Our demo support desk replies within one working day.',
    });
  }),
);

/** GET /api/content/stats — small public counters for the homepage */
miscRouter.get(
  '/content/stats',
  asyncHandler(async (_req, res) => {
    const repo = await getRepository();
    const [trains, stations, bookings] = await Promise.all([
      repo.listTrains(), repo.listStations(), repo.listBookings(),
    ]);
    res.json({
      trains: trains.length,
      stations: stations.length,
      bookings: bookings.length,
      routes: new Set(trains.map((t) => `${t.sourceCode}-${t.destCode}`)).size,
    });
  }),
);
