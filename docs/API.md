# RailSeva API reference

Base URL: `http://localhost:4000/api`

All requests and responses are JSON. Authenticated endpoints expect
`Authorization: Bearer <jwt>` (the client stores the token from login/register).
Every response that carries railway data includes `source: "demo" | "provider"`.

**Error shape** (every non-2xx response):

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Please check the highlighted fields.", "details": {} } }
```

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `BAD_REQUEST` | Malformed or contradictory input |
| 401 | `UNAUTHORIZED` / `INVALID_CREDENTIALS` | Missing/expired token, wrong password |
| 402 | — | Payment declined (payment endpoints only) |
| 403 | `FORBIDDEN` / `OTP_REQUIRED` | Authenticated but not allowed |
| 404 | `NOT_FOUND` | Unknown resource or route |
| 409 | `CONFLICT` | Duplicate account, already cancelled, etc. |
| 422 | `VALIDATION_ERROR` | Zod validation failure (`details` has per-field messages) |
| 429 | `RATE_LIMITED` | Rate limit hit (300/min global, 25/15min auth) |

---

## Health, meta and reference data

### `GET /health`
```json
{ "status": "ok", "service": "railseva-api", "mode": "demo", "demoData": true, "time": "2026-12-01T09:12:00.000Z" }
```

### `GET /meta`
Environment summary for the UI banner.
```json
{
  "appName": "RailSeva",
  "provider": "railseva-demo-dataset",
  "demo": true,
  "mode": "demo",
  "liveDataConfigured": false,
  "payments": { "provider": "simulated", "demo": true },
  "otpEnabled": false,
  "disclaimer": "RailSeva is an independent demonstration project…"
}
```

### `GET /stations?q=del&limit=20`
```json
{ "count": 1, "stations": [{ "code": "DLI", "name": "Delhi Junction", "city": "Delhi", "state": "Delhi", "zone": "NR", "lat": 28.6619, "lng": 77.2273 }] }
```

---

## Authentication

### `POST /auth/register`
```json
{ "name": "Nithin Pusala", "email": "you@example.com", "phone": "9876543210", "password": "Secret123" }
```
`201` → `{ "user": {...}, "token": "...", "requiresOtp": false }`.
With `OTP_ENABLED=true`, `token` is omitted, `requiresOtp` is `true`, and (outside production)
`devOtp` is returned so the flow is testable.

### `POST /auth/login`
```json
{ "email": "nitin@example.com", "password": "Demo@12345" }
```
`200` → `{ "user": { "id": "usr-…", "name": "Nithin Pusala", "role": "USER", … }, "token": "eyJ…" }`
`401` → identical message for unknown email and wrong password (no account enumeration).

### `POST /auth/logout`
Clears the session cookie and writes an audit entry. JWTs are stateless, so the client also drops
its token. → `{ "success": true, "message": "Signed out." }`

### `GET /auth/me` *(auth)*
→ `{ "user": {...} }`

### `PATCH /auth/me` *(auth)*
```json
{ "name": "Nithin P", "phone": "9876543210", "preferredLanguage": "en" }
```

### `POST /auth/forgot-password`
```json
{ "email": "you@example.com" }
```
Always `200` with a generic message. Outside production the response also carries
`devResetToken` (the same token is printed to the API console and would be emailed in production).

### `POST /auth/reset-password`
```json
{ "token": "<reset token>", "password": "NewSecret123" }
```

### `POST /auth/verify-otp` / `POST /auth/resend-otp`
```json
{ "email": "you@example.com", "code": "123456" }
```
`verify-otp` → `{ "user": {...}, "token": "..." }`.

---

## Saved passengers & notifications *(auth)*

| Method | Path | Body / notes |
| --- | --- | --- |
| `GET` | `/auth/passengers` | `{ "passengers": [...] }` |
| `POST` | `/auth/passengers` | `{ name, age, gender, berthPreference, nationality, seniorCitizen }` |
| `DELETE` | `/auth/passengers/:id` | `{ "success": true }` |
| `GET` | `/auth/notifications` | `{ "notifications": [...], "unread": 2 }` |
| `POST` | `/auth/notifications/:id/read` | Marks one as read |
| `POST` | `/auth/notifications/read-all` | `{ "success": true, "updated": 2 }` |

---

## Trains

### `GET /trains/search`
Query: `from` (code), `to` (code), `date` (`YYYY-MM-DD`), `class` (optional `1A|2A|3A|SL|CC|EC|2S`),
`quota` (`GENERAL|LADIES|SENIOR_CITIZEN|TATKAL|DIVYAANG`), `passengers` (1–6).
Optional filters: `departureFrom`, `departureTo` (`HH:MM`), `types` (comma list), `maxFare`.

```
GET /api/trains/search?from=NDLS&to=BSB&date=2026-12-10&quota=GENERAL&passengers=2
```

```json
{
  "query": { "from": { "code": "NDLS", "name": "New Delhi" }, "to": { "code": "BSB", "name": "Varanasi Junction" },
             "date": "2026-12-10", "class": null, "quota": "GENERAL", "passengers": 2 },
  "count": 1,
  "trains": [{
    "id": "tr-22436", "number": "22436", "name": "Vande Bharat Express", "type": "Vande Bharat",
    "runsOn": [1,2,3,5,6,7], "source": "demo",
    "from": { "code": "NDLS", "name": "New Delhi", "city": "New Delhi", "departure": "06:00", "day": 1, "platform": "14" },
    "to": { "code": "BSB", "name": "Varanasi Junction", "city": "Varanasi", "arrival": "14:00", "day": 1, "platform": "1" },
    "durationMin": 480, "distanceKm": 759, "cheapestFare": 1245,
    "classes": [{
      "classCode": "EC", "className": "Executive Chair Car", "quota": "GENERAL",
      "availableSeats": 12, "racSeats": 0, "waitlistSeats": 0, "status": "AVAILABLE",
      "fare": 2360, "totalFare": 5080, "seatsForParty": true, "source": "demo"
    }]
  }],
  "quotas": [{ "code": "GENERAL", "label": "General", "description": "Open to all passengers." }],
  "source": "demo",
  "disclaimer": "Demo timetable and availability generated by RailSeva. Not official railway data."
}
```

`status` is one of `AVAILABLE`, `RAC`, `WAITLIST`, `NOT_AVAILABLE`.

### `GET /trains?type=Rajdhani`
Catalogue listing (used by the schedule browser and admin).

### `GET /trains/:id?date=YYYY-MM-DD&from=NDLS&to=BSB`
Full train object (stops + classes), segment summary and per-class fares.

### `GET /trains/:id/schedule`
```json
{
  "trainNumber": "22436", "trainName": "Vande Bharat Express", "type": "Vande Bharat",
  "runsOn": [1,2,3,5,6,7], "distanceKm": 759, "durationMin": 480,
  "stops": [{ "seq": 1, "stationCode": "NDLS", "stationName": "New Delhi", "arrival": null,
              "departure": "06:00", "day": 1, "distanceKm": 0, "haltMin": 0, "platform": "14" }],
  "source": "demo"
}
```

### `GET /trains/:id/availability?date=…&quota=GENERAL&passengers=2&from=…&to=…`
```json
{
  "train": { "id": "tr-22436", "number": "22436", "name": "Vande Bharat Express", "type": "Vande Bharat" },
  "journeyDate": "2026-12-10", "quota": "GENERAL", "runsOnDate": true,
  "from": { "stationCode": "NDLS", "stationName": "New Delhi", "departure": "06:00" },
  "to": { "stationCode": "BSB", "stationName": "Varanasi Junction", "arrival": "14:00" },
  "classes": [{
    "classCode": "CC", "className": "AC Chair Car", "status": "AVAILABLE",
    "availableSeats": 84, "racSeats": 0, "waitlistSeats": 0, "fare": 1245, "canBook": true,
    "fareBreakdown": { "baseFare": 2490, "reservationFee": 80, "superfastFee": 50, "gst": 131,
                       "convenienceFee": 40, "totalFare": 2791, "currency": "INR", "perPassenger": 1245 }
  }],
  "conditions": ["Availability shown here is demo data generated by RailSeva…"],
  "source": "demo"
}
```

### `GET /trains/:id/live?date=YYYY-MM-DD`
Live-status object (see below), for a specific train id.

### `GET /live/status?q=12951&date=YYYY-MM-DD`
Search by train number **or** name.
```json
{
  "trainNumber": "12951", "trainName": "Mumbai Rajdhani Express", "journeyDate": "2026-12-01",
  "currentStationCode": "KOTA", "currentStationName": "Kota Junction",
  "previousStation": { "stationName": "Ratlam Junction", "departure": "00:45" },
  "nextStation": { "stationName": "New Delhi", "arrival": "08:32" },
  "delayMin": 18, "lastUpdated": "2026-12-01T09:12:00.000Z",
  "statusText": "Running 18 min late. Expected at New Delhi at 08:50.",
  "source": "demo",
  "timeline": [{ "stationName": "Mumbai Central", "state": "DEPARTED", "actualArrival": null,
                 "actualDeparture": "17:18", "delayMin": 18 }]
}
```

---

## Bookings *(auth)*

### `POST /bookings`
```json
{
  "trainId": "tr-22436",
  "journeyDate": "2026-12-10",
  "fromCode": "NDLS",
  "toCode": "BSB",
  "classCode": "CC",
  "quota": "GENERAL",
  "boardingPoint": "New Delhi",
  "passengers": [
    { "name": "Nithin Pusala", "age": 24, "gender": "MALE", "berthPreference": "LOWER",
      "nationality": "Indian", "seniorCitizen": false }
  ],
  "contact": { "name": "Nithin Pusala", "email": "nitin@example.com", "phone": "9876543210" }
}
```

Server-side rules: train must run on that date, the destination must follow the boarding station,
the class must exist on the train, the date must be today…today+120, Tatkal only opens one day
ahead, the ladies quota needs all-female passengers, and the senior quota needs everyone 58+.

`201` → `{ "booking": {...}, "demo": true, "message": "Demo booking created…" }`.
`booking.status` is `CONFIRMED`, `RAC` or `WAITLIST` depending on availability, and
`booking.pnr` is a 10-digit demo PNR.

### `GET /bookings`
→ `{ "count": 4, "bookings": [ { "id": "bkg-…", "pnr": "…", "trainNumber": "…", "status": "CONFIRMED",
"passengers": [...], "fare": {...}, "payment": { "status": "PAID", … } } ] }`

### `GET /bookings/:id`
Owner or admin only. `403` otherwise.

### `POST /bookings/:id/cancel`
```json
{ "reason": "Change of plan" }
```
Refund slab (from the departure time in IST): >48 h → 90%, 12–48 h → 75%, 4–12 h → 50%,
<4 h → nil. The convenience fee is never refunded. A `Refund` record is written, the payment moves
to `REFUNDED`, and the traveller is notified.
```json
{ "booking": { "status": "CANCELLED", "refundAmount": 2093, … },
  "refund": { "amount": 2093, "percent": 75, "note": "Cancelled 12–48h before departure…", "currency": "INR" },
  "message": "Ticket cancelled. ₹2,093 will be credited (demo refund)." }
```

### `POST /bookings/:id/email`
Re-sends the ticket through the configured email adapter →
`{ "success": true, "channel": "email", "message": "Ticket sent to …" }`

---

## Payments *(auth)*

### `GET /payments/config`
Safe public configuration: provider name, public key id (Razorpay test only), methods, GST percent,
convenience-fee slabs, `demo` flag.

### `POST /payments/create`
```json
{ "bookingId": "bkg-…", "method": "UPI" }
```
`201` →
```json
{
  "order": { "orderId": "order_ab12…", "bookingId": "bkg-…", "amount": 2791, "currency": "INR",
             "provider": "simulated", "keyId": null, "receipt": "bkg-…", "demo": true,
             "notes": "Simulated payment — no money moves and no card details are collected." },
  "payment": { "id": "pay-…", "status": "PENDING", "method": "UPI", "amount": 2791 }
}
```
With `PAYMENT_PROVIDER=razorpay-test` this creates a real Razorpay order and returns `keyId`
(public key only — the secret never leaves the server).

### `POST /payments/verify`
```json
{ "orderId": "order_ab12…", "simulate": "success" }
```
Razorpay mode instead sends `providerPaymentId` + `signature`, and the server verifies the
`orderId|paymentId` HMAC before accepting.

`200` → `{ "success": true, "payment": { "status": "PAID", … }, "booking": {...}, "message": "Simulated payment captured." }`
`402` → `{ "success": false, "payment": { "status": "FAILED" }, "message": "Payment declined…" }`

---

## PNR

### `GET /pnr/:number`
Public. Requires exactly 10 digits (`400` otherwise).

- Bookings created in RailSeva return their stored data with `"found": true`.
- Any other valid PNR returns deterministic demo data with `"found": false` and `source: "demo"`.

```json
{
  "pnr": "4567890123", "trainNumber": "12621", "trainName": "Tamil Nadu Express",
  "journeyDate": "2026-12-04", "fromName": "New Delhi", "toName": "Chennai Central",
  "classCode": "SL", "className": "Sleeper", "quota": "GENERAL", "chartPrepared": false,
  "bookingStatus": "CONFIRMED",
  "passengers": [{ "passenger": 1, "bookingStatus": "CNF", "currentStatus": "CNF S3/24",
                   "coach": "S3", "berth": "24", "berthType": "LOWER" }],
  "found": false, "source": "demo",
  "disclaimer": "Demo PNR data generated by RailSeva. This is not a railway-issued PNR…"
}
```

---

## Content

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/content/faqs` | 10 FAQs across Booking, Payments, Cancellation, PNR, Account |
| `GET` | `/content/policies` | Privacy, terms, refund and cancellation policies |
| `GET` | `/content/stats` | `{ trains, stations, bookings, routes }` |
| `POST` | `/contact` | `{ name, email, subject, message }` → `201 { success, ticket, message }` |

---

## Admin *(ADMIN role required — `403` otherwise)*

### `GET /admin/dashboard`
```json
{
  "stats": { "totalUsers": 4, "totalBookings": 6, "activeBookings": 5, "cancelledBookings": 1,
             "revenue": 21430, "refunded": 1560, "netRevenue": 19870,
             "activeTrains": 27, "totalTrains": 27, "pendingRefunds": 0 },
  "trend": [{ "date": "2026-11-25", "bookings": 0, "revenue": 0 }],
  "statusBreakdown": [{ "status": "CONFIRMED", "count": 4 }],
  "topRoutes": [{ "route": "NDLS → BSB", "count": 2 }],
  "recentBookings": [ ... ],
  "recentAudit": [ { "action": "auth.login", "entity": "User", "actorRole": "ADMIN" } ],
  "provider": { "provider": "railseva-demo-dataset", "demo": true, "mode": "demo", "liveDataConfigured": false },
  "generatedAt": "2026-12-01T09:12:00.000Z"
}
```

### Other admin endpoints

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/admin/users` | Users with booking count and lifetime spend |
| `DELETE` | `/admin/users/:id` | Removes a non-admin account and its data (audit-logged) |
| `GET` | `/admin/trains` | Catalogue with classes, running days and `active` flag |
| `PATCH` | `/admin/trains/:id/status` | `{ "active": false }` |
| `GET` | `/admin/bookings?status=CANCELLED` | All bookings, optional status filter |
| `GET` | `/admin/payments` | Payment records with a `collected` total |
| `GET` | `/admin/refunds` | Refund trail with a total |
| `GET` | `/admin/stations` | Full station directory |
| `GET` | `/admin/messages` | Contact-form inbox |
| `GET` | `/admin/audit` | Latest 100 audit entries |

---

## Rate limits

| Scope | Limit |
| --- | --- |
| All `/api/*` | 300 requests / minute / IP |
| `/auth/register`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`, OTP routes | 25 / 15 minutes / IP |
| `/payments/*` | 30 / minute / IP |

## Audit trail

`auth.login`, `auth.login.failed`, `auth.register`, `auth.logout`, `auth.password.reset`,
`user.profile.update`, `passenger.create`, `passenger.delete`, `booking.create`, `booking.cancel`,
`booking.email`, `payment.order.create`, `payment.success`, `payment.failed`, `admin.user.delete`,
`admin.train.status`, `contact.message` — each with actor id, role, IP, entity and metadata.
