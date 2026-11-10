---
name: serendib-dev
description: Use when adding or changing features in the Serendib Learn app — new pages, API routes, data models, portal screens, or games. Covers the two-service architecture (Next.js frontend + Express API), the shared-types contract, the Backend interface pattern, auth/session model, and the local dev workflow. Trigger on requests like "add a new page", "add an API endpoint", "add a field to bookings/users/etc", "wire up the portal", or "change the design/theme".
---

# Developing Serendib Learn

Serendib Learn is a live Sinhala/Tamil tutoring product at
www.serendiblearn.com: a public marketing site and a member portal (booking
with Google Meet links, Payments.lk card checkout, free and prepaid lessons,
materials, homework, community), backed by a separate Express API at
api.serendiblearn.com. Two learning games and direct messages are parked
behind `src/lib/features.ts`, not deleted.

**Before writing any frontend code**, read `AGENTS.md` at the repo root and
the relevant guide under `node_modules/next/dist/docs/` — this repo pins a
Next.js version with breaking changes from the model's training data. Don't
assume App Router conventions you already know still apply; check the docs.

## Architecture (read `README.md` and `server/README.md` for full detail)

| Path | What it is | Port |
| --- | --- | --- |
| `/` (root) | Next.js app: public pages, portal UI (games parked) | 3000 |
| `/server` | Express API: accounts, bookings, everything persisted | 4000 |
| `/shared` | Domain types + seed data imported by both sides | — |

The two deploy independently. The frontend talks to the API only through
`NEXT_PUBLIC_API_URL` — never hardcode the API origin in a component.

## Running it locally

Two terminals, API first:

```bash
cd server && npm install && npm run dev   # http://localhost:4000
npm install && npm run dev                # http://localhost:3000 (repo root)
```

**Careful with `server/.env`.** If it holds the production values,
`npm run dev` there talks to the live database (and the live Payments.lk and
Google keys). For manual testing, start the API with those blanked, e.g.
`MONGODB_URI= DEMO_MODE=true GOOGLE_CLIENT_SECRET= PAYMENTS_LK_SECRET_KEY= node src/index.ts`
(no `--env-file`), so it uses the local JSON store and demo data.

Useful checks before calling something done:

```bash
npm run lint
npm --prefix server run typecheck
npm --prefix server test
```

Verify UI changes by running the dev server and checking the page in a
browser (see the `run` skill). For API changes, both an automated check and
a manual one are warranted: extend the relevant `routes/*.test.ts` (see
"Tests" below) *and* sanity-check against the endpoint table in
`server/README.md`.

## Adding a new API endpoint

1. Add/extend the type in `shared/types.ts` if the shape is new.
2. Add the route in `server/src/routes/<area>.ts` (one file per area: auth,
   users, availability, bookings, materials, homework, progress, community,
   messages, misc). Use `requireAuth` / `requireAdmin` /
   `requireSelfOrAdmin(request, id)` from `lib/sessions.ts` for authorization
   — don't skip this even for "obviously safe" reads.
3. Use the `Collection<T>` methods on `db()` (`find`, `findOne`, `findById`,
   `insertOne`, `updateOne`, `deleteOne`, `count`) with Mongo-shaped filters
   (`$in`, `$ne`, `$gt`, `$lt`, `$exists`) — never reach for the JSON file or
   a Mongo client directly. `database.ts` picks the JSON store
   (`db/store.ts`) or the real MongoDB store (`db/mongo-store.ts`) based on
   whether `MONGODB_URI` is set; routes never know which one is live.
4. Remember: relative imports need explicit `.ts` extensions, and type-only
   imports must use `import type` — Node runs this TypeScript directly by
   stripping types, no build step.
5. If the body needs real validation (email format, enums, length bounds,
   more than one field), use `zod` + `lib/validate.ts`'s `parseBody` — see
   `routes/auth.ts` for the pattern. Give the base `z.string()` an
   `{ error }` message too, not just `.min()`/`.pipe()` — otherwise a
   missing field surfaces zod's generic "expected string, received
   undefined" instead of a message a user should see.

## Adding a new frontend feature

1. Add the method to the `Backend` interface in `src/lib/api/backend.ts`,
   then implement it in `src/lib/api/http-backend.ts`. Every screen talks to
   `Backend`, never to `fetch`/the API directly — this is what lets the
   implementation be swapped later without touching call sites.
2. Use `useQuery` / `useAction` from `src/lib/hooks.ts` to call it from a
   component.
3. Public marketing pages go under `src/app/(public)/`; portal pages
   (require auth) go under `src/app/portal/(app)/`, using `portal-shell.tsx`
   and the per-role dashboard components in `src/components/portal/`.
4. Reuse primitives from `src/components/ui/` (button, field, modal) rather
   than styling new ones from scratch.
5. **Never hard-code teaching content** (phrases, letters, holidays, stage
   text, heritage places, lesson topics). It lives in the database: read it
   with `api.content.list(kind)` (or `fetchContent(kind)` on a public server
   page) and edit it in the portal's Content page. A new kind of content
   gets a collection, a seed in `server/src/seed/`, and an entry in
   `routes/content.ts`'s `specs`. ESLint blocks importing seed or server
   files from `src/`.
6. **Destructive actions** (delete, remove, cancel, decline, disconnect,
   take down) use `<Button variant="danger-ghost">` and ask first with
   `useConfirm()` from `src/components/ui/confirm.tsx` — a branded dialog
   that says what will happen, with a red confirm button. Never
   `window.confirm`, and never red text bolted onto a `ghost` button (the
   ghost's own text colour wins).

## Google integration

Three independent OAuth flows, one shared client — see `server/README.md`'s
"Google: sign-in, Calendar, Meet and Gmail" section before touching any:

- **Sign-in**: `lib/google.ts`'s `verifyGoogleCredential`, an ID-token check
  only. Needs `GOOGLE_CLIENT_ID`.
- **Calendar + Meet**: `routes/integrations.ts`'s `/google/*` +
  `lib/google.ts`, scope `calendar.events.owned` (keep it matching the
  scopes in Cloud Console, which Google verified against). A tutor connects
  their own calendar (portal → Calendar → My hours) and an admin connects the
  shared Serendib calendar (Administration → Google); both store a refresh
  token in `googleAccounts`. When a booking is confirmed
  (`lib/booking-confirmation.ts`'s `confirmBooking`: card payment, webhook,
  or a free or prepaid lesson) it creates the Calendar event with Meet on
  the tutor's calendar, else the shared one. Moving and cancelling update it.
- **Gmail**: `routes/integrations.ts`'s `/google/mail/*` +
  `lib/google.ts`'s `sendGmail`, scope `gmail.send`. Site-wide, not
  per-user — an admin connects the Serendib account once (Administration →
  Google), storing a refresh token in `googleMailer` (one fixed row, id
  `"system"`); `lib/mail.ts`'s `deliver()` then sends for real on top of
  its `mail` collection write.
- **Ending a connection** goes through `lib/google-connections.ts`'s
  `forgetGoogleConnection`: it deletes the token and revokes it at Google,
  except while another connection uses the same Google account (a revoke
  ends the whole grant, and the Serendib account holds both the shared
  calendar and the Gmail sender).

Calendar and Gmail both need `GOOGLE_CLIENT_SECRET` in addition to the client
id, since both run a full authorization-code exchange, not just an ID-token
check. All three degrade gracefully when unset — check `googleEnabled()` /
`googleCalendarEnabled()` before assuming any is configured, the same
pattern `DEMO_MODE` uses. Adding a fourth Google-backed feature later should
extend the shared `googleOAuthClient()` / `authUrl()` / `exchangeGoogleAuthCode()`
helpers in `lib/google.ts` rather than duplicating the OAuth plumbing.

## Auth model

Scrypt password hashing, opaque session tokens in an httpOnly cookie (see
`server/src/lib/passwords.ts` and `sessions.ts`). Every email is recorded
in the `mail` collection; in production the connected Gmail account sends it
for real. In demo mode (local development) the **Demo Inbox**
(`src/components/site/demo-inbox.tsx`) shows that collection instead; it is
switched off in production (`DEMO_MODE=false`). Seeded demo accounts
(password `serendib` for all) are listed in the root `README.md`.

## Security

Covered: `helmet()` headers, rate limiting (`lib/rate-limit.ts` — 1,500/15min
general, 20/15min on `/api/auth`, keyed off the real client IP via
`trust proxy`), `zod` validation on auth, optional Cloudflare Turnstile
CAPTCHA on signup/waitlist (`lib/turnstile.ts`, off unless
`TURNSTILE_SECRET_KEY` is set), and an admin audit log (`lib/audit.ts`,
`auditLog` collection) for role/membership changes, deletions, and
moderation. Full rationale in `server/README.md`'s "Security" section —
read it before changing any of these, and log a new admin action the same
way (`logAudit(actor, action, targetLabel, detail?)`) rather than leaving it
untracked.

NoSQL injection is prevented by convention, not a library: every route
coerces `request.body`/`request.query` with `String()`/`Number()` before it
reaches a filter. Do the same in new routes — a filter object taken
straight from user input is the mistake this convention exists to avoid.

## Tests

`node --test`, run from `server/` — no Vitest/Jest, consistent with running
this TypeScript directly rather than through a bundler. `npm test` runs
everything.

- Pure logic (`lib/domain.test.ts`): straight unit tests, no I/O.
- Anything hitting routes (`routes/*.test.ts`, `db/mongo-store.test.ts`):
  boot a real Express app + real (in-memory) MongoDB via
  `test-support/harness.ts`'s `startTestServer()`, then hit it over actual
  HTTP with `fetch`. Add new route coverage here, following `bookings.test.ts`
  or `auth.test.ts`'s shape — signed-up-and-verified test users, one `test()`
  per behavior, assert on both the status code and the body.
- The harness's `close()` closes three separate things (HTTP connections,
  the MongoClient via `db/database.ts`'s `disconnect()`, the in-memory
  mongod) — miss any one and the test process hangs instead of exiting,
  which is a much harder failure to diagnose than a normal test failure. If
  a new test file hangs, check `close()` is actually being awaited in an
  `after()` hook before suspecting the test logic itself.
- `startTestServer(env)` takes env overrides; `test-support/accounts.ts`
  has the shared user/admin/mail helpers — use them rather than re-writing
  signup boilerplate. Tutors must be approved before they can be booked
  (`signedUpUser` does it unless told not to).
- Setting a field to `undefined` in `updateOne` removes it, in both stores.
- Google: `integrations.test.ts` covers the consent URLs and scopes and
  disconnecting (it intercepts Google's revoke endpoint with a `fetch`
  stub); calls to Google's own APIs (creating events, sending Gmail) are not
  tested, since they would need mocking `googleapis`.
- Not covered yet: materials beyond chapters, homework, posts, and the
  frontend (checked by hand in a browser).

## Deployment & infra

Target: Vercel (frontend, its own git integration, no workflow file for it)
+ Google Cloud Run (API, via `.github/workflows/deploy-backend.yml`) +
MongoDB Atlas. Full setup steps in `DEPLOYMENT.md`; day-to-day, what matters
for code changes:

- `.github/workflows/ci.yml` runs lint + typecheck + build + a Docker build
  of both images on every push/PR — treat a red CI run on a PR as the same
  signal as `npm run lint`/`typecheck` failing locally.
- `server/Dockerfile` and the root `Dockerfile` both build from the **repo
  root** as their context (`docker build -f server/Dockerfile .`), because
  both apps import `shared/` by relative path (`../../../shared/...` from
  the API, `../../shared/...` from the frontend) — a context of just
  `server/` or just the app itself would not have `shared/` available. If a
  new top-level shared dependency is ever added, both Dockerfiles' COPY
  lines need it too, not just server/package.json or package.json.
- `NEXT_PUBLIC_*` env vars are compiled into the client bundle at Docker
  **build** time, not read at container start — they're `ARG`s in the root
  Dockerfile and `build.args` in `docker-compose.yml`, never
  `environment:`. Getting this backwards silently ships the wrong API URL.
- Production cookies use `COOKIE_SAMESITE=none` + `COOKIE_SECURE=true`
  (set in `deploy-backend.yml`). Production is www.serendiblearn.com (site)
  and api.serendiblearn.com (API), the same site, so login works even where
  third-party cookies are blocked; `none` also keeps other origins (Vercel
  previews, the old vercel.app address) able to sign in. `lax` (the
  local-dev default) would break any cross-site origin.

## Redesigning the frontend

If asked to restyle the site to match the original/old Serendib Learn site:
the old site is the one referenced by hyperlinks inside
`docs/Serendib_Website_Review_Tracker.xlsx` (`https://www.serendiblearn.com/`
and its subpages) — that tracker doc is the design/content review reference,
not a local file. Confirm with the user before fetching or scraping an
external site. Tailwind theme tokens and global styles live in
`src/app/globals.css`; site-wide chrome is in `src/components/site/`.
