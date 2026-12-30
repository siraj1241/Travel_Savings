# TravelSaver 🚌🚆✈️🚗

A production-grade travel booking platform combining **MakeMyTrip-style** bus/train/flight booking, **BlaBlaCar-style** zero-commission carpooling, and an **AI travel assistant that quotes only live inventory** — built as a full-stack Next.js 14 application (App Router, TypeScript, Tailwind CSS, layered API architecture under `/api/v1`). Bus/train/flight inventory is **fetched from open datasets at runtime** (real trains, real airports, real airline routes) and cached in **Supabase**; biometric (fingerprint / Face ID) sign-in and an App Lock are built in for mobile.

---

## ✨ What's inside

| Area | Highlights |
| --- | --- |
| **Buses** | Live per-date seat maps (sleeper/seater), boarding & dropping points, operator ratings, filters (price, slot, class), 15-min seat holds |
| **Trains** | Class-wise *indicative* availability (CNF/RAC/WL — honestly labelled), route tables, pantry/on-time info |
| **Flights** | One-way & round-trip search, fare breakdowns (base+tax), baggage rules, seat maps where the airline supports it |
| **Carpooling** | Publish-ride wizard (5 steps), find rides with filters (price/slot/rating/instant), driver approval flow, overbooking prevention, in-app chat with drivers, reviews, zero commission |
| **Bookings** | One unified lifecycle (`TB-/TR-/TF-/TD-` refs), tiered cancellation charges, automatic refunds, seat-hold expiry |
| **Payments** | Gateway-abstracted orders, **HMAC signature-verified** success (amounts always from the server), idempotent webhooks |
| **AI assistant** | Floating chat widget, sessions & history, suggested questions, provider-adapter layer — with a *grounded fallback* that answers from live app data when no AI key is configured |
| **User dashboard** | Overview stats, bookings per mode, published rides + accept/reject, messages, saved travellers, favourites, notifications, payments/refunds, security (change password, sign-out everywhere, deactivate/delete) |
| **Admin console** | Analytics (revenue trend, mode split), user management (suspend/reactivate, role changes), bookings/payments/refunds/rides/reviews/complaints management, reports, **audit log** — all permission-enforced server-side |
| **Auth** | Register/login, email/phone OTP verification, forgot/reset/change password, refresh-token **rotation with hashed storage**, brute-force lockout, anti-enumeration, HttpOnly cookie sessions, RBAC (SUPER_ADMIN/ADMIN/OPERATIONS/SUPPORT/FINANCE/USER) |

---

## 🧱 Architecture

```
src/
├── app/                        # Next.js App Router
│   ├── (public)/                # Home, search pages, travel detail, booking,
│   │                            # ride wizard, about/contact/help/legal
│   ├── (auth)/                  # Login, register, OTP, password flows
│   ├── dashboard/               # Traveller dashboard (guarded layout)
│   ├── admin/                   # Admin console (role-guarded layout)
│   └── api/v1/                  # REST API — versioned, cookie-auth
├── components/                  # UI kit + feature components (reusable)
├── server/                      # Backend layers
│   ├── config/env.ts            # Zod-validated env (fails fast, no secrets in code)
│   ├── common/                  # Errors, responses, cookies, utils (id/pagination/money/date)
│   ├── db/                      # Store + seed (repository backing, see note below)
│   ├── middlewares/             # auth/RBAC, rate-limit, validation, error boundary
│   └── modules/                 # auth, users, buses, trains, flights, rides,
│                                # bookings, payments, chat, notifications, admin
├── constants/                   # Geography (cities/stations/airports) + content
├── lib/                         # Central API client, formatters
├── store/                       # Zustand global state (auth mirror)
└── types/                       # Shared domain types (single source of truth)
prisma/schema.prisma              # Full relational schema — the PostgreSQL migration path
tests/                           # Vitest suites (auth, booking flows, payments)
```

**Layering:** Route → Middleware (`route()` error boundary, auth, rate-limit, Zod validation) → Service (business rules) → Repository (data access). Controllers stay thin; services never touch HTTP; repositories own all data access.

### Data layer note (honest architecture)

The deployed app runs on a **server-side in-memory repository** whose bus/train/flight inventory is **materialized from open datasets** (see the Open-data section below) with the **Supabase shared cache** on top. The carpool community (verified recurring rides + reviews) and admin-only sample bookings are seeded platform content. Every service accesses data exclusively through repository functions, so swapping to PostgreSQL is a **single-layer change**: implement the repository interfaces with Prisma (see `prisma/schema.prisma` — the complete relational model) and set `DATABASE_URL`.

> ⚠️ Consequence: serverless instances don't share memory. For real production use, wire the Prisma repository (or Redis) so seat occupancy persists across instances. The concurrency design (deterministic seat materialization + occupancy overlay + unique occurrence keys) maps 1:1 to the `@@unique` constraints in the Prisma schema.

---

## 🚀 Getting started

```bash
npm install
cp .env.example .env.local        # fill in secrets (JWT secrets required in prod)
npm run dev                      # http://localhost:3000
```

### Demo accounts (seeded)

| Role | Email | Password |
| --- | --- | --- |
| Traveller (verified, with history) | `demo@travelsaver.dev` | `Demo@12345` |
| Super admin | `admin@travelsaver.dev` | `Admin@12345` |
| Operations / Support / Finance | `ops\|support\|finance@travelsaver.dev` | `Admin@12345` |

### Scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm run start      # production server
npm run lint       # ESLint (clean)
npm run typecheck  # tsc --noEmit (clean)
npm test           # Vitest suite (34 tests)
```

### Environment variables

See [.env.example](./.env.example) for the full list. Highlights:

- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — **required in production** (fail-fast validation)
- `AI_API_KEY` / `AI_MODEL` / `AI_BASE_URL` — enable the real OpenAI-compatible assistant (without them, the grounded fallback answers from live inventory and understands broken English like "i want bus bangalore to chennai")
- `PAYMENT_SECRET_KEY` / `PAYMENT_WEBHOOK_SECRET` — real gateway credentials (without them, the built-in dev gateway exercises the same HMAC verification path)
- `NEXT_PUBLIC_ANDROID_APP_URL` / `NEXT_PUBLIC_IOS_APP_URL` / `NEXT_PUBLIC_ANDROID_APK_URL` — store links for the `/download-app` page. **Leave empty to show an honest "Coming soon" state — never invent store URLs.** Set them when the app is published.
- `DATABASE_URL`, `REDIS_URL`, `EMAIL_*`, `SMS_API_KEY`, `STORAGE_*`, `MAPS_API_KEY` — provider integration points

---

## 🌍 Open-data inventory (no hardcoded demo inventory)

User-facing bus/train/flight data is **fetched from open datasets** — the hardcoded demo inventory was removed entirely:

| Mode | Open source | What is real |
| --- | --- | --- |
| **Trains** | [datameet/railways](https://github.com/datameet/railways) (NTES-derived open data) | Train numbers, names, stations, departure/arrival times, distances, class availability — **1,043 real trains** on major intercity routes |
| **Flights** | [OpenFlights](https://github.com/jpatokal/openflights) (open database) | 121 real Indian airports (codes, cities, coordinates) + 696 real domestic route pairs flown by IndiGo, Air India, Vistara, SpiceJet, Akasa, Air India Express, Go First |
| **Buses** | Derived from the same real cities/coordinates | Real cities + real operators (VRL, SRS, Orange, Zingbus, IntrCity, KSRTC…) — there is no open bus API, so frequencies/durations/fares are modeled on real corridors and labelled as estimates |

**How the sync works** (`src/server/integrations/open-data/`):
1. First request on a server instance materializes inventory **instantly from committed snapshots** (real datasets, provenance headers inside the JSON files — see `scripts/build-snapshots.mjs`).
2. A background refresh then runs once per instance: it prefers the **Supabase shared cache** (fresh ≤12h), otherwise re-fetches the open datasets live and writes the filtered result back to Supabase — so every serverless instance serves one shared inventory and GitHub is hit at most once per 12h.
3. If Supabase/GitHub are unreachable, the snapshots remain the source of truth. Everything degrades gracefully.

**Enable the Supabase cache (one-time, ~30 seconds):** open your Supabase dashboard → SQL Editor → paste and run [`supabase/migration.sql`](./supabase/migration.sql). The app talks to Supabase with the **publishable key only** (already configured in the environment). The demo-grade RLS policy allows anon read/write of this public travel cache — see the file header for hardened-production guidance.

`GET /api/v1/geo` and `GET /api/v1/inventory/popular` derive the searchable locations and trending routes from this synced inventory, and the home-page search widgets consume them.

### Admin-only sample data

Per requirements: **travellers see only fetched data** — the demo account starts clean (no bookings, no saved travellers, no fake notifications). The **admin console** keeps seeded sample bookings/payments/refunds (owned by internal sample accounts, visible only in admin views) so analytics, booking management and reports are demonstrable out of the box.

## 🔐 Biometric sign-in & App Lock (mobile)

- **Sign in with fingerprint / Face ID / Touch ID** via WebAuthn passkeys (`@simplewebauthn`). The private key never leaves the device; the server stores only the public key. Usernameless, passwordless — and it mints the same JWT access + rotating refresh-token session as password login.
- **Enrollment:** Dashboard → Security → *Biometric sign-in* → Set up (follow the device prompt). Manage/remove enrolled devices there.
- **App Lock:** a banking-style toggle (Dashboard → Security) that requires the device biometric every time the app is opened — full-screen lock overlay on mobile.
- Endpoints: `POST /auth/webauthn/register/options|register/verify`, `POST /auth/webauthn/login/options|login/verify`, `GET/DELETE /auth/webauthn/credentials`.
- Requires HTTPS or localhost (Vercel deployments qualify). On unsupported browsers the UI hides gracefully and passwords continue to work.

## 🌐 API (v1)

All responses use the envelope `{ success, message, data, meta }`. Auth is via HttpOnly cookies (`ts_access` / `ts_refresh`) with transparent refresh.

<details>
<summary><b>Endpoint map</b> (click to expand)</summary>

```
AUTH            POST /api/v1/auth/register|login|logout|refresh|verify-otp|resend-otp
                POST /api/v1/auth/forgot-password|reset-password|change-password
                GET  /api/v1/auth/me         DELETE /api/v1/auth/sessions (logout all)

BUSES           GET  /api/v1/buses/search    GET /api/v1/buses/operators
                GET  /api/v1/buses/:id?date= (seat map + points)

TRAINS          GET  /api/v1/trains/search   GET /api/v1/trains/:id?date=

FLIGHTS         GET  /api/v1/flights/search  GET /api/v1/flights/:id?date=&cabin=

RIDES           GET  /api/v1/rides/search|featured|threads
                GET/POST /api/v1/rides            (mine / publish ?draft=true)
                GET/PATCH /api/v1/rides/:id       (detail / edit)
                POST /api/v1/rides/:id/publish|cancel|complete
                GET  /api/v1/rides/:id/reviews
                GET/POST /api/v1/rides/bookings   (driver scope / book)
                POST /api/v1/rides/bookings/:id   (accept|reject)
                POST /api/v1/rides/bookings/:id/cancel
                GET/POST /api/v1/rides/messages/:bookingId

BOOKINGS        GET  /api/v1/bookings          POST /api/v1/bookings/bus|train|flight|ride
                GET  /api/v1/bookings/:ref     POST /api/v1/bookings/:ref/cancel

PAYMENTS        POST /api/v1/payments/create-order|verify|dev-sign|webhook
                GET  /api/v1/payments|payments/refunds

USERS           GET/PATCH /api/v1/users/me     POST/DELETE /api/v1/users/me/avatar
                CRUD /api/v1/users/me/saved-travellers|favourites
                POST /api/v1/users/me/account {deactivate}  DELETE (delete account)

NOTIFICATIONS   GET  /api/v1/notifications    POST /notifications/read-all|:id/read

CHAT            POST/GET /api/v1/chat/sessions
                GET/POST /api/v1/chat/sessions/:id/messages
                DELETE /api/v1/chat/sessions/:id    POST .../clear

REVIEWS         POST /api/v1/reviews          (completed rides only)

ADMIN           GET  /api/v1/admin/analytics|reports|audit
                GET  /api/v1/admin/users|bookings|rides|payments|refunds|reviews|complaints
                GET  /api/v1/admin/users/:id
                POST /api/v1/admin/users/:id/status|role
                POST /api/v1/admin/rides/:id/cancel
                DELETE /api/v1/admin/reviews/:id
                PATCH /api/v1/admin/complaints/:id

PUBLIC          GET /api/v1/health            POST /api/v1/contact
```
</details>

---

## 🔐 Security posture

- Passwords: bcrypt (cost 10); refresh tokens stored **hashed** (SHA-256) and **rotated on use**; password change/reset revokes all sessions
- Anti-enumeration: uniform login and forgot-password responses
- Brute force: per-IP+email fixed-window lockout (6 attempts / 10 min) + per-route rate limits
- RBAC enforced **at the API/service layer** (permission map), never trusting frontend roles; audit log for admin actions
- Payments: amounts always recomputed server-side; HMAC signature verification with timing-safe compare; idempotent webhook deduplication; the dev-gateway signer **refuses to run** once real gateway credentials exist
- Input validation: Zod on every body/query; file uploads validated by MIME + size from the payload itself
- No secrets in code; env is Zod-validated at startup; secrets never logged or returned in responses

## 🤖 AI assistant integration

`chat.service → AiProvider adapter → provider`:

- **`openai-compatible.ts`** — used when `AI_API_KEY` + `AI_BASE_URL` are set. Server-only key, 20s timeout, token tracking, safe fallback errors.
- **`fallback.ts`** — deterministic, **data-grounded** assistant used when no provider is configured. It calls the *real* bus/train/flight/ride search services, so it can never invent fares or availability, and answers policy questions from the platform's documented rules. Every travel answer includes live prices and seat counts.

The system prompt hard-forbids invented confirmations and instructs the model to use only the injected LIVE APP DATA context.

## 🧪 Testing

```bash
npm test
```

34 integration tests cover registration, OTP single-use, login lockout, refresh rotation, password flows, seat double-booking prevention, train class availability accounting, ride overbooking prevention, driver accept/reject with seat release, payment signature verification (tamper rejection), idempotent webhooks, tiered refunds, and ownership/authorization checks.

## ☁️ Deploy (Vercel)

The app is Vercel-native (API routes + static pages). Set `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (and any provider keys you want) in the Vercel project env, then deploy.

---

## ⚠️ What needs external credentials / configuration

| Capability | Required |
| --- | --- |
| Real AI assistant (vs grounded fallback) | `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` |
| Real payment gateway (vs dev gateway) | `PAYMENT_SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET` |
| Email OTP delivery (vs dev OTP in response) | `EMAIL_*` SMTP |
| SMS OTP | `SMS_API_KEY` |
| Object-storage uploads | `STORAGE_*` |
| Maps/geocoding | `MAPS_API_KEY` |
| PostgreSQL persistence | `DATABASE_URL` + Prisma repository |
| Supabase shared inventory cache | run `supabase/migration.sql` once in the SQL editor |
| Train/flight provider inventory | Provider integration layer |

None of these are faked: when a provider is not configured, the platform either uses its honest dev equivalent or clearly labels indicative data — **no fake production integrations, no invented availability.**
