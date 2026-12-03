import bcrypt from 'bcryptjs';
import type { Repository } from './types';
import type {
  AuditLogRecord, Booking, ContactMessageRecord, NotificationRecord, PaymentRecord,
  RefundRecord, SavedPassengerRecord, Station, Train, UserRecord,
} from '../types';
import { STATIONS } from '../data/stations';
import { TRAINS } from '../data/trains';
import { config } from '../config';
import { addDaysIso, newId, todayIso } from '../lib/utils';
import { generatePnr } from '../services/pnr';
import { buildSeedBooking, SEED_PASSENGERS } from '../data/seedBookings';

/**
 * In-memory repository — the default for demo mode.
 *
 * No database, no migrations, no credentials: `npm run dev` gives a fully
 * working product. It is seeded with a demo user (with journeys), an admin and
 * a couple of extra accounts so the dashboards have something to show.
 * Data resets whenever the API restarts.
 */
export async function createMemoryRepository(): Promise<Repository> {
  const users: UserRecord[] = [];
  const savedPassengers: SavedPassengerRecord[] = [];
  const bookings: Booking[] = [];
  const payments: PaymentRecord[] = [];
  const refunds: RefundRecord[] = [];
  const notifications: NotificationRecord[] = [];
  const auditLogs: AuditLogRecord[] = [];
  const contactMessages: ContactMessageRecord[] = [];
  const trainOverrides = new Map<string, boolean>();

  const now = () => new Date().toISOString();
  const hash = (pw: string) => bcrypt.hashSync(pw, config.auth.bcryptRounds);

  const makeUser = (
    name: string, email: string, password: string, role: 'USER' | 'ADMIN', phone: string, createdAt: string,
  ): UserRecord => ({
    id: newId('usr-'), name, email, phone,
    passwordHash: hash(password), role,
    emailVerified: true, otpCode: null, otpExpiresAt: null,
    resetToken: null, resetTokenExpires: null,
    preferredLanguage: 'en', createdAt, updatedAt: createdAt,
  });

  const admin = makeUser('RailSeva Admin', config.seed.adminEmail, config.seed.adminPassword, 'ADMIN', '+91 90000 00001', addDaysIso(todayIso(), -120) + 'T06:00:00.000Z');
  const demo = makeUser('Nithin Pusala', config.seed.userEmail, config.seed.userPassword, 'USER', '+91 98765 43210', addDaysIso(todayIso(), -64) + 'T06:00:00.000Z');
  const user2 = makeUser('Arjun Mehta', 'arjun.mehta@example.com', 'Demo@12345', 'USER', '+91 91234 56780', addDaysIso(todayIso(), -30) + 'T06:00:00.000Z');
  const user3 = makeUser('Sara Khan', 'sara.khan@example.com', 'Demo@12345', 'USER', '+91 99887 76655', addDaysIso(todayIso(), -11) + 'T06:00:00.000Z');
  users.push(admin, demo, user2, user3);

  const addSaved = (userId: string, p: Omit<SavedPassengerRecord, 'id' | 'userId' | 'createdAt'>) => {
    savedPassengers.push({ ...p, id: newId('pax-'), userId, createdAt: now() });
  };
  addSaved(demo.id, { ...SEED_PASSENGERS.nitin });
  addSaved(demo.id, { ...SEED_PASSENGERS.lakshmi });
  addSaved(demo.id, { ...SEED_PASSENGERS.arjun });

  // --- Seeded journeys so My Bookings / dashboard / admin are never empty ---
  const seedSpecs = [
    {
      id: 'bkg-1001', userId: demo.id, trainNumber: '12951', fromCode: 'MMCT', toCode: 'NDLS',
      journeyDate: addDaysIso(todayIso(), 9), classCode: '3A' as const,
      passengers: [SEED_PASSENGERS.nitin, SEED_PASSENGERS.lakshmi],
      status: 'CONFIRMED' as const, createdAt: addDaysIso(todayIso(), -3) + 'T11:24:00.000Z',
    },
    {
      id: 'bkg-1002', userId: demo.id, trainNumber: '12002', fromCode: 'NDLS', toCode: 'RKMP',
      journeyDate: addDaysIso(todayIso(), 3), classCode: 'CC' as const,
      passengers: [SEED_PASSENGERS.nitin], status: 'RAC' as const,
      createdAt: addDaysIso(todayIso(), -1) + 'T08:05:00.000Z',
    },
    {
      id: 'bkg-1003', userId: demo.id, trainNumber: '22436', fromCode: 'NDLS', toCode: 'BSB',
      journeyDate: addDaysIso(todayIso(), -18), classCode: 'CC' as const,
      passengers: [SEED_PASSENGERS.nitin], status: 'COMPLETED' as const,
      createdAt: addDaysIso(todayIso(), -25) + 'T15:40:00.000Z',
    },
    {
      id: 'bkg-1004', userId: demo.id, trainNumber: '12621', fromCode: 'NDLS', toCode: 'MAS',
      journeyDate: addDaysIso(todayIso(), -6), classCode: 'SL' as const,
      passengers: [SEED_PASSENGERS.nitin, SEED_PASSENGERS.arjun], status: 'CANCELLED' as const,
      createdAt: addDaysIso(todayIso(), -12) + 'T19:02:00.000Z',
    },
    {
      id: 'bkg-1005', userId: user2.id, trainNumber: '12301', fromCode: 'HWH', toCode: 'NDLS',
      journeyDate: addDaysIso(todayIso(), 6), classCode: '2A' as const,
      passengers: [SEED_PASSENGERS.arjun], status: 'CONFIRMED' as const,
      createdAt: addDaysIso(todayIso(), -2) + 'T10:15:00.000Z',
    },
    {
      id: 'bkg-1006', userId: user3.id, trainNumber: '12841', fromCode: 'SHM', toCode: 'MAS',
      journeyDate: addDaysIso(todayIso(), 14), classCode: '3A' as const,
      passengers: [SEED_PASSENGERS.sara], status: 'CONFIRMED' as const,
      createdAt: addDaysIso(todayIso(), -5) + 'T07:45:00.000Z',
    },
  ];

  seedSpecs.forEach((spec, i) => {
    const pnr = generatePnr(`seed-${spec.id}-${i}`);
    const { booking, payment, refund } = buildSeedBooking({
      ...spec, pnr, contact: { name: spec.passengers[0]!.name, email: demo.email, phone: demo.phone ?? '+91 98765 43210' },
    });
    bookings.push(booking);
    payments.push(payment);
    if (refund) refunds.push(refund);
  });

  notifications.push(
    {
      id: newId('ntf-'), userId: demo.id, type: 'BOOKING',
      title: 'Ticket booked — 12951 Mumbai Rajdhani',
      body: 'Your journey on ' + addDaysIso(todayIso(), 9) + ' is confirmed. Happy journey!',
      read: false, createdAt: addDaysIso(todayIso(), -3) + 'T11:25:00.000Z',
    },
    {
      id: newId('ntf-'), userId: demo.id, type: 'REFUND',
      title: 'Refund processed',
      body: 'A demo refund for booking bkg-1004 has been processed to your original payment method.',
      read: false, createdAt: addDaysIso(todayIso(), -2) + 'T09:25:00.000Z',
    },
    {
      id: newId('ntf-'), userId: demo.id, type: 'INFO',
      title: 'Welcome to RailSeva',
      body: 'RailSeva is running in demo mode. No real tickets are issued and no payment is captured.',
      read: true, createdAt: addDaysIso(todayIso(), -64) + 'T06:05:00.000Z',
    },
  );

  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

  return {
    kind: 'memory',

    async createUser(input) {
      const user: UserRecord = { ...input, id: newId('usr-'), createdAt: now(), updatedAt: now() };
      users.push(user);
      return clone(user);
    },
    async findUserByEmail(email) {
      const u = users.find((x) => x.email.toLowerCase() === email.toLowerCase());
      return u ? clone(u) : null;
    },
    async findUserById(id) {
      const u = users.find((x) => x.id === id);
      return u ? clone(u) : null;
    },
    async updateUser(id, patch) {
      const i = users.findIndex((x) => x.id === id);
      if (i < 0) return null;
      users[i] = { ...users[i]!, ...patch, updatedAt: now() };
      return clone(users[i]!);
    },
    async listUsers() { return clone(users); },
    async deleteUser(id) {
      const i = users.findIndex((x) => x.id === id);
      if (i < 0) return false;
      users.splice(i, 1);
      return true;
    },

    async listSavedPassengers(userId) { return clone(savedPassengers.filter((p) => p.userId === userId)); },
    async addSavedPassenger(input) {
      const p: SavedPassengerRecord = { ...input, id: newId('pax-'), createdAt: now() };
      savedPassengers.push(p);
      return clone(p);
    },
    async removeSavedPassenger(userId, id) {
      const i = savedPassengers.findIndex((p) => p.id === id && p.userId === userId);
      if (i < 0) return false;
      savedPassengers.splice(i, 1);
      return true;
    },

    async listStations() { return clone(STATIONS as Station[]); },
    async listTrains() {
      return clone(TRAINS.map((t) => ({ ...t, active: trainOverrides.get(t.id) ?? t.active })) as Train[]);
    },
    async getTrainById(id) {
      const t = TRAINS.find((x) => x.id === id);
      return t ? clone({ ...t, active: trainOverrides.get(t.id) ?? t.active }) : null;
    },
    async getTrainByNumber(number) {
      const t = TRAINS.find((x) => x.number === number);
      return t ? clone({ ...t, active: trainOverrides.get(t.id) ?? t.active }) : null;
    },
    async setTrainActive(id, active) {
      if (!TRAINS.some((t) => t.id === id)) return false;
      trainOverrides.set(id, active);
      return true;
    },

    async createBooking(b) { bookings.push(clone(b)); return clone(b); },
    async getBookingById(id) {
      const b = bookings.find((x) => x.id === id);
      if (!b) return null;
      return clone({ ...b, payment: payments.find((p) => p.bookingId === b.id) ?? null });
    },
    async getBookingByPnr(pnr) {
      const b = bookings.find((x) => x.pnr === pnr);
      if (!b) return null;
      return clone({ ...b, payment: payments.find((p) => p.bookingId === b.id) ?? null });
    },
    async listBookingsByUser(userId) {
      return clone(bookings.filter((b) => b.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((b) => ({ ...b, payment: payments.find((p) => p.bookingId === b.id) ?? null })));
    },
    async listBookings() {
      return clone(bookings.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((b) => ({ ...b, payment: payments.find((p) => p.bookingId === b.id) ?? null })));
    },
    async updateBooking(id, patch) {
      const i = bookings.findIndex((x) => x.id === id);
      if (i < 0) return null;
      bookings[i] = { ...bookings[i]!, ...patch };
      return clone(bookings[i]!);
    },

    async createPayment(p) { payments.push(clone(p)); return clone(p); },
    async getPaymentByOrderId(orderId) {
      const p = payments.find((x) => x.orderId === orderId);
      return p ? clone(p) : null;
    },
    async updatePayment(id, patch) {
      const i = payments.findIndex((x) => x.id === id);
      if (i < 0) return null;
      payments[i] = { ...payments[i]!, ...patch };
      return clone(payments[i]!);
    },
    async listPayments() { return clone(payments.slice().reverse()); },

    async createRefund(r) { refunds.push(clone(r)); return clone(r); },
    async listRefunds() { return clone(refunds.slice().reverse()); },
    async updateRefund(id, patch) {
      const i = refunds.findIndex((x) => x.id === id);
      if (i < 0) return null;
      refunds[i] = { ...refunds[i]!, ...patch };
      return clone(refunds[i]!);
    },

    async createNotification(n) { notifications.push(clone(n)); return clone(n); },
    async listNotifications(userId) {
      return clone(notifications.filter((n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async markNotificationRead(userId, id) {
      const n = notifications.find((x) => x.id === id && x.userId === userId);
      if (!n) return false;
      n.read = true;
      return true;
    },
    async markAllNotificationsRead(userId) {
      let n = 0;
      notifications.forEach((x) => { if (x.userId === userId && !x.read) { x.read = true; n += 1; } });
      return n;
    },

    async createAuditLog(log) { auditLogs.push(clone(log)); return clone(log); },
    async listAuditLogs(limit = 100) {
      return clone(auditLogs.slice(-limit).reverse());
    },
    async createContactMessage(m) { contactMessages.push(clone(m)); return clone(m); },
    async listContactMessages() { return clone(contactMessages.slice().reverse()); },
  };
}
