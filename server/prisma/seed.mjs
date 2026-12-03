/**
 * RailSeva database seed (PostgreSQL).
 *
 *   npm run db:generate && npm run db:migrate && npm run db:seed
 *
 * Loads the demo station/train catalogue, an admin account, a demo traveller
 * with saved passengers, and three sample journeys. Safe to run repeatedly —
 * everything is an upsert on a natural key.
 */
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const require = createRequire(import.meta.url);
// The dataset lives in the compiled API build so there is exactly one source of truth.
const { STATIONS } = require('../dist/data/stations.js');
const { TRAINS } = require('../dist/data/trains.js');

const prisma = new PrismaClient();
const ROUNDS = Number(process.env.BCRYPT_ROUNDS ?? 10);

const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@railseva.demo';
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';
const userEmail = process.env.SEED_DEMO_USER_EMAIL ?? 'nitin@example.com';
const userPassword = process.env.SEED_DEMO_USER_PASSWORD ?? 'Demo@12345';

const addDays = (days) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return new Date(d.toISOString().slice(0, 10));
};

async function seedStations() {
  for (const s of STATIONS) {
    await prisma.station.upsert({
      where: { code: s.code },
      update: { name: s.name, city: s.city, state: s.state, zone: s.zone, lat: s.lat, lng: s.lng },
      create: { code: s.code, name: s.name, city: s.city, state: s.state, zone: s.zone, lat: s.lat, lng: s.lng },
    });
  }
  console.log(`  stations: ${STATIONS.length}`);
}

async function seedTrains() {
  for (const t of TRAINS) {
    const train = await prisma.train.upsert({
      where: { number: t.number },
      update: {
        name: t.name, type: t.type, sourceCode: t.sourceCode, destCode: t.destCode,
        runsOn: t.runsOn, distanceKm: t.distanceKm, durationMin: t.durationMin, active: t.active,
      },
      create: {
        id: t.id, number: t.number, name: t.name, type: t.type,
        sourceCode: t.sourceCode, destCode: t.destCode, runsOn: t.runsOn,
        distanceKm: t.distanceKm, durationMin: t.durationMin, active: t.active,
      },
    });

    await prisma.trainStop.deleteMany({ where: { trainId: train.id } });
    await prisma.trainStop.createMany({
      data: t.stops.map((s) => ({
        trainId: train.id, seq: s.seq, stationCode: s.stationCode, arrival: s.arrival,
        departure: s.departure, day: s.day, distanceKm: s.distanceKm, haltMin: s.haltMin, platform: s.platform,
      })),
    });

    for (const c of t.classes) {
      await prisma.trainClass.upsert({
        where: { trainId_code: { trainId: train.id, code: c.code } },
        update: { name: c.name, baseFare: c.baseFare, seats: c.seats },
        create: { trainId: train.id, code: c.code, name: c.name, baseFare: c.baseFare, seats: c.seats },
      });
    }
  }
  console.log(`  trains: ${TRAINS.length}`);
}

async function seedUsers() {
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN' },
    create: {
      name: 'RailSeva Admin', email: adminEmail, phone: '+91 90000 00001',
      passwordHash: await bcrypt.hash(adminPassword, ROUNDS), role: 'ADMIN', emailVerified: true,
    },
  });
  await prisma.adminUser.upsert({
    where: { userId: admin.id },
    update: { permissions: ['users', 'trains', 'bookings', 'payments', 'refunds', 'content'] },
    create: { userId: admin.id, permissions: ['users', 'trains', 'bookings', 'payments', 'refunds', 'content'] },
  });

  const demo = await prisma.user.upsert({
    where: { email: userEmail },
    update: {},
    create: {
      name: 'Nithin Pusala', email: userEmail, phone: '+91 98765 43210',
      passwordHash: await bcrypt.hash(userPassword, ROUNDS), role: 'USER', emailVerified: true,
    },
  });

  for (const p of [
    { name: 'Nithin Pusala', age: 24, gender: 'MALE', berthPreference: 'LOWER' },
    { name: 'Lakshmi Pusala', age: 52, gender: 'FEMALE', berthPreference: 'MIDDLE' },
    { name: 'Arjun Mehta', age: 31, gender: 'MALE', berthPreference: 'UPPER' },
  ]) {
    const existing = await prisma.savedPassenger.findFirst({ where: { userId: demo.id, name: p.name } });
    if (!existing) await prisma.savedPassenger.create({ data: { ...demo__passenger(p), userId: demo.id } });
  }

  console.log(`  users: admin=${adminEmail}, traveller=${userEmail}`);
  return demo;
}

// helper kept tiny so the shape stays readable above
function demo__passenger(p) {
  return { name: p.name, age: p.age, gender: p.gender, berthPreference: p.berthPreference, nationality: 'Indian', seniorCitizen: p.age >= 60 };
}

async function seedBookings(user) {
  const samples = [
    { trainNumber: '12951', from: 'MMCT', to: 'NDLS', day: 9, cls: '3A', status: 'CONFIRMED', pax: [['Nithin Pusala', 24, 'MALE'], ['Lakshmi Pusala', 52, 'FEMALE']] },
    { trainNumber: '22436', from: 'NDLS', to: 'BSB', day: -18, cls: 'CC', status: 'COMPLETED', pax: [['Nithin Pusala', 24, 'MALE']] },
    { trainNumber: '12621', from: 'NDLS', to: 'MAS', day: -6, cls: 'SL', status: 'CANCELLED', pax: [['Nithin Pusala', 24, 'MALE']] },
  ];

  for (const [i, s] of samples.entries()) {
    const train = TRAINS.find((t) => t.number === s.trainNumber);
    if (!train) continue;
    const pnr = `90000000${10 + i}`;
    const exists = await prisma.booking.findUnique({ where: { pnr } });
    if (exists) continue;

    const trainClass = train.classes.find((c) => c.code === s.cls);
    const fromStop = train.stops.find((st) => st.stationCode === s.from);
    const toStop = train.stops.find((st) => st.stationCode === s.to);
    const perPassenger = trainClass?.baseFare ?? 500;
    const baseFare = perPassenger * s.pax.length;

    await prisma.booking.create({
      data: {
        pnr,
        userId: user.id,
        trainId: train.id,
        journeyDate: addDays(s.day),
        fromCode: s.from,
        toCode: s.to,
        classCode: s.cls,
        status: s.status,
        boardingPoint: fromStop?.stationCode ?? s.from,
        baseFare,
        reservationFee: 40 * s.pax.length,
        superfastFee: 30 * s.pax.length,
        gst: Math.round(baseFare * 0.05),
        convenienceFee: 40,
        totalFare: baseFare + 40 * s.pax.length + 30 * s.pax.length + Math.round(baseFare * 0.05) + 40,
        contactName: user.name,
        contactEmail: user.email,
        contactPhone: user.phone ?? '+91 98765 43210',
        refundAmount: s.status === 'CANCELLED' ? Math.round(baseFare * 0.75) : 0,
        cancelledAt: s.status === 'CANCELLED' ? addDays(-2) : null,
        passengers: {
          create: s.pax.map(([name, age, gender], idx) => ({
            name, age, gender,
            status: s.status === 'CANCELLED' ? 'CANCELLED' : 'CONFIRMED',
            coach: s.status === 'CANCELLED' ? null : `${s.cls === 'SL' ? 'S' : 'B'}${1 + idx}`,
            berth: s.status === 'CANCELLED' ? null : String(1 + idx * 8),
            berthType: s.status === 'CANCELLED' ? null : ['LOWER', 'MIDDLE'][idx % 2],
          })),
        },
        payments: {
          create: {
            orderId: `order_seed_${pnr}`,
            provider: 'simulated',
            method: 'UPI',
            amount: baseFare + 40 * s.pax.length + 30 * s.pax.length + Math.round(baseFare * 0.05) + 40,
            status: s.status === 'CANCELLED' ? 'REFUNDED' : 'PAID',
            providerPaymentId: `sim_seed_${pnr}`,
            signatureVerified: true,
          },
        },
      },
    });
    console.log(`  booking ${pnr} (${train.number}, ${s.status})`);
  }
}

async function main() {
  console.log('\nRailSeva seed — writing demo data to PostgreSQL\n');
  await seedStations();
  await seedTrains();
  const user = await seedUsers();
  await seedBookings(user);
  console.log('\nDone. Sign in with the demo credentials from .env.example.\n');
}

main()
  .catch((err) => {
    console.error('[seed] failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
