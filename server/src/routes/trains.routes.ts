import { Router } from 'express';
import { z } from 'zod';
import { getRepository } from '../repo';
import { ApiError, asyncHandler } from '../middleware/errors';
import { parseQuery } from '../middleware/validate';
import { getRailwayProvider } from '../services/provider';
import { availabilityForTrain, classAvailability, trainRunsOn, QUOTAS } from '../services/availability';
import { computeFare, perPassengerFare } from '../services/fare';
import { demoLiveStatus } from '../services/liveStatus';
import { isValidIsoDate, todayIso } from '../lib/utils';
import type { ClassCode, Quota, Train, TrainStop } from '../types';

export const trainsRouter = Router();

const quotaSchema = z.enum(['GENERAL', 'LADIES', 'SENIOR_CITIZEN', 'TATKAL', 'DIVYAANG']).default('GENERAL');
const classSchema = z.enum(['1A', '2A', '3A', 'SL', 'CC', 'EC', '2S']);

const searchSchema = z.object({
  from: z.string().trim().toUpperCase().length(2).or(z.string().trim().toUpperCase().min(2).max(8)),
  to: z.string().trim().toUpperCase().min(2).max(8),
  date: z.string().refine(isValidIsoDate, 'Use a valid journey date (YYYY-MM-DD)'),
  class: classSchema.optional(),
  quota: quotaSchema,
  passengers: z.coerce.number().int().min(1).max(6).default(1),
  departureFrom: z.string().optional(),
  departureTo: z.string().optional(),
  types: z.string().optional(),
  maxFare: z.coerce.number().optional(),
});

const segmentFor = (train: Train, fromCode: string, toCode: string): { from: TrainStop; to: TrainStop } | null => {
  const fromIndex = train.stops.findIndex((s) => s.stationCode === fromCode);
  const toIndex = train.stops.findIndex((s) => s.stationCode === toCode);
  if (fromIndex < 0 || toIndex < 0 || toIndex <= fromIndex) return null;
  return { from: train.stops[fromIndex]!, to: train.stops[toIndex]! };
};

const segmentDuration = (from: TrainStop, to: TrainStop): number => {
  const fromMin = Number((from.departure ?? '00:00').slice(0, 2)) * 60 + Number((from.departure ?? '00:00').slice(3, 5));
  const toMin = Number((to.arrival ?? '23:59').slice(0, 2)) * 60 + Number((to.arrival ?? '23:59').slice(3, 5));
  return (to.day - from.day) * 1440 + toMin - fromMin;
};

const toMinutes = (t?: string | null): number =>
  t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : 0;

/** GET /api/trains/search?from=NDLS&to=BSB&date=2026-12-10&class=CC&quota=GENERAL */
trainsRouter.get(
  '/search',
  asyncHandler(async (req, res) => {
    const q = parseQuery(searchSchema, req);
    if (q.from === q.to) throw ApiError.badRequest('Source and destination stations must be different.');

    const repo = await getRepository();
    const provider = getRailwayProvider();
    const stations = await repo.listStations();
    const stationByCode = new Map(stations.map((s) => [s.code, s]));

    if (!stationByCode.has(q.from)) throw ApiError.badRequest(`Unknown station code "${q.from}"`);
    if (!stationByCode.has(q.to)) throw ApiError.badRequest(`Unknown station code "${q.to}"`);

    const trains = await provider.listTrains();
    const types = q.types ? q.types.split(',').map((t) => t.trim()).filter(Boolean) : null;

    const results = trains
      .map((train) => {
        const segment = segmentFor(train, q.from, q.to);
        if (!segment) return null;
        if (!trainRunsOn(train, q.date)) return null;
        if (types && types.length && !types.includes(train.type)) return null;

        const classes = train.classes
          .filter((c) => (q.class ? c.code === q.class : true))
          .map((c) => {
            const row = classAvailability(train, q.date, c.code as ClassCode, q.quota as Quota);
            const fare = computeFare({
              train, classCode: c.code as ClassCode, fromStop: segment.from, toStop: segment.to,
              passengerCount: q.passengers, quota: q.quota as Quota,
            });
            return { ...row, fare: fare.perPassenger, totalFare: fare.totalFare, seatsForParty: row.availableSeats >= q.passengers };
          });

        if (classes.length === 0) return null;

        const cheapest = Math.min(...classes.map((c) => c.fare));
        if (q.maxFare && cheapest > q.maxFare) return null;

        const departure = segment.from.departure;
        const arrival = segment.to.arrival;
        const depMin = toMinutes(departure);
        if (q.departureFrom && depMin < toMinutes(q.departureFrom)) return null;
        if (q.departureTo && depMin > toMinutes(q.departureTo)) return null;

        return {
          id: train.id,
          number: train.number,
          name: train.name,
          type: train.type,
          runsOn: train.runsOn,
          source: 'demo' as const,
          from: {
            code: segment.from.stationCode,
            name: segment.from.stationName,
            city: stationByCode.get(segment.from.stationCode)?.city ?? '',
            departure,
            day: segment.from.day,
            platform: segment.from.platform,
          },
          to: {
            code: segment.to.stationCode,
            name: segment.to.stationName,
            city: stationByCode.get(segment.to.stationCode)?.city ?? '',
            arrival,
            day: segment.to.day,
            platform: segment.to.platform,
          },
          durationMin: segmentDuration(segment.from, segment.to),
          distanceKm: segment.to.distanceKm - segment.from.distanceKm,
          classes,
          cheapestFare: cheapest,
        };
      })
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
      .sort((a, b) => toMinutes(a.from.departure) - toMinutes(b.from.departure));

    res.json({
      query: {
        from: { code: q.from, name: stationByCode.get(q.from)!.name },
        to: { code: q.to, name: stationByCode.get(q.to)!.name },
        date: q.date,
        class: q.class ?? null,
        quota: q.quota,
        passengers: q.passengers,
      },
      count: results.length,
      trains: results,
      quotas: QUOTAS,
      source: provider.isDemo ? 'demo' : 'provider',
      disclaimer: provider.isDemo
        ? 'Demo timetable and availability generated by RailSeva. Not official railway data.'
        : 'Availability supplied by the configured railway data provider.',
    });
  }),
);

/** GET /api/trains — browse the catalogue (used by admin + home page) */
trainsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const provider = getRailwayProvider();
    const trains = await provider.listTrains();
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    const filtered = type ? trains.filter((t) => t.type === type) : trains;
    res.json({
      count: filtered.length,
      trains: filtered.map((t) => ({
        id: t.id, number: t.number, name: t.name, type: t.type,
        sourceCode: t.sourceCode, destCode: t.destCode, sourceName: t.sourceName, destName: t.destName,
        runsOn: t.runsOn, distanceKm: t.distanceKm, durationMin: t.durationMin,
        classes: t.classes.map((c) => c.code), active: t.active,
      })),
      source: provider.isDemo ? 'demo' : 'provider',
    });
  }),
);

/** GET /api/trains/:id */
trainsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const provider = getRailwayProvider();
    const train = await provider.getTrain(req.params.id);
    if (!train) throw ApiError.notFound('Train not found');
    const date = typeof req.query.date === 'string' && isValidIsoDate(req.query.date) ? req.query.date : todayIso();
    const fromCode = typeof req.query.from === 'string' ? req.query.from.toUpperCase() : train.stops[0]!.stationCode;
    const toCode = typeof req.query.to === 'string' ? req.query.to.toUpperCase() : train.stops[train.stops.length - 1]!.stationCode;
    const segment = segmentFor(train, fromCode, toCode) ?? { from: train.stops[0]!, to: train.stops[train.stops.length - 1]! };

    res.json({
      train,
      date,
      runsOnDate: trainRunsOn(train, date),
      from: segment.from,
      to: segment.to,
      durationMin: segmentDuration(segment.from, segment.to),
      distanceKm: segment.to.distanceKm - segment.from.distanceKm,
      classes: train.classes.map((c) => ({
        ...c,
        fare: perPassengerFare(train, c.code as ClassCode, segment.from, segment.to),
      })),
      source: provider.isDemo ? 'demo' : 'provider',
    });
  }),
);

/** GET /api/trains/:id/schedule */
trainsRouter.get(
  '/:id/schedule',
  asyncHandler(async (req, res) => {
    const provider = getRailwayProvider();
    const train = await provider.getTrain(req.params.id);
    if (!train) throw ApiError.notFound('Train not found');
    res.json({
      trainNumber: train.number,
      trainName: train.name,
      type: train.type,
      runsOn: train.runsOn,
      distanceKm: train.distanceKm,
      durationMin: train.durationMin,
      stops: train.stops,
      source: provider.isDemo ? 'demo' : 'provider',
    });
  }),
);

/** GET /api/trains/:id/availability?date=YYYY-MM-DD&quota=GENERAL */
trainsRouter.get(
  '/:id/availability',
  asyncHandler(async (req, res) => {
    const date = typeof req.query.date === 'string' && isValidIsoDate(req.query.date) ? req.query.date : todayIso();
    const quota = (typeof req.query.quota === 'string' ? req.query.quota : 'GENERAL') as Quota;
    const passengers = Number(req.query.passengers ?? 1);

    const provider = getRailwayProvider();
    const train = await provider.getTrain(req.params.id);
    if (!train) throw ApiError.notFound('Train not found');

    const fromCode = typeof req.query.from === 'string' ? req.query.from.toUpperCase() : train.stops[0]!.stationCode;
    const toCode = typeof req.query.to === 'string' ? req.query.to.toUpperCase() : train.stops[train.stops.length - 1]!.stationCode;
    const segment = segmentFor(train, fromCode, toCode) ?? { from: train.stops[0]!, to: train.stops[train.stops.length - 1]! };

    const rows = availabilityForTrain(train, date, quota);
    const enriched = rows.map((row) => ({
      ...row,
      fareBreakdown: computeFare({
        train, classCode: row.classCode, fromStop: segment.from, toStop: segment.to,
        passengerCount: Number.isFinite(passengers) && passengers > 0 ? Math.min(6, passengers) : 1,
        quota,
      }),
      canBook: row.availableSeats >= Math.max(1, passengers) || row.status === 'RAC' || row.status === 'WAITLIST',
    }));

    res.json({
      train: { id: train.id, number: train.number, name: train.name, type: train.type },
      journeyDate: date,
      quota,
      runsOnDate: trainRunsOn(train, date),
      from: segment.from,
      to: segment.to,
      classes: enriched,
      conditions: [
        'Availability shown here is demo data generated by RailSeva, not an official railway feed.',
        'RAC passengers share a berth until a confirmed berth is released.',
        'Waitlisted tickets are not confirmed unless the chart prepares with a cleared position.',
        'Carry a valid photo ID matching the passenger details entered at booking.',
      ],
      source: provider.isDemo ? 'demo' : 'provider',
    });
  }),
);

/** GET /api/trains/:id/live?date=YYYY-MM-DD */
trainsRouter.get(
  '/:id/live',
  asyncHandler(async (req, res) => {
    const provider = getRailwayProvider();
    const train = await provider.getTrain(req.params.id);
    if (!train) throw ApiError.notFound('Train not found');
    const date = typeof req.query.date === 'string' && isValidIsoDate(req.query.date) ? req.query.date : todayIso();
    const status = provider.isDemo ? demoLiveStatus(train, date) : await provider.getLiveStatus(train, date);
    res.json(status);
  }),
);
