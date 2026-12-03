/**
 * End-to-end API smoke test (runs against the compiled build).
 *   npm --workspace server run smoke
 * Boots the API on a spare port, walks the main journeys, prints PASS/FAIL.
 */
const { createApp } = require('../dist/app.js');
const { addDaysIso, todayIso } = require('../dist/lib/utils.js');

const results = [];
const BASE_PORT = 4111;
const BASE = `http://127.0.0.1:${BASE_PORT}`;
let token = '';
let bookingId = '';
let pnr = '';
let orderId = '';

const api = async (method, path, body, auth = true) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
};

const check = async (name, fn) => {
  try {
    const out = await fn();
    results.push({ name, ok: out !== false, info: typeof out === 'string' ? out : undefined });
  } catch (err) {
    results.push({ name, ok: false, info: err.message });
  }
};

async function main() {
  const app = createApp();
  const server = app.listen(BASE_PORT);
  await new Promise((r) => setTimeout(r, 400));
  const date = addDaysIso(todayIso(), 7);
  let trainId = '';

  await check('GET /api/health', async () => (await api('GET', '/api/health')).status === 200);
  await check('GET /api/meta reports demo mode', async () => (await api('GET', '/api/meta')).json.demo === true);
  await check('GET /api/stations?q=del', async () => {
    const r = await api('GET', '/api/stations?q=del');
    return r.status === 200 && r.json.stations.length > 0;
  });

  await check('GET /api/trains/search NDLS->BSB', async () => {
    const r = await api('GET', `/api/trains/search?from=NDLS&to=BSB&date=${date}&passengers=2`);
    if (r.status !== 200 || r.json.trains.length === 0) return false;
    trainId = r.json.trains[0].id;
    return `${r.json.trains.length} trains found`;
  });

  await check('GET /api/trains/:id/availability', async () => {
    const r = await api('GET', `/api/trains/${trainId}/availability?date=${date}&passengers=2`);
    return r.status === 200 && r.json.classes.length > 0;
  });

  await check('GET /api/trains/:id/schedule', async () => {
    const r = await api('GET', `/api/trains/${trainId}/schedule`);
    return r.status === 200 && r.json.stops.length > 1;
  });

  await check('GET /api/live/status?q=12951', async () => {
    const r = await api('GET', '/api/live/status?q=12951');
    return r.status === 200 && Array.isArray(r.json.timeline) && r.json.timeline.length > 0;
  });

  await check('POST /api/auth/login (demo user)', async () => {
    const r = await api('POST', '/api/auth/login', { email: 'nitin@example.com', password: 'Demo@12345' });
    token = r.json.token || '';
    return r.status === 200 && Boolean(token);
  });

  await check('POST /api/auth/login rejects bad password', async () => {
    const r = await api('POST', '/api/auth/login', { email: 'nitin@example.com', password: 'wrong-password' });
    return r.status === 401;
  });

  await check('GET /api/bookings returns seeded journeys', async () => {
    const r = await api('GET', '/api/bookings');
    return r.status === 200 && r.json.bookings.length >= 3;
  });

  await check('POST /api/bookings rejects invalid passenger', async () => {
    const r = await api('POST', '/api/bookings', {
      trainId, journeyDate: date, fromCode: 'NDLS', toCode: 'BSB', classCode: 'CC', quota: 'GENERAL',
      passengers: [{ name: 'Test User', age: 0, gender: 'MALE' }],
      contact: { name: 'Test', email: 'test@example.com', phone: '9876543210' },
    });
    return r.status === 422;
  });

  await check('POST /api/bookings creates booking + PNR', async () => {
    const r = await api('POST', '/api/bookings', {
      trainId, journeyDate: date, fromCode: 'NDLS', toCode: 'BSB', classCode: 'CC', quota: 'GENERAL',
      passengers: [
        { name: 'Nithin Pusala', age: 24, gender: 'MALE', berthPreference: 'LOWER', nationality: 'Indian', seniorCitizen: false },
        { name: 'Lakshmi Pusala', age: 52, gender: 'FEMALE', berthPreference: 'MIDDLE', nationality: 'Indian', seniorCitizen: false },
      ],
      contact: { name: 'Nithin Pusala', email: 'nitin@example.com', phone: '9876543210' },
    });
    bookingId = (r.json.booking || {}).id || '';
    pnr = (r.json.booking || {}).pnr || '';
    return r.status === 201 && pnr.length === 10;
  });

  await check('POST /api/payments/create', async () => {
    const r = await api('POST', '/api/payments/create', { bookingId, method: 'UPI' });
    orderId = (r.json.order || {}).orderId || '';
    return r.status === 201 && Boolean(orderId);
  });

  await check('POST /api/payments/verify failure path', async () => {
    const r = await api('POST', '/api/payments/verify', { orderId, simulate: 'failure' });
    return r.status === 402 && r.json.success === false;
  });

  await check('POST /api/payments/verify success path', async () => {
    const r = await api('POST', '/api/payments/verify', { orderId, simulate: 'success' });
    return r.status === 200 && r.json.success === true && r.json.booking.payment.status === 'PAID';
  });

  await check('GET /api/pnr/:number finds own booking', async () => {
    const r = await api('GET', `/api/pnr/${pnr}`, undefined, false);
    return r.status === 200 && r.json.found === true;
  });

  await check('GET /api/pnr/:number demo fallback', async () => {
    const r = await api('GET', '/api/pnr/4567890123', undefined, false);
    return r.status === 200 && r.json.source === 'demo';
  });

  await check('GET /api/pnr/:number rejects 6 digits', async () => {
    const r = await api('GET', '/api/pnr/123456', undefined, false);
    return r.status === 400;
  });

  await check('POST /api/bookings/:id/cancel + refund', async () => {
    const r = await api('POST', `/api/bookings/${bookingId}/cancel`, { reason: 'Smoke test' });
    return r.status === 200 && r.json.booking.status === 'CANCELLED';
  });

  await check('GET /api/admin/dashboard forbidden for users', async () => {
    const r = await api('GET', '/api/admin/dashboard');
    return r.status === 403;
  });

  await check('GET /api/admin/dashboard as admin', async () => {
    const login = await api('POST', '/api/auth/login', { email: 'admin@railseva.demo', password: 'Admin@12345' }, false);
    token = login.json.token || '';
    const r = await api('GET', '/api/admin/dashboard');
    return r.status === 200 && typeof r.json.stats.totalUsers === 'number';
  });

  await check('admin users / bookings / payments', async () => {
    const [u, b, p] = await Promise.all([
      api('GET', '/api/admin/users'), api('GET', '/api/admin/bookings'), api('GET', '/api/admin/payments'),
    ]);
    return u.status === 200 && b.status === 200 && p.status === 200;
  });

  await check('POST /api/contact accepts a message', async () => {
    const r = await api('POST', '/api/contact', {
      name: 'Nithin', email: 'nitin@example.com', subject: 'Demo question',
      message: 'Just checking the contact form works end to end.',
    }, false);
    return r.status === 201;
  });

  server.close();
  const passed = results.filter((r) => r.ok).length;
  console.log('\n── RailSeva API smoke test ──');
  results.forEach((r) => console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.info ? `  (${r.info})` : ''}`));
  console.log(`\n${passed}/${results.length} checks passed\n`);
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
