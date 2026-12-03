import type { Repository } from './types';
import type {
  AuditLogRecord, Booking, BookingPassenger, ContactMessageRecord, NotificationRecord,
  PaymentRecord, RefundRecord, SavedPassengerRecord, Station, Train, UserRecord,
} from '../types';
import { config } from '../config';

/**
 * PostgreSQL repository (Prisma).
 *
 * Only used when DATABASE_URL is set. `@prisma/client` is imported dynamically
 * and typed loosely on purpose: the generated client is produced by
 * `npm run db:generate`, so a fresh clone without a database still builds and
 * runs in demo mode.
 */
type Db = any;

const iso = (d: Date | string | null | undefined): string => (d ? new Date(d).toISOString() : '');
const isoDate = (d: Date | string): string => new Date(d).toISOString().slice(0, 10);

function mapTrain(row: Db): Train {
  const stops = (row.stops ?? []).slice().sort((a: Db, b: Db) => a.seq - b.seq);
  return {
    id: row.id,
    number: row.number,
    name: row.name,
    type: row.type,
    sourceCode: row.sourceCode,
    destCode: row.destCode,
    sourceName: stops[0]?.stationCode ?? row.sourceCode,
    destName: stops[stops.length - 1]?.stationCode ?? row.destCode,
    runsOn: row.runsOn ?? [],
    distanceKm: row.distanceKm,
    durationMin: row.durationMin,
    active: row.active,
    classes: (row.classes ?? []).map((c: Db) => ({ code: c.code, name: c.name, baseFare: c.baseFare, seats: c.seats })),
    stops: stops.map((s: Db) => ({
      seq: s.seq,
      stationCode: s.stationCode,
      stationName: s.stationCode,
      city: '',
      arrival: s.arrival,
      departure: s.departure,
      day: s.day,
      distanceKm: s.distanceKm,
      haltMin: s.haltMin,
      platform: s.platform,
    })),
  };
}

function mapBooking(row: Db): Booking {
  const train = row.train ? mapTrain(row.train) : null;
  const fromStop = train?.stops.find((s) => s.stationCode === row.fromCode);
  const toStop = train?.stops.find((s) => s.stationCode === row.toCode);
  return {
    id: row.id,
    pnr: row.pnr,
    userId: row.userId,
    trainId: row.trainId,
    trainNumber: train?.number ?? '',
    trainName: train?.name ?? '',
    trainType: train?.type ?? 'Express',
    journeyDate: isoDate(row.journeyDate),
    fromCode: row.fromCode,
    toCode: row.toCode,
    fromName: fromStop?.stationName ?? row.fromCode,
    toName: toStop?.stationName ?? row.toCode,
    departure: fromStop?.departure ?? null,
    arrival: toStop?.arrival ?? null,
    durationMin: train?.durationMin ?? 0,
    distanceKm: (toStop?.distanceKm ?? 0) - (fromStop?.distanceKm ?? 0),
    classCode: row.classCode,
    className: train?.classes.find((c) => c.code === row.classCode)?.name ?? row.classCode,
    quota: row.quota,
    status: row.status,
    coach: row.coach,
    boardingPoint: row.boardingPoint ?? '',
    passengers: (row.passengers ?? []).map((p: Db) => ({
      name: p.name, age: p.age, gender: p.gender,
      berthPreference: p.berthPreference, nationality: p.nationality,
      seniorCitizen: p.seniorCitizen, status: p.status,
      coach: p.coach, berth: p.berth, berthType: p.berthType,
    })) as BookingPassenger[],
    fare: {
      baseFare: row.baseFare,
      reservationFee: row.reservationFee,
      superfastFee: row.superfastFee,
      gst: row.gst,
      convenienceFee: row.convenienceFee,
      totalFare: row.totalFare,
      currency: 'INR',
      perPassenger: Math.round(row.baseFare / Math.max(1, row.passengers?.length ?? 1)),
    },
    contactName: row.contactName,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
    chartPrepared: row.chartPrepared,
    refundAmount: row.refundAmount,
    cancelledAt: row.cancelledAt ? iso(row.cancelledAt) : null,
    createdAt: iso(row.createdAt),
    payment: row.payments?.[0]
      ? {
          id: row.payments[0].id,
          bookingId: row.payments[0].bookingId,
          orderId: row.payments[0].orderId,
          provider: row.payments[0].provider,
          method: row.payments[0].method,
          amount: row.payments[0].amount,
          currency: row.payments[0].currency,
          status: row.payments[0].status,
          providerPaymentId: row.payments[0].providerPaymentId,
          signatureVerified: row.payments[0].signatureVerified,
          createdAt: iso(row.payments[0].createdAt),
        }
      : null,
  };
}

const BOOKING_INCLUDE = { passengers: true, payments: true, train: { include: { stops: true, classes: true } } };

export async function createPrismaRepository(): Promise<Repository> {
  // Non-literal specifier: keeps `tsc` from resolving @prisma/client at build
  // time, so the project compiles without a generated client.
  const clientModule = '@prisma/client';
  const mod: any = await import(clientModule);
  const db: Db = new mod.PrismaClient();
  await db.$connect();

  const mapUser = (u: Db): UserRecord => ({
    id: u.id, name: u.name, email: u.email, phone: u.phone,
    passwordHash: u.passwordHash, role: u.role, emailVerified: u.emailVerified,
    otpCode: u.otpCode, otpExpiresAt: u.otpExpiresAt ? iso(u.otpExpiresAt) : null,
    resetToken: u.resetToken, resetTokenExpires: u.resetTokenExpires ? iso(u.resetTokenExpires) : null,
    preferredLanguage: u.preferredLanguage, createdAt: iso(u.createdAt), updatedAt: iso(u.updatedAt),
  });

  return {
    kind: 'postgres',

    async createUser(input) {
      const u = await db.user.create({
        data: {
          name: input.name, email: input.email.toLowerCase(), phone: input.phone,
          passwordHash: input.passwordHash, role: input.role,
          emailVerified: input.emailVerified, otpCode: input.otpCode,
          otpExpiresAt: input.otpExpiresAt ? new Date(input.otpExpiresAt) : null,
          preferredLanguage: input.preferredLanguage,
        },
      });
      return mapUser(u);
    },
    async findUserByEmail(email) {
      const u = await db.user.findUnique({ where: { email: email.toLowerCase() } });
      return u ? mapUser(u) : null;
    },
    async findUserById(id) {
      const u = await db.user.findUnique({ where: { id } });
      return u ? mapUser(u) : null;
    },
    async updateUser(id, patch) {
      const data: Db = { ...patch };
      if (patch.otpExpiresAt) data.otpExpiresAt = new Date(patch.otpExpiresAt);
      if (patch.resetTokenExpires) data.resetTokenExpires = new Date(patch.resetTokenExpires);
      const u = await db.user.update({ where: { id }, data });
      return mapUser(u);
    },
    async listUsers() {
      const rows = await db.user.findMany({ orderBy: { createdAt: 'desc' } });
      return rows.map(mapUser);
    },
    async deleteUser(id) {
      await db.user.delete({ where: { id } });
      return true;
    },

    async listSavedPassengers(userId) {
      const rows = await db.savedPassenger.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
      return rows.map((p: Db) => ({
        id: p.id, userId: p.userId, name: p.name, age: p.age, gender: p.gender,
        berthPreference: p.berthPreference, nationality: p.nationality,
        seniorCitizen: p.seniorCitizen, createdAt: iso(p.createdAt),
      })) as SavedPassengerRecord[];
    },
    async addSavedPassenger(input) {
      const p = await db.savedPassenger.create({ data: input });
      return { ...input, id: p.id, createdAt: iso(p.createdAt) } as SavedPassengerRecord;
    },
    async removeSavedPassenger(userId, id) {
      const res = await db.savedPassenger.deleteMany({ where: { id, userId } });
      return res.count > 0;
    },

    async listStations() {
      const rows = await db.station.findMany({ orderBy: { name: 'asc' } });
      return rows.map((s: Db) => ({
        code: s.code, name: s.name, city: s.city, state: s.state,
        zone: s.zone ?? '', lat: s.lat ?? 0, lng: s.lng ?? 0,
      })) as Station[];
    },
    async listTrains() {
      const rows = await db.train.findMany({ include: { stops: true, classes: true } });
      return rows.map(mapTrain);
    },
    async getTrainById(id) {
      const row = await db.train.findUnique({ where: { id }, include: { stops: true, classes: true } });
      return row ? mapTrain(row) : null;
    },
    async getTrainByNumber(number) {
      const row = await db.train.findUnique({ where: { number }, include: { stops: true, classes: true } });
      return row ? mapTrain(row) : null;
    },
    async setTrainActive(id, active) {
      await db.train.update({ where: { id }, data: { active } });
      return true;
    },

    async createBooking(b) {
      const row = await db.booking.create({
        data: {
          id: b.id, pnr: b.pnr, userId: b.userId, trainId: b.trainId,
          journeyDate: new Date(`${b.journeyDate}T00:00:00.000Z`),
          fromCode: b.fromCode, toCode: b.toCode, classCode: b.classCode,
          quota: b.quota, status: b.status, coach: b.coach, boardingPoint: b.boardingPoint,
          baseFare: b.fare.baseFare, reservationFee: b.fare.reservationFee,
          superfastFee: b.fare.superfastFee, gst: b.fare.gst,
          convenienceFee: b.fare.convenienceFee, totalFare: b.fare.totalFare,
          contactName: b.contactName, contactEmail: b.contactEmail, contactPhone: b.contactPhone,
          passengers: {
            create: b.passengers.map((p) => ({
              name: p.name, age: p.age, gender: p.gender,
              berthPreference: p.berthPreference, nationality: p.nationality,
              seniorCitizen: p.seniorCitizen, status: String(p.status),
              coach: p.coach, berth: p.berth, berthType: p.berthType,
            })),
          },
        },
        include: BOOKING_INCLUDE,
      });
      return mapBooking(row);
    },
    async getBookingById(id) {
      const row = await db.booking.findUnique({ where: { id }, include: BOOKING_INCLUDE });
      return row ? mapBooking(row) : null;
    },
    async getBookingByPnr(pnr) {
      const row = await db.booking.findUnique({ where: { pnr }, include: BOOKING_INCLUDE });
      return row ? mapBooking(row) : null;
    },
    async listBookingsByUser(userId) {
      const rows = await db.booking.findMany({ where: { userId }, include: BOOKING_INCLUDE, orderBy: { createdAt: 'desc' } });
      return rows.map(mapBooking);
    },
    async listBookings() {
      const rows = await db.booking.findMany({ include: BOOKING_INCLUDE, orderBy: { createdAt: 'desc' } });
      return rows.map(mapBooking);
    },
    async updateBooking(id, patch) {
      const data: Db = {};
      if (patch.status) data.status = patch.status;
      if (patch.coach !== undefined) data.coach = patch.coach;
      if (patch.refundAmount !== undefined) data.refundAmount = patch.refundAmount;
      if (patch.cancelledAt !== undefined) data.cancelledAt = patch.cancelledAt ? new Date(patch.cancelledAt) : null;
      if (patch.chartPrepared !== undefined) data.chartPrepared = patch.chartPrepared;
      const row = await db.booking.update({ where: { id }, data, include: BOOKING_INCLUDE });
      return mapBooking(row);
    },

    async createPayment(p) {
      const row = await db.payment.create({
        data: {
          id: p.id, bookingId: p.bookingId, orderId: p.orderId, provider: p.provider,
          method: p.method, amount: p.amount, currency: p.currency, status: p.status,
          providerPaymentId: p.providerPaymentId, signatureVerified: p.signatureVerified,
        },
      });
      return { ...p, id: row.id, createdAt: iso(row.createdAt) };
    },
    async getPaymentByOrderId(orderId) {
      const p = await db.payment.findUnique({ where: { orderId } });
      if (!p) return null;
      return {
        id: p.id, bookingId: p.bookingId, orderId: p.orderId, provider: p.provider,
        method: p.method, amount: p.amount, currency: p.currency, status: p.status,
        providerPaymentId: p.providerPaymentId, signatureVerified: p.signatureVerified,
        createdAt: iso(p.createdAt),
      } as PaymentRecord;
    },
    async updatePayment(id, patch) {
      const p = await db.payment.update({ where: { id }, data: patch });
      return {
        id: p.id, bookingId: p.bookingId, orderId: p.orderId, provider: p.provider,
        method: p.method, amount: p.amount, currency: p.currency, status: p.status,
        providerPaymentId: p.providerPaymentId, signatureVerified: p.signatureVerified,
        createdAt: iso(p.createdAt),
      } as PaymentRecord;
    },
    async listPayments() {
      const rows = await db.payment.findMany({ orderBy: { createdAt: 'desc' } });
      return rows.map((p: Db) => ({
        id: p.id, bookingId: p.bookingId, orderId: p.orderId, provider: p.provider,
        method: p.method, amount: p.amount, currency: p.currency, status: p.status,
        providerPaymentId: p.providerPaymentId, signatureVerified: p.signatureVerified,
        createdAt: iso(p.createdAt),
      })) as PaymentRecord[];
    },

    async createRefund(r) {
      const row = await db.refund.create({
        data: {
          id: r.id, bookingId: r.bookingId, paymentId: r.paymentId, amount: r.amount,
          status: r.status, reason: r.reason,
          processedAt: r.processedAt ? new Date(r.processedAt) : null,
        },
      });
      return { ...r, id: row.id, createdAt: iso(row.createdAt) };
    },
    async listRefunds() {
      const rows = await db.refund.findMany({ orderBy: { createdAt: 'desc' } });
      return rows.map((r: Db) => ({
        id: r.id, bookingId: r.bookingId, paymentId: r.paymentId, amount: r.amount,
        status: r.status, reason: r.reason,
        processedAt: r.processedAt ? iso(r.processedAt) : null, createdAt: iso(r.createdAt),
      })) as RefundRecord[];
    },
    async updateRefund(id, patch) {
      const r = await db.refund.update({ where: { id }, data: patch });
      return {
        id: r.id, bookingId: r.bookingId, paymentId: r.paymentId, amount: r.amount,
        status: r.status, reason: r.reason,
        processedAt: r.processedAt ? iso(r.processedAt) : null, createdAt: iso(r.createdAt),
      } as RefundRecord;
    },

    async createNotification(n) {
      const row = await db.notification.create({ data: n });
      return { ...n, id: row.id, createdAt: iso(row.createdAt) };
    },
    async listNotifications(userId) {
      const rows = await db.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
      return rows.map((n: Db) => ({
        id: n.id, userId: n.userId, title: n.title, body: n.body,
        type: n.type, read: n.read, createdAt: iso(n.createdAt),
      })) as NotificationRecord[];
    },
    async markNotificationRead(userId, id) {
      const res = await db.notification.updateMany({ where: { id, userId }, data: { read: true } });
      return res.count > 0;
    },
    async markAllNotificationsRead(userId) {
      const res = await db.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
      return res.count;
    },

    async createAuditLog(log) {
      const row = await db.auditLog.create({
        data: {
          id: log.id, actorId: log.actorId, actorRole: log.actorRole, action: log.action,
          entity: log.entity, entityId: log.entityId, meta: log.meta ?? undefined, ip: log.ip,
        },
      });
      return { ...log, createdAt: iso(row.createdAt) };
    },
    async listAuditLogs(limit = 100) {
      const rows = await db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
      return rows.map((a: Db) => ({
        id: a.id, actorId: a.actorId, actorRole: a.actorRole, action: a.action,
        entity: a.entity, entityId: a.entityId, meta: a.meta, ip: a.ip,
        createdAt: iso(a.createdAt),
      })) as AuditLogRecord[];
    },
    async createContactMessage(m) {
      const row = await db.contactMessage.create({ data: m });
      return { ...m, id: row.id, createdAt: iso(row.createdAt) };
    },
    async listContactMessages() {
      const rows = await db.contactMessage.findMany({ orderBy: { createdAt: 'desc' } });
      return rows.map((m: Db) => ({
        id: m.id, name: m.name, email: m.email, subject: m.subject,
        message: m.message, status: m.status, createdAt: iso(m.createdAt),
      })) as ContactMessageRecord[];
    },
  };
}

export const prismaEnabled = () => Boolean(config.databaseUrl);
