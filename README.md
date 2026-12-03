# RailSeva — Your Journey Begins Here

A complete, working railway ticket reservation platform for Indian rail journeys: train search,
class-wise seat availability, a full booking and payment workflow, PNR enquiry, live running status,
timetables, user accounts and an admin console.

**RailSeva is an independent demonstration project. It is not affiliated with, endorsed by, or
connected to IRCTC or Indian Railways.** No real tickets are issued, no PNR is reserved by any
railway system, no live railway feed is used, and no money is charged. Demo mode is labelled
throughout the interface.

![RailSeva home page](docs/screenshots/01-home.png)

---

## Contents

1. [What is included](#1-what-is-included)
2. [Technology stack](#2-technology-stack)
3. [Quick start (demo mode, no database)](#3-quick-start-demo-mode-no-database)
4. [Demo accounts](#4-demo-accounts)
5. [Scripts](#5-scripts)
6. [Environment variables](#6-environment-variables)
7. [Project structure](#7-project-structure)
8. [Database & migrations (Supabase PostgreSQL)](#8-database--migrations-supabase-postgresql)
9. [API overview](#9-api-overview)
10. [How demo data works](#10-how-demo-data-works)
11. [Going live with real railway data](#11-going-live-with-real-railway-data)
12. [Payment integration](#12-payment-integration)
13. [Deployment](#13-deployment)
14. [Testing](#14-testing)
15. [Limitations & honest notes](#15-limitations--honest-notes)
16. [Screenshots](#16-screenshots)

---

## 1. What is included

**Traveller experience**

- Home page with hero, search widget, popular corridors, live counters and demo notice
- Train search with station autocomplete, swap, date picker, class/quota/passenger selection
- Results with train number, name, timings, duration, running days, class-wise availability, fare,
  and filters for departure/arrival windows, train type, classes, duration and fare
- Train details with full route timeline and per-class fares
- Seat availability screen: Available / RAC / Waitlist / Not available, fare breakdown, quota,
  booking conditions
- Passenger details with add/remove (up to 6), berth preference, senior citizen, nationality,
  saved-passenger quick add, contact validation
- Booking review, itemised fare (base, reservation, superfast, GST, convenience fee), conditions
- Payment screen: UPI, card, net banking, wallet, processing states, success and failure paths
- Ticket confirmation: PNR, passengers, coach/berth, payment reference, PDF download, print,
  email, share, cancel with refund
- PNR status, live running status with route timeline, train schedules
- My Bookings (upcoming / completed / cancelled), profile, saved passengers, notifications
- Help & FAQ, contact form, privacy / terms / refund / cancellation policies
- Dark and light mode, responsive from 320 px up, keyboard accessible

**Admin console**

- Admin login with role-based authorisation on every endpoint
- Analytics: users, bookings, simulated revenue, refunds, active trains, 7-day trend,
  status breakdown, top routes
- User management (view, delete), train management (enable/disable), booking management with
  status filter, payment records, refund tracking, contact inbox, audit log

**Backend**

- Express + TypeScript REST API, JWT auth, bcrypt hashing, Zod validation, rate limiting,
  helmet, CORS allow-list, audit logging
- Repository layer with two interchangeable implementations: an in-memory demo store (default)
  and PostgreSQL via Prisma
- Deterministic demo engines for availability, fares, berth allocation, PNRs and live position
- Simulated payment gateway plus a Razorpay **test-mode** adapter with real signature verification
- Email and SMS adapters (console by default; SMTP / MSG91 hooks documented)

## 2. Technology stack

| Layer | Choice |
| --- | --- |
| Frontend | React 18 + TypeScript + Vite, React Router 6, Tailwind CSS 3 |
| UI | Custom design system, Lucide icons, Framer Motion animations |
| PDF | jsPDF (ticket rendered in the browser) |
| Backend | Node.js 18+, Express 4, TypeScript, Zod, JSON Web Tokens, bcryptjs |
| Database | PostgreSQL 14+ via Prisma ORM (optional — demo mode needs no DB) |
| Payments | Simulated gateway (default) or Razorpay test mode |
| Notifications | Console adapters by default; SMTP and MSG91 integration points |

## 3. Quick start (demo mode, no database)

Requirements: **Node.js 18.18+** and npm. Nothing else — no PostgreSQL, no API keys.

```bash
npm install          # installs both workspaces
npm run dev          # API on :4000, web on :5173
```

Open **http://localhost:5173**.

The API seeds itself in memory on boot: 27 trains, 59 stations, an admin, three traveller
accounts and six sample journeys. Data resets when the API restarts.

First production-style run:

```bash
npm run build        # type-check + compile API, bundle the client
npm start            # single process on :4000 serving the API *and* the built client
```

Then open **http://localhost:4000**.

## 4. Demo accounts

Local development only — change these before deploying anywhere.

| Role | Email | Password |
| --- | --- | --- |
| Traveller | `nitin@example.com` | `Demo@12345` |
| Traveller | `arjun.mehta@example.com` | `Demo@12345` |
| Traveller | `sara.khan@example.com` | `Demo@12345` |
| Admin | `admin@railseva.demo` | `Admin@12345` |

Admin console: `/admin/login` (or `/admin` once signed in).

## 5. Scripts

Run from the repository root:

| Script | What it does |
| --- | --- |
| `npm run dev` | API (`tsx watch`) + client (`vite`) together |
| `npm run dev:server` / `npm run dev:client` | One side only |
| `npm run build` | Type-check and compile API, then build the client |
| `npm start` | Run the compiled API (serves the client build when present) |
| `npm run typecheck` | TypeScript check for both workspaces |
| `npm --workspace server run smoke` | Boot the API and walk 23 end-to-end journey checks |
| `npm run db:generate` | `prisma generate` (PostgreSQL mode) |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Seed stations, trains, users and sample bookings |
| `npm run db:studio` | Prisma Studio |

## 6. Environment variables

Every variable has a working default, so **no `.env` file is required for demo mode**.

Copy `server/.env.example` to `server/.env` to change behaviour. The important ones:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `APP_MODE` | `demo` | `demo` or `live` |
| `DATABASE_URL` | *(empty locally)* | Supabase PostgreSQL connection string; required in production |
| `JWT_SECRET` | dev fallback | **Change in production** |
| `JWT_EXPIRES_IN` | `7d` | Session lifetime |
| `OTP_ENABLED` | `false` | Require email OTP verification on registration |
| `PAYMENT_PROVIDER` | `simulated` | `simulated` or `razorpay-test` |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | *(empty)* | Needed only for `razorpay-test` |
| `EMAIL_PROVIDER` | `console` | `console`, `mock` or `smtp` |
| `SMS_PROVIDER` | `console` | `console`, `mock` or `msg91` |
| `RAILWAY_API_BASE_URL` / `RAILWAY_API_KEY` | *(empty)* | An **authorised** railway data provider |
| `CORS_ORIGIN` | `http://localhost:5173,...` | Comma-separated browser origins |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | see above | Demo admin credentials |

Client: `client/.env.example` (`VITE_API_BASE_URL`, optional).

## 7. Project structure

```
railseva/
├── package.json                # npm workspaces: server + client
├── README.md
├── docs/
│   ├── API.md                  # every endpoint, with payloads
│   └── ARCHITECTURE.md         # layering, data flow, extension points
├── server/
│   ├── prisma/
│   │   ├── schema.prisma       # 15 models, enums, indexes
│   │   ├── migrations/         # SQL migration for the schema
│   │   └── seed.mjs            # PostgreSQL seed
│   ├── scripts/smoke.cjs       # end-to-end API smoke test
│   ├── .env.example
│   └── src/
│       ├── index.ts            # bootstrap
│       ├── app.ts              # express app, middleware, static SPA
│       ├── config.ts           # env parsing with defaults
│       ├── types.ts            # domain types
│       ├── data/               # stations, trains, content, seed bookings
│       ├── lib/utils.ts        # ids, hashing, dates, seeded RNG
│       ├── middleware/         # auth, errors, validation, rate limits
│       ├── repo/               # Repository interface + memory + Prisma impls
│       ├── routes/             # auth, trains, bookings, payments, pnr, admin, misc
│       └── services/           # fare, availability, pnr, live status, payments,
│                               # notifications, audit, data provider
└── client/
    ├── index.html, vite.config.ts, tailwind.config.js, tsconfig.json
    └── src/
        ├── main.tsx, App.tsx, index.css, types.ts
        ├── components/{ui,layout,train}/  # design system, shell, train widgets
        ├── context/           # auth, theme, toast, booking draft
        ├── lib/               # api client, formatters, PDF ticket
        └── pages/             # 23 routed pages incl. auth/ and admin
```

## 8. Database & migrations (Supabase PostgreSQL)

For local development, the API can use an in-memory demo store. For a persistent deployment, connect Supabase PostgreSQL:

```bash
# 1. In Supabase, open Project Settings / Connect and copy the Session pooler URI.
#    Use port 5432 and replace [YOUR-PASSWORD]. URL-encode special characters.

# 2. Configure the API environment (never commit server/.env).
cp server/.env.example server/.env
# Set DATABASE_URL="postgresql://...pooler...:5432/postgres?sslmode=require"
# Keep APP_MODE=demo unless you have an authorised live railway data provider.

# 3. Generate Prisma Client and apply the committed SQL migration.
npm run db:generate
npm run db:migrate

# 4. Optional: load the sample station/train catalogue.
# Review SEED_ADMIN_* and SEED_DEMO_USER_* first; this creates sample accounts.
npm run db:seed

# 5. Start the application
npm run dev
```

The API reports `database: postgres` from `/api/health` when Supabase is connected. In production, a missing or unreachable `DATABASE_URL` now stops startup instead of silently writing user data to temporary memory. Local development without `DATABASE_URL` still uses the in-memory demo store.

**Models** (`server/prisma/schema.prisma`): `User`, `SavedPassenger`, `Station`, `Train`,
`TrainStop` (routes), `TrainClass`, `TrainSchedule`, `AvailabilitySnapshot`, `Booking`,
`BookingPassenger`, `Payment`, `Refund`, `Notification`, `AdminUser`, `AuditLog`,
`ContactMessage` — with enums for roles, booking status, payment status/method, refund status and
quota, plus indexes on every foreign key and lookup column.

The hand-written migration in `prisma/migrations/20260101120000_init/migration.sql` matches the
schema exactly, so `prisma migrate deploy` works on a fresh database.

## 9. API overview

Base URL: `http://localhost:4000/api`. Full detail in [`docs/API.md`](docs/API.md).

| Group | Endpoints |
| --- | --- |
| Health / meta | `GET /health`, `GET /meta`, `GET /stations` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET/PATCH /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/verify-otp`, `POST /auth/resend-otp` |
| Profile extras | `GET/POST /auth/passengers`, `DELETE /auth/passengers/:id`, `GET /auth/notifications`, `POST /auth/notifications/:id/read`, `POST /auth/notifications/read-all` |
| Trains | `GET /trains`, `GET /trains/search`, `GET /trains/:id`, `GET /trains/:id/schedule`, `GET /trains/:id/availability`, `GET /trains/:id/live`, `GET /live/status` |
| Bookings | `POST /bookings`, `GET /bookings`, `GET /bookings/:id`, `POST /bookings/:id/cancel`, `POST /bookings/:id/email` |
| Payments | `GET /payments/config`, `POST /payments/create`, `POST /payments/verify` |
| PNR | `GET /pnr/:number` |
| Content | `GET /content/faqs`, `GET /content/policies`, `GET /content/stats`, `POST /contact` |
| Admin | `GET /admin/dashboard`, `GET /admin/users`, `DELETE /admin/users/:id`, `GET /admin/trains`, `PATCH /admin/trains/:id/status`, `GET /admin/bookings`, `GET /admin/payments`, `GET /admin/refunds`, `GET /admin/stations`, `GET /admin/messages`, `GET /admin/audit` |

Errors are uniform: `{ "error": { "code": "...", "message": "...", "details": ... } }` with
`400` bad request, `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict,
`422` validation, `429` rate limited.

## 10. How demo data works

Three deliberate choices keep the demo believable **and** honest:

1. **Deterministic, not random.** Availability, berth allocation, PNR results and live position
   are derived from a hash of the query (train, date, class, quota). Reload the page and the
   numbers are identical — but they are generated, never fetched from a railway.
2. **Labelled everywhere.** Every response carries `source: "demo"`. The UI shows a dismissible
   demo banner, "Demo data" badges on availability, and a watermark on the PDF ticket.
3. **One seam for real data.** All railway data flows through `RailwayDataProvider`
   (`server/src/services/provider.ts`). Swapping in an authorised provider changes nothing else.

## 11. Going live with real railway data

You need an **authorised** source — an official railway API, a licensed aggregator, or your own
reservation backend. RailSeva will not scrape or fabricate a live feed.

1. Set `APP_MODE=live`, `RAILWAY_API_BASE_URL`, `RAILWAY_API_KEY`, `RAILWAY_API_PROVIDER`.
2. Implement the HTTP contract in `AuthorisedProvider` (`server/src/services/provider.ts`) to
   match your provider: `listTrains`, `getTrain`, `getTrainByNumber`, `getAvailability`,
   `getLiveStatus`, `getPnrStatus`.
3. Return `source: "provider"` on every row; the UI automatically drops the demo badges.
4. Remove or gate the demo banner in `client/src/components/layout/Layout.tsx`.

Until then `getRailwayProvider()` keeps returning the demo provider, so live data is never faked.

## 12. Payment integration

- **Default (`simulated`)** — no network, no credentials, no card data. The gateway can be made
  to succeed or fail from the payment screen so both paths are demonstrable.
- **Razorpay test mode** — set `PAYMENT_PROVIDER=razorpay-test` plus test keys. `POST
  /payments/create` creates a real Razorpay order; `POST /payments/verify` checks the
  `order_id|payment_id` HMAC signature with `RAZORPAY_KEY_SECRET` before marking the booking paid.

RailSeva **never** collects or stores card numbers, CVV, UPI PINs or net-banking credentials. Only
the method, amount, order reference and provider payment id are stored.

## 13. Deployment

**Supabase + Render environment**

For the existing single-process Render service, use the repository root as the Root Directory and configure:

- Build Command on the existing Free Render plan: `npm ci && npm run build && npm run db:migrate`
- Build Command on a plan with Pre-Deploy support: `npm ci && npm run build`
- Pre-Deploy Command (paid plans): `npm run db:migrate`
- Start Command: `npm start`
- Environment: `NODE_ENV=production`, `DATABASE_URL` (Supabase Session pooler URI), `JWT_SECRET` (long random secret), `CORS_ORIGIN` (your deployed site origin), and `APP_MODE=demo` unless an authorised railway provider is configured.

Do not put the Supabase password in GitHub, source files, screenshots, or chat. Add it only as a secret environment variable in Render. The app uses PostgreSQL for accounts/bookings independently of `APP_MODE`; demo railway schedules and simulated payments can remain enabled while the database is persistent.

**Option A — single process (simplest).** Build both sides, run the API; it serves the SPA too.

```bash
npm ci
npm run build
NODE_ENV=production JWT_SECRET="<long-random-string>" CORS_ORIGIN="https://your-domain" npm start
```

**Option B — split.** Host `client/dist` on any static host (Vercel, Netlify, S3+CloudFront) and
the API on a Node host (Render, Railway, Fly.io, a VPS). Set `VITE_API_BASE_URL` at build time to
the API origin and `CORS_ORIGIN` on the API to the web origin.

**Checklist before any public deployment**

- [ ] `JWT_SECRET` set to a long random value
- [ ] `SEED_ADMIN_PASSWORD` changed, or the seeded admin removed
- [ ] `CORS_ORIGIN` restricted to your domain
- [ ] `NODE_ENV=production` (hides reset tokens and OTPs from responses)
- [ ] HTTPS in front of the API; keep `secure` cookies enabled
- [ ] Real email/SMS providers configured if you need notifications
- [ ] Database backups if you enable PostgreSQL

Docker-style start command: `npm ci && npm run build && npm start` with `PORT` provided by the host.

## 14. Testing

```bash
npm --workspace server run smoke
```

Boots the API on port 4111 and runs 23 checks across the real journeys: health, meta, station
search, train search, availability, timetable, live status, login (good and bad), seeded bookings,
passenger validation, booking creation, payment order creation, payment failure, payment success,
PNR lookup (own booking, demo fallback, invalid length), cancellation with refund, admin
authorisation (403 for a traveller), admin dashboard and admin data endpoints, and the contact form.

Expected output ends with `23/23 checks passed`.

Manual walkthrough: sign in as the demo traveller → search Delhi → Varanasi → pick a class →
add two passengers → review → pay (try the "force failure" toggle once) → download the PDF →
cancel the ticket and watch the refund → check the PNR → open the admin console.

## 15. Limitations & honest notes

- **No real tickets.** PNRs, coach/berth numbers and availability are generated. Never present a
  RailSeva ticket as travel authority.
- **No live railway data.** Running status is derived from the timetable and the clock.
- **Fares are indicative.** The slab model (per-km rate by class, reservation charge, superfast
  surcharge, 5% GST on AC, flat convenience fee) approximates IRCTC-style pricing but is not the
  official fare table.
- **Timetables are reconstructions.** Train numbers and station codes are real public
  identifiers so the UI feels familiar; timings, distances and halts are synthetic.
- **Refunds are simulated** and recorded instantly; nothing is credited anywhere.
- **In-memory demo store** loses data on restart (by design). Use PostgreSQL for persistence.
- **No 2FA, no captcha, no email delivery by default** — those are integration points, not
  finished features, and the code says so where it matters.

Licence: use it, learn from it, extend it. Attribution appreciated; official affiliation implied
nowhere.

## 16. Screenshots

Captured from the running app (`docs/screenshots/`).

| Screen | File |
| --- | --- |
| Home page (desktop) | `01-home.png` |
| Search results with filters | `02-search-results.png` |
| Passenger details | `03-passengers.png` |
| Payment with itemised fare | `04-payment.png` |
| Confirmed demo ticket | `05-ticket.png` |
| Home page (390 px mobile) | `06-mobile.png` |
| Sign in | `07-login.png` |

Verified locally: `npm run typecheck` clean, `npm run build` clean, `npm --workspace server run
smoke` → 23/23 checks passed, and a full browser walkthrough (search → class → passengers →
review → simulated payment → ticket → PDF) completed with no console errors.
