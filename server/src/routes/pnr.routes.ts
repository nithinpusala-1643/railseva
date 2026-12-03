import { Router } from 'express';
import { getRepository } from '../repo';
import { ApiError, asyncHandler } from '../middleware/errors';
import { getRailwayProvider } from '../services/provider';
import type { Booking } from '../types';

export const pnrRouter = Router();

/** Maps a stored booking to the same shape the PNR page renders. */
const fromBooking = (b: Booking) => ({
  pnr: b.pnr,
  trainNumber: b.trainNumber,
  trainName: b.trainName,
  trainType: b.trainType,
  journeyDate: b.journeyDate,
  fromCode: b.fromCode,
  toCode: b.toCode,
  fromName: b.fromName,
  toName: b.toName,
  classCode: b.classCode,
  className: b.className,
  quota: b.quota,
  chartPrepared: b.chartPrepared,
  bookingStatus: b.status,
  passengers: b.passengers.map((p, i) => ({
    passenger: i + 1,
    bookingStatus: String(p.status),
    currentStatus:
      p.status === 'CONFIRMED' && p.coach && p.berth
        ? `CNF ${p.coach}/${p.berth}`
        : String(p.status),
    coach: p.coach,
    berth: p.berth,
    berthType: p.berthType,
  })),
  boardingPoint: b.boardingPoint,
  source: 'demo' as const,
  disclaimer: 'Demo booking held in the RailSeva store. Not a railway-issued PNR and not valid for travel.',
});

/**
 * GET /api/pnr/:number
 * Bookings created in RailSeva are returned exactly; any other well-formed
 * 10-digit PNR falls back to the demo generator so the page stays explorable.
 */
pnrRouter.get(
  '/:number',
  asyncHandler(async (req, res) => {
    const pnr = req.params.number.replace(/\s/g, '');
    if (!/^\d{10}$/.test(pnr)) {
      throw ApiError.badRequest('A PNR is exactly 10 digits. Please check and try again.');
    }

    const repo = await getRepository();
    const booking = await repo.getBookingByPnr(pnr);
    if (booking) {
      res.json({ ...fromBooking(booking), found: true });
      return;
    }

    const provider = getRailwayProvider();
    const enquiry = await provider.getPnrStatus(pnr);
    if (!enquiry) throw ApiError.notFound('No booking found for this PNR');
    res.json({ ...enquiry, found: false });
  }),
);
