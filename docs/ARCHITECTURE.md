# RailSeva architecture

## 1. Shape of the system

```
┌──────────────────────────────────────────────────────────────┐
│  Browser (React 18 + Vite + Tailwind)                        │
│                                                              │
│  pages/  ──  components/{ui,layout,train}  ──  context/      │
│      │                                              │        │
│      └────────── lib/api.ts (fetch + JWT) ──────────┘        │
└──────────────────────────────┬───────────────────────────────┘
                               │  /api/*  (JSON, bearer token)
┌──────────────────────────────▼───────────────────────────────┐
│  Express API (TypeScript)                                    │
│                                                              │
│  routes/  → middleware/{auth,validate,rateLimit,errors}      │
│     │                                                        │
│     ├── services/   fare · availability · pnr · liveStatus   │
│     │               payments · notifications · audit         │
│     │               provider (RailwayDataProvider seam)      │
│     │                                                        │
│     └── repo/  Repository interface                          │
│            ├── memory.ts   (demo store — default)            │
│            └── prisma.ts   (PostgreSQL, dynamic import)      │
└──────────────────────────────┬───────────────────────────────┘
                               │ (only when DATABASE_URL is set)
                        PostgreSQL + Prisma
```

Two deployable units, one repository (npm workspaces): `client/` and `server/`. In development
Vite proxies `/api` to `:4000`. In production the API can serve `client/dist` itself, so a single
process is enough.

## 2. Why the repository layer exists

The brief asks for a real database **and** for the app to work immediately. Both are true here
because the data layer is an interface, not a set of queries:

```ts
interface Repository {
  createUser / findUserByEmail / updateUser / listUsers / deleteUser
  listSavedPassengers / addSavedPassenger / removeSavedPassenger
  listStations / listTrains / getTrainById / getTrainByNumber / setTrainActive
  createBooking / getBookingById / getBookingByPnr / listBookingsByUser / listBookings / updateBooking
  createPayment / getPaymentByOrderId / updatePayment / listPayments
  createRefund / listRefunds / updateRefund
  createNotification / listNotifications / markNotificationRead / markAllNotificationsRead
  createAuditLog / listAuditLogs / createContactMessage / listContactMessages
}
```

`repo/index.ts` resolves the implementation once:

- `DATABASE_URL` set → `createPrismaRepository()` (client imported dynamically, so the project
  compiles without a generated Prisma client).
- Otherwise, or if PostgreSQL is unreachable → `createMemoryRepository()`, seeded on boot with
  users, journeys, notifications and the full train catalogue. It logs which one is live.

Routes never know which store is behind them.

## 3. Domain engines (all deterministic)

Every generated value is a pure function of its inputs, so a refresh never reshuffles a result —
important for a believable booking flow.

| Engine | File | Seed | Output |
| --- | --- | --- | --- |
| Availability | `services/availability.ts` | `trainId\|date\|class\|quota` | seats / RAC / waitlist from booking pressure (proximity to departure, weekend, class) |
| Fare | `services/fare.ts` | distance ratio × class rate | base, reservation, superfast, GST, convenience fee, total |
| Berth allocation | `services/availability.ts` | `trainId\|class\|bookingId` | coach + berth + berth type (or RAC/WL position) |
| PNR | `services/pnr.ts` | booking id | 10 digits; `mockPnrEnquiry` derives a full status for any unknown PNR |
| Live status | `services/liveStatus.ts` | `trainId\|date` | current station, previous/next, delay, full timeline |
| Refund | `services/fare.ts` | hours to departure | amount, percent, human-readable note |

Seeded RNG: `hashString` (FNV-1a) + `seededRandom` in `lib/utils.ts` — no external dependency, no
`Math.random`, no drift between requests.

## 4. Booking workflow (state machine)

```
search ──▶ availability ──▶ passengers ──▶ review ──▶ payment ──▶ confirmation
   │             │                │            │           │            │
 query params   BookingContext.selection   draft     POST /bookings  POST /payments/*
                              (sessionStorage-persisted)                │
                                                                   booking.status
                                                              CONFIRMED / RAC / WAITLIST
```

- The client keeps the in-progress draft (`search`, `selection`, `passengers`, `contact`) in
  `BookingContext`, mirrored to `sessionStorage`, so a refresh mid-flow loses nothing.
- `POST /bookings` is the only place that decides seat status; it re-reads availability
  server-side and never trusts the client's number.
- `POST /payments/create` then `POST /payments/verify` are separate calls: the order can be
  retried, and a failed verification leaves the booking intact (`payment.status = FAILED`) instead
  of destroying it.
- Cancellation is idempotent-safe: a second call returns `409`.

## 5. Authentication & authorisation

- Passwords: `bcryptjs`, cost from `BCRYPT_ROUNDS` (10 by default).
- Tokens: JWT (`sub`, `email`, `role`), `7d` default, sent as `Authorization: Bearer`, mirrored
  into an httpOnly cookie for same-site use.
- `requireAuth` rejects with `401`; `requireAdmin` layers a role check on top and answers `403`.
- Every `/api/admin/*` route is mounted behind `requireAdmin` — the check cannot be forgotten
  per-route because it is applied at router level.
- Ownership checks live in the handlers (`booking.userId !== req.user.id && role !== 'ADMIN'`).
- `audit()` records security-relevant actions with actor, role, IP and metadata.

## 6. Validation

One Zod schema per endpoint, applied by `validateBody`. The parsed (and coerced) value replaces
`req.body`, so handlers receive typed data. Failures surface as `422` with
`details.fieldErrors`, which the client maps onto the right inputs.

Cross-field rules that a schema cannot express live in the handler and return `400` with a plain
message: ladies-quota gender, senior-quota age, Tatkal window, station order, train running day.

## 7. The railway-data seam

```ts
interface RailwayDataProvider {
  name: string; isDemo: boolean;
  listTrains(); getTrain(id); getTrainByNumber(number);
  getAvailability(train, date, quota);
  getLiveStatus(train, date);
  getPnrStatus(pnr);
}
```

- `demoProvider` reads the seeded dataset and the deterministic engines.
- `AuthorisedProvider` is a thin HTTP client for a real, **authorised** provider.
- `getRailwayProvider()` returns the authorised adapter only when `APP_MODE=live` **and**
  `RAILWAY_API_BASE_URL` + `RAILWAY_API_KEY` are set.

The UI reads `source` from every payload to decide whether to show demo badges, and `/api/meta`
drives the global banner. Faking a live feed is therefore a deliberate code change, not an accident.

## 8. Design system

- **Tokens** in `client/tailwind.config.js`: a navy ramp (50→950) for structure, a saffron ramp
  for action, plus `shadow-card` / `shadow-lift` and a `shimmer` keyframe for skeletons.
- **Primitives** in `components/ui`: `Button` (5 variants × 3 sizes, loading state), `Card`,
  `Field`/`Input`/`Select`/`Textarea`, `Badge`/`StatusBadge`, `Modal` (focus trap via Escape +
  backdrop), `Skeleton`/`TrainCardSkeleton`/`TableSkeleton`, `EmptyState`, `StationInput`
  (combobox with debounce and keyboard navigation).
- **Domain widgets** in `components/train`: `TrainCard`, `Filters`, `AvailabilityTable`,
  `RouteTimeline` + `JourneyBar`, `FareTable`.
- **Status colour is centralised** in `lib/format.ts` (`statusTone`, `statusLabel`), so a status
  looks the same in a badge, a table and the ticket.

## 9. Performance & accessibility

- Route-level `React.lazy` + `Suspense`, so the first paint ships only the shell and Home.
- Skeletons for every async surface; empty states for every list; `ErrorBoundary` at the root so a
  broken screen never blanks the app.
- Semantic landmarks (`header`/`main`/`footer`/`nav`), a skip link, labelled inputs, `aria-expanded`
  on menus, `aria-pressed` on toggle chips, `aria-live` on toasts, visible focus rings, and a
  print stylesheet that strips chrome and keeps the ticket.
- Colour pairs are chosen for WCAG AA contrast in both themes; dark mode is a class on `<html>`
  with `color-scheme` set so native controls follow.

## 10. Extension points

| Want to… | Change |
| --- | --- |
| Use real railway data | implement `AuthorisedProvider`, set env, set `APP_MODE=live` |
| Persist data | set `DATABASE_URL`, run `db:generate && db:migrate && db:seed` |
| Add a payment provider | add a branch in `services/payments.ts` + a method in the UI |
| Send real email/SMS | add the transport in `services/notifications.ts` (`smtp`/`msg91` are stubbed with clear errors) |
| Add a train or station | `server/src/data/trains.ts` / `stations.ts` (memory mode) or the admin/DB (Postgres mode) |
| Add a page | create `pages/X.tsx`, add a lazy route in `App.tsx` |
| Change fare rules | `services/fare.ts` — one file, one `computeFare` |
