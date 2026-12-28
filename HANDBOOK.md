# Serendib Learn — the handbook

One document covering the whole product: what it is, how it looks and why,
how it is built, how each feature works, where it runs, and how to operate
it. It is the overview; the focused docs it links to go deeper on each topic
and stay the source of truth for step-by-step setup.

| For… | Go to |
| --- | --- |
| Running it locally, demo accounts | `README.md` |
| API internals, endpoints, security, tests | `server/README.md` |
| Deploying and the go-live checklist | `DEPLOYMENT.md` |
| Conventions for adding a page or endpoint | `.claude/skills/serendib-dev/SKILL.md` |
| Brand colours, fonts, logo, voice | `branding/brand-tokens.txt` |
| Live project ids, service accounts, URLs (private) | `DEPLOYMENT_NOTES.md` — local only, gitignored |

---

## Contents

1. [The product](#1-the-product)
2. [Users, access and user flows](#2-users-access-and-user-flows)
3. [Design](#3-design)
4. [Architecture](#4-architecture)
5. [The frontend](#5-the-frontend)
6. [The API](#6-the-api)
7. [Data model](#7-data-model)
8. [Features in depth](#8-features-in-depth)
9. [Integrations](#9-integrations)
10. [Security and privacy](#10-security-and-privacy)
11. [Infrastructure and deployment](#11-infrastructure-and-deployment)
12. [Configuration reference](#12-configuration-reference)
13. [Testing and quality gates](#13-testing-and-quality-gates)
14. [Operations runbook](#14-operations-runbook)
15. [Parked, demo-shaped and next steps](#15-parked-demo-shaped-and-next-steps)
16. [Repository map](#16-repository-map)
17. [Glossary](#17-glossary)

---

## 1. The product

**Serendib Learn teaches Sinhala and Tamil live, one to one, with
Sri Lankan tutors.** Its learners have a personal reason to learn: a
grandparent to talk to, a move to Colombo, a wedding, a heritage they want
to keep. The tagline is *"Keeping languages alive."*

What the product does:

- **Public site.** A landing page (hero, About us, Why families choose
  Serendib, Register your interest), *How it works*, the tutor directory,
  a free **alphabet sheet** with audio for both scripts, and the privacy
  policy.
- **Member portal.**
  - Sign-up for students and tutors, with tutor approval.
  - A month calendar for booking lessons, with Sri Lankan holidays.
  - Card payment through **Payments.lk**.
  - Google Meet links created automatically.
  - A learning hub with materials filed under course chapters.
  - Homework, and a **feedback loop** after every lesson (ratings,
    write-ups, voice notes, reminders).
  - A **vetted community** with stories, practice partners, friend requests
    and messaging.
  - An admin area.

The course content follows two sources. One is the original site's
learning-hub stages (Foundation; Building & fluency). The other is the
eight **Survival Sri Lanka** chapters from
`docs/Serendib-Vocabulary-Cards.docx`.

This build replaces the original **Lovable prototype**, and reproduces that
prototype's look on purpose (see [Design](#3-design)).

---

## 2. Users, access and user flows

### 2.1 Types of user

Everyone is one of five roles. Students and tutors also pass through a few
states on the way to full access.

| Type | How they get here | In one line |
| --- | --- | --- |
| **Visitor** | Lands on the public site; no account | Reads about Serendib, browses tutors, uses the alphabet sheet, registers interest |
| **Student — unverified** | Signed up at `/portal/signup`, has not entered the email code yet | Cannot log in yet; is sent to the verify page |
| **Student — verified** | Entered the code (or used Google, or an admin pressed **Mark verified**) | Books and pays for lessons, asks for a free session; not yet in the community directory |
| **Student — member (vetted)** | Their first lesson is paid for (or booked with a free lesson) | Everything a student can do, including the vetted community and practice partners |
| **Tutor — applicant** | Signed up at `/portal/signup?role=tutor` | Can log in and fill in a profile; not listed, not bookable, cannot edit course content |
| **Tutor — not approved** | An admin declined the application | Same as an applicant, and told why by email |
| **Tutor — listed, no email yet** | An admin listed them without an address | On the public Tutors page with profile and photo; cannot log in, cannot be booked or messaged |
| **Tutor — approved** | An admin approved them, or invited them | Listed and bookable; teaches, writes up lessons, sets work, edits phrase lists and the alphabet |
| **Admin** | Promoted by another admin, or invited | Runs the site: people, requests, moderation, content, Google, everything a tutor and student can see |
| **Super admin** | `SUPER_ADMIN_EMAIL` (or `npm run create-admin`) | An admin who cannot be demoted or deleted from the admin area, so the owners can never be locked out |

**Account states, in the data:** `verified` (email confirmed);
`membership` (`none` / `active`, active after the first paid or free
booking); `tutorStatus` (`pending` / `approved` / `rejected`; none counts as
approved); `email: ""` (a listed tutor not yet invited); `superAdmin`.
*Vetted* = verified, and an active member, an approved tutor or an admin.

### 2.2 Who can do what

The API enforces every row below; the portal only hides what a role cannot
use. ✓ = yes, — = no, *own* = only their own.

| Area | Action | Visitor | Student | Tutor (approved) | Admin |
| --- | --- | --- | --- | --- | --- |
| **Public site** | Home, How it works, Tutors, Alphabet sheet, Privacy, waitlist | ✓ | ✓ | ✓ | ✓ |
| **Help** | The Help button's guide; **Ask us** a question (answered by email) | ✓ | ✓ | ✓ | ✓ |
| **Account** | Sign up with any email, verify, log in, Google sign-in, reset password | ✓ | ✓ | ✓ | ✓ |
| | Edit own profile and character | — | ✓ | ✓ | ✓ |
| | Rate, years teaching, specialties | — | — | ✓ *own* | ✓ any tutor |
| | Upload a profile photo (shown instead of the character) | — | ✓ *own* | ✓ *own* | ✓ anyone's |
| | Read someone's full account (email) | — | *own* | *own* + own students | ✓ |
| **Lessons** | Publish weekly teaching hours | — | — | ✓ *own* | ✓ any tutor |
| | Book and pay for a lesson | — | ✓ | — | ✓ for a student |
| | Book with a free lesson | — | ✓ | — | ✓ for a student |
| | Reschedule (free) | — | ✓ ≥6h before, to an open hour | ✓ any time before it starts | ✓ |
| | Cancel | — | ✓ (≥6h before: kept as a free lesson; later: used) | ✓ (student keeps the lesson) | ✓ (student keeps the lesson) |
| | Add / change the meeting link, mark complete | — | — | ✓ *own lessons* | ✓ |
| | Join the Google Meet | — | ✓ | ✓ | — |
| **Help** | Ask for a free session, report a missed lesson | — | ✓ | — | — |
| | Approve or decline those requests | — | — | — | ✓ |
| **Feedback** | Rate a lesson (stars, pace, materials, what next, voice note) | — | ✓ *own lessons* | — | reads all |
| | Write up a lesson (progress, engagement, materials used) | — | — | ✓ *own lessons* | reads all |
| | See the engagement score | — | — | ✓ | ✓ |
| | Rate a material | — | ✓ (helpful? level?) | ✓ shared library (works in lessons? suggestion) | reads all |
| **Learning** | See materials assigned to them and the open library | — | ✓ | ✓ | ✓ |
| | Add, file and assign materials | — | — | ✓ *own students* | ✓ |
| | Set and mark homework | — | submits *own* | ✓ *own students* | ✓ |
| | See a student's progress | — | *own* | ✓ *own students* | ✓ |
| **Course content** | Read phrase lists, alphabet, holidays, stages | ✓ | ✓ | ✓ | ✓ |
| | Edit phrase lists and alphabet sheets | — | — | ✓ | ✓ |
| | Add / remove phrase lists; holidays; stage descriptions | — | — | — | ✓ |
| | Manage course chapters | — | — | — | ✓ |
| | Record alphabet pronunciations | — | — | ✓ | ✓ |
| **Community** | Read and post stories (posts are moderated) | — | ✓ members | ✓ | ✓ |
| | Practice partners and friend requests | — | ✓ members | — | — |
| | Message | — | own tutors + friends | own students | anyone |
| | Moderate posts | — | — | — | ✓ |
| **Admin** | People: roles, membership, invite, list tutor without email, Mark verified, delete | — | — | — | ✓ (not super admins) |
| | Tutor applications, Requests, Questions, Tutor hours, Feedback, Waitlist, Google, Audit log | — | — | — | ✓ |

Applicant and not-approved tutors, and listed tutors without an email, get
none of the tutor rows. Unverified students cannot log in at all.

### 2.3 User flows

#### Visitor → student

1. Lands on the home page (from search, Instagram or a link) and reads
   *About us* and *Why families choose Serendib*.
2. Browses **Tutors** (photos, bios, languages) and the free **Alphabet
   sheet**, with audio.
3. Either **Joins the waitlist** (name, email, language, level, reason),
   which goes to Admin → Waitlist, or presses **Portal → Create your
   account**.
4. Signs up with any email address (Gmail, Yahoo, Outlook, iCloud…), a
   password, the language(s) they want, and a character. Or uses
   **Continue with Google**, which skips the code.
5. Gets a six-digit code by email and enters it at `/portal/verify`. If it
   doesn't arrive: check spam, **Send me a new code**, or email us and an
   admin presses **Mark verified**.
6. Lands on the portal home (*Welcome back*).

#### Student: book and pay for a lesson

1. **Calendar** shows a month with dots for open hours, their own lessons
   and Sri Lankan holidays. They pick a day, optionally filtering by tutor.
2. On an open hour, **Book** → choose the language and what it should cover
   (suggestions come from the course chapters).
3. **Continue to payment** holds the hour and opens checkout. They pay by
   card on Payments.lk (LKR 5,000 a lesson, the same for every tutor). Or
   **Book with a free lesson** if they have one: no payment.
4. Back on Serendib, the booking confirms. They get a receipt, a Google
   Calendar invite with the **Meet** link (when Google is connected), and
   reminders a day and an hour before.
5. At lesson time: **Join link** in the calendar, the email or the
   Calendar invite.
6. If the checkout is left unpaid, the hour is released after 30 minutes
   and they are emailed.

#### Student: change of plans

- **Move a lesson** (free): Your sessions → **Reschedule** → pick another
  of the tutor's open hours. This works up to 6 hours before; the tutor is
  emailed and the Meet link moves too.
- **Less than 6 hours before:** message the tutor, or, once the time has
  passed, **Report missed lesson**.
- **Cancel** (the refund policy, `/refunds`): up to 6 hours before, the
  student keeps the lesson as a free lesson to book again; later, or a
  no-show, the lesson is used. If the *tutor* or the team cancels, the
  student always keeps it.
- **Refund:** an unused paid lesson can be refunded within 30 days of
  paying — the student emails the team (see the admin steps). A student
  with unused **prepaid** lessons can instead press **Ask for a refund** on
  their calendar, which emails the admins; those are refunded by bank
  transfer.

#### Student: free lessons and help

1. Calendar → **Free lessons & help** → **Ask for a free session**, with a
   sentence on why. One request can wait at a time.
2. Or on a past lesson, **Report missed lesson**: what happened (tutor
   didn't come, technical problems, couldn't make it, other) and a few
   words. Up to 30 days afterwards.
3. An admin decides. The student is emailed, and the panel shows
   **Approved** or **Not approved** with the admin's note.
4. An approval adds a free lesson. **Book with a free lesson** appears on
   every open hour and at checkout.

#### Student: after the lesson

1. When the lesson ends, a banner on every portal page asks **How was your
   lesson?** Email reminders follow at the end of class and a day later.
2. They rate the lesson (1–5) and the pace, rate the materials if any were
   used, say what they want next time, and can add a comment or a voice
   note.
3. The tutor's write-up appears in **Learning hub → Lesson notes**: what
   was covered, went well, work on, new words, *where they are now*
   (progress) and the lesson's materials, which are already in their
   folders.
4. They do any **Homework** the tutor sets and submit it; the tutor marks
   it with feedback and a score.
5. In the learning hub they open materials, read each chapter's phrase
   list, and **Rate this** on any material (helpful? right level?).

#### Student: community

1. After the first paid or free lesson, they become a **member**: the
   community page opens fully.
2. They read and share stories, reviews, ideas and photos. New posts wait
   for an admin's approval.
3. **Practice partners** lists other vetted learners of the same language
   (they can opt out in Profile). They send a friend request; once it is
   accepted, they can message each other. They can always message their
   own tutors.

#### Tutor: joining

- **Applying:** `/portal/signup?role=tutor` with a short application
  (headline, bio, home town, years teaching), then verify the email. Admins
  are emailed. The tutor stays unlisted until an admin approves, then is
  emailed.
- **Invited:** an admin adds them from Admin → People, already approved.
  They get an email to set a password (valid for 7 days).
- **Listed before they have an account:** an admin can list a tutor with
  no email, so the profile shows on the Tutors page. **Add email &
  invite** later sends the invitation.

#### Tutor: setting up

1. **Profile:** headline, bio, home town, years teaching, specialties,
   languages, **timezone** (their weekly hours are in it), character and
   **photo**.
2. **Calendar → My hours:** weekly blocks (for example Monday 09:00–12:00).
   Students see one-hour open slots inside them.
3. **Connect Google Calendar** (optional): their bookings then get a Meet
   link on their own calendar. Without it, the shared Serendib calendar
   makes the link, or they paste one with **Add meeting link**.

#### Tutor: teaching

1. When a student books and pays, they get a **New booking** email (with
   the Meet link) and a Calendar invite. Reminders follow a day and an
   hour before.
2. They teach on Meet. If needed, they **Reschedule** (any time before
   the start; the student is emailed) or **Cancel** (the student
   automatically gets a free lesson).
3. Afterwards they **Write it up**: covered, went well, work on, new words,
   progress (shown to the student), engagement (only for them and the
   team), the **materials used** (added to the student's hub) and an
   optional voice note.
4. In **Learning hub** they add materials, file them under chapters and
   assign them to their own students. They see each material's ratings and
   read the feedback, and rate other tutors' materials in **Shared
   library**.
5. In **Homework** they set tasks for their own students, then mark what
   comes back.
6. In **Content** they improve the **phrase lists** and **alphabet sheets**
   (and mark a sheet *checked*). On `/alphabet` → **Record
   pronunciations**, they record each letter.

#### Admin

1. **Daily:**
   - The **Admin** badge counts what is waiting.
   - **Requests:** approve (gives a free lesson) or decline (a note is
     required) free-session requests and missed-lesson reports.
   - **Prepaid lessons:** a student who paid outside the site (bank
     transfer, or before launch) gets **Add prepaid lessons** on their row
     under People: number of lessons, amount, date paid, a note.
   - **Moderation:** approve or reject community posts.
   - **Questions:** what people asked through the Help button. **Send
     reply** emails the answer; **Mark answered, no email** if it was sorted
     another way; **Delete** for spam.
   - **Tutor applications:** approve or decline.
2. **People:**
   - Search by name or email, filter (Needs attention, Students, Tutors,
     Admins) and sort (needs attention first, newest, oldest, name, role).
     *Needs attention* is anyone without an email, with an unconfirmed
     email, or a tutor awaiting approval.
   - Invite a tutor or admin.
   - List a tutor without an email, then **Add email & invite**.
   - **Mark verified** when a code never arrived.
   - Change roles and membership; delete accounts.
   - **Edit profile** and add a photo for any tutor.
3. **Content:**
   - Everything tutors can edit, plus new or deleted phrase lists.
   - **Holidays:** add each year's dates once gazetted.
   - **Course stages:** the descriptions on the learning hub folders.
4. **Learning hub → Manage chapters:** rename, reorder, add and remove
   chapters, and link each to its phrase list.
5. **Google:** connect the shared Serendib calendar and the Gmail sender,
   and use the test buttons.
6. **Feedback, Waitlist, Audit log:** read the lesson feedback, follow up
   the waitlist, and review the record of every admin action.
7. **Tutor hours:** pick a month to see each tutor's lessons taught,
   *verified* hours (taught, written up by the tutor, not reported missed),
   lessons to come, card payments and free lessons, and download it as CSV
   to work out tutors' pay. Tutors and students cannot see it.

#### Super admin

Everything an admin does. The account can't be demoted or deleted from the
admin area; `SUPER_ADMIN_EMAIL` restores it on every deploy if needed.

---

## 3. Design

### 3.1 Principles

- **Look like the original site.** The public pages, the portal frame,
  the login card, the calendar, the learning-hub folders and the community
  page all reproduce the original serendib.learn. Newer features are styled
  to match. The reference was the prototype's source
  (`serendib-heritage-academy-main.zip`, used during the rebuild and since deleted),
  plus the review tracker in `docs/Serendib_Website_Review_Tracker.xlsx`.
- **A boutique Colombo café, not a tech startup.** The brand brief rules
  out corporate blue, so a lilac mist (`#EEEDFE`) stands in wherever a
  "cool" tone is needed.
- **No drop shadows.** Cards are separated by a thin forest-green border
  (`rgb(27 67 50 / 0.12)`). `--shadow-card` and `--shadow-lifted` are both
  `none`.
- **Warm, personal, editorial voice.** The copy uses specific, human
  details ("a phone call with a grandparent, a work posting in
  Trincomalee") and avoids abstract claims or sales language.

### 3.2 Colour

The tokens are defined in `src/app/globals.css` (Tailwind v4 `@theme`) and
mirrored in `branding/brand-tokens.txt`.

| Token | Hex | Use |
| --- | --- | --- |
| `forest` | `#1B4332` | Primary: header, nav, dark sections, headings, browser theme colour |
| `fern` | `#2D6A4F` | Secondary text and accents |
| `sage` | `#95C4AA` | Muted text on dark backgrounds |
| `amber-spice` | `#C9873A` | Calls to action, links, hover, focus ring |
| `amber-light` | `#E8A855` | Lighter amber accents |
| `cream` | `#F7F3ED` | Page background |
| `earth` | `#2C2416` | Body text |
| `mist` | `#EBF4EF` | Soft green panels |
| `lilac-mist` | `#EEEDFE` | The cool accent in place of blue |

Older class names (`sand-*`, `ink-*`, `jade-*`, `saffron-*`, `clay-*`,
`ocean-*`) are tuned scales that resolve to the same palette, so earlier
components needed no rewrite.

### 3.3 Typography

- **Headings:** Georgia (fallback Times New Roman), regular weight 400,
  in forest. The serif carries the editorial weight.
- **Body and UI:** Inter, via `next/font`.
- **Scripts:** Noto Sans Sinhala and Noto Sans Tamil (`--font-sinhala`,
  `--font-tamil`), with Nirmala UI, Iskoola Pota and Latha as fallbacks.
- **Eyebrow labels:** the `label-eyebrow` utility, small caps text above
  section headings.

### 3.4 Logo and imagery

- **The mark** is a five-petal white Araliya (frangipani) flower with an
  amber centre, on a forest circle. It is drawn as a component in
  `src/components/site/araliya-flower.tsx`, and the PNGs are in
  `public/brand/` and `branding/Logo/`.
- **Lockups:** horizontal (on forest) and vertical (on cream). Keep clear
  space equal to the mark's height on every side.
- **App icons and share image:** `src/app/icon.png`, `apple-icon.png` and
  `opengraph-image.png`. `manifest.ts` makes the site installable ("Add to
  Home Screen"), as the prototype was.

### 3.5 Characters (avatars)

Members can pick a Sri Lankan character instead of showing their initials.
Each character doubles as a vocabulary lesson: it carries its word in both
scripts, a romanisation and a syllable-by-syllable pronunciation.

- **The ids** live in `shared/avatars.ts`. The API only accepts these
  ids.
- **The drawings** live in `src/components/ui/characters.tsx`.
- **The characters:** akka (elder sister), aiya (elder brother), aachchi
  (grandmother), seeya (grandfather), yaka (raksha mask), kotiya
  (leopard), aliya (elephant), monara (peacock) and ibba (turtle).

### 3.6 Components

Shared primitives are in `src/components/ui/`:

- `Button` and `ButtonLink`, with a `forest` variant among others and
  `rounded-md` corners.
- `Card`, `Badge`, `Avatar`, `Spinner`/`Loading`, `EmptyState`, `Alert`,
  `Progress`, `Stat` and `SectionHeading`.
- `Field` (form inputs), `Modal` and the Turnstile widget.

Reuse these rather than styling new ones.

**Site chrome** is in `src/components/site/`:

- **Header:** About us, Tutors, Alphabet, Portal, and a "Join the
  waitlist" button. On mobile it collapses into a menu that also has "Teach
  with us".
- **Footer**, logo and flower.
- **The demo inbox.**

The **portal frame** is `portal-shell.tsx`: the original site's top bar,
with section navigation from `portal-nav.tsx`:

- Home, Calendar, Learning hub, Homework, Community, Messages and Profile.
- Admin, for admins only.

Each page opens with `page-header.tsx`: an icon circle, an eyebrow and a
Georgia title.

### 3.7 Accessibility and responsiveness

- The focus ring is a 2px amber outline on `:focus-visible`.
- Text selection is saffron.
- Layouts are mobile-first and the header collapses below `md`.
- Sinhala and Tamil text always carries a romanisation and a
  plain-English sound hint, never the script alone.

---

## 4. Architecture

### 4.1 Shape

Two independently deployable services share one TypeScript contract.

```mermaid
flowchart LR
  subgraph Browser
    UI["Next.js app<br/>(public pages + portal)"]
  end
  subgraph Vercel
    NEXT["Next.js 16<br/>App Router"]
  end
  subgraph "Google Cloud Run"
    API["Express 5 API<br/>Node 24, TS run directly"]
  end
  DB[("MongoDB Atlas<br/>— or JSON file locally")]
  PLK["Payments.lk<br/>hosted checkout + webhooks"]
  G["Google<br/>Sign-in · Calendar/Meet · Gmail"]
  SCHED["Cloud Scheduler<br/>every 5 min"]
  CF["Cloudflare Turnstile<br/>(optional)"]

  UI -- "HTML/JS" --> NEXT
  UI -- "fetch, credentials: include<br/>(sl_session cookie)" --> API
  NEXT -- "server-side fetch of<br/>public tutors (ISR 60s)" --> API
  API --> DB
  API -- "create checkout / read back" --> PLK
  PLK -- "signed webhook" --> API
  UI -- "redirect to pay" --> PLK
  API -- "OAuth, events, send mail" --> G
  UI -- "Google Identity Services" --> G
  SCHED -- "POST /api/jobs/reminders<br/>X-Cron-Secret" --> API
  API -. verify token .-> CF
```

| Path | What it is | Port | Hosted on |
| --- | --- | --- | --- |
| `/` | Next.js app: public pages and portal UI | 3000 | Vercel |
| `/server` | Express API: accounts, bookings and everything that is stored | 4000 | Google Cloud Run |
| `/shared` | Domain types, seed data, curriculum and avatars, imported by both sides | — | — |

### 4.2 Key decisions, and why

| Decision | Why |
| --- | --- |
| **Frontend and API are separate services** | They deploy independently. The site only knows the API through `NEXT_PUBLIC_API_URL`, so the API could move to its own host or repo without touching a component. |
| **`shared/types.ts` is the contract** | One change there is seen by both sides at compile time. |
| **A `Backend` interface in the frontend** (`src/lib/api/backend.ts`) | Every screen goes through it. `src/lib/api/index.ts` is the single line that chooses the implementation, which is how the original in-browser mock became a real API with a contained change. |
| **Node runs the API's TypeScript directly** (type stripping) | No build step and no bundler. As a result, relative imports need `.ts` and type-only imports need `import type`. |
| **A storage abstraction shaped like Mongo** (`Collection<T>`) | Routes are the same against a local JSON file (zero setup) and MongoDB Atlas (production). The swap needed no route changes. |
| **Opaque session tokens in an httpOnly cookie** | Simple to revoke (delete the row), there's nothing to verify client-side, and scripts can't read it. |
| **Hosted checkout for payments** | Card details never touch this app, so PCI scope stays with Payments.lk/Payable. |
| **The webhook confirms, and the status poll backs it up** | The webhook is authoritative in production. The poll covers localhost and slow webhooks. Confirmation is idempotent, so both can run. |
| **Google features are optional enhancements** | Without credentials, sign-in hides its button, bookings still confirm (a tutor adds a link by hand) and mail goes only to the demo inbox. Nothing breaks. |
| **Teaching content lives in the database** | Phrase lists, alphabet sheets, holidays, stage descriptions and heritage sites are read through `/api/content` and edited in the portal's Content page. The site never hard-codes them, and a lint rule stops anyone importing the seed files that fill a fresh database. |
| **Features are parked, not deleted** | The games are switched off by a flag, and their links are commented out with a `GAMES-HIDDEN` marker, so developers can bring them back. |
| **Revision counter instead of a client cache** | Every write bumps a counter and open queries refetch. It is simple and consistent, with no cache invalidation to get wrong. |

### 4.3 Technology

| Layer | Stack |
| --- | --- |
| Frontend | Next.js 16.3.8 (App Router), React 19.2, Tailwind CSS v4, lucide-react icons, `next/font` (Inter, Noto Sans Sinhala/Tamil) |
| API | Express 5 on Node 24, `helmet`, `cors`, `express-rate-limit`, `zod`, `mongodb` driver 7, `googleapis` / `google-auth-library`, `@payments-lk/node` |
| Storage | MongoDB Atlas (production), a JSON document file (local default), `mongodb-memory-server` (tests) |
| Tooling | TypeScript 5, ESLint 9 (`eslint-config-next`), Node's own test runner (`node --test`) |
| Infrastructure | Vercel, Google Cloud Run, Artifact Registry, Secret Manager, Cloud Scheduler, GitHub Actions with Workload Identity Federation, Trivy |

> **Next.js note:** this Next.js version has breaking changes compared with
> older releases. Read `node_modules/next/dist/docs/` before writing
> framework code (see `AGENTS.md`). One example: typed `LayoutProps<"/">`
> props, and `next typegen` running before `tsc`.

---

## 5. The frontend

### 5.1 Routes

**Public** (`src/app/(public)/`, shared header and footer):

| Route | Page |
| --- | --- |
| `/` | Home. **Hero:** "Tutors for Sri Lankans wherever they call home". **About us:** the process. **Why families choose Serendib:** the promise. **Register your interest:** the waitlist form. |
| `/how-it-works` | Four stages: tell us why you're learning → pick a tutor and a time → have the lesson → practise in between |
| `/tutors` | Approved tutors from `GET /users/tutors`, fetched server-side with `revalidate = 60` (no emails exposed), with their photos. A tutor listed without an email yet shows "Ask for a lesson" instead of availability. |
| `/pricing` | Single class, 5 sessions, 10 sessions (prices from `LESSON_PRICE_LKR` and `BUNDLE_SIZES`), the booking rules, and **Book your free intro call** (a request to the team, see 8.8 Inbox) |
| `/alphabet` | The Sinhala and Tamil alphabet sheets with audio; tutors can record letters here |
| `/privacy` | The original privacy text, plus a "Services we use" section |
| `/terms` | Terms and Conditions: accounts, booking and payment, lessons, conduct and safeguarding, tutors, content, liability, Sri Lankan law |
| `/refunds` | Cancellation and Refund Policy: move or cancel up to 6 hours before and keep the lesson; later or missed is used; unused lessons refundable within 30 days |
| `/games/**` | **Parked.** Every route 404s while `features.games` is false |
| `/robots.txt`, `/sitemap.xml` | Generated by `src/app/robots.ts` and `sitemap.ts` from `siteUrl` (`src/lib/site-url.ts`). The sitemap lists the public pages above plus login and signup; add new public pages to it. Each of those pages also names its own canonical address (`alternates.canonical` in its metadata; login and signup do it in their `layout.tsx`); do the same on a new one. The signed-in portal is `noindex` (its layout's metadata). |

**Portal, signed out** (`src/app/portal/`):

- `login`, `signup` (`?role=tutor` for tutors), `verify` (six-digit code),
  `forgot-password` and `reset-password`.
- These pages share `auth-card.tsx`, the original login card.

**Portal, signed in** (`src/app/portal/(app)/`, wrapped in `PortalShell`):

| Route | Page |
| --- | --- |
| `/portal` | A "Welcome back" hub, plus a role dashboard (`dashboard-student`, `-tutor` or `-admin`) with a `GlanceHeader` |
| `/portal/calendar` | Month calendar with dots for open hours, sessions and holidays; a day panel with inline booking; the Sri Lankan holidays panel; tutors' weekly hours and Google Calendar connection |
| `/portal/checkout/[id]` | Sends the student to Payments.lk, then polls the payment status on return (every 2.5s, up to 24 times) |
| `/portal/learning-hub` | Chapters grouped by stage as folders (`chapter-browser.tsx`), with materials, phrase lists and, for admins, chapter management |
| `/portal/homework` | Assign, submit and review |
| `/portal/community` | "Stories worth keeping" (story, review, idea and photo posts), a share card, kind filters, practice partners and friends |
| `/portal/messages` | Conversations |
| `/portal/content` | **Course content** (tutors and admins): phrase lists, alphabet sheets, holidays, stage descriptions |
| `/portal/profile` | Profile editor and character picker |
| `/portal/admin` | Tabs: People, Requests, Questions, Tutor hours, Tutor applications, Feedback, Moderation, Waitlist, Google, Audit log (`?tab=google` and `?tab=questions` deep-link) |

**Feedback prompt.** `feedback-prompt.tsx` sits at the top of every portal
page whenever the signed-in person owes feedback or a write-up for a lesson
that has ended.

### 5.2 Data flow

```
component ──useQuery(() => api.bookings.list(...), deps)──► Backend interface
                                                              │
                                     src/lib/api/http-backend.ts (fetch, credentials: "include")
                                                              │
                                                       Express API /api/...
writes ──useAction(...)──► http-backend ──► API ──► bumpRevision() ──► every open useQuery refetches
```

- **`src/lib/hooks.ts`:**
  - `useQuery(loader, deps)` reruns when `deps` change, or when the
    revision counter bumps. On a revision-triggered refetch it **keeps the
    old data on screen**, so writes don't blank pages, and exposes
    `refetching`.
  - `useAction` wraps a mutation with pending and error state.
  - `useTimezone()` returns the browser's IANA zone (empty during SSR, to
    keep hydration stable).
- **`src/lib/api/revision.ts`** is a tiny external store (counter plus
  listeners), read with `useSyncExternalStore`.
- **`src/lib/auth.tsx`** is the `AuthProvider` and session context. It
  calls `GET /auth/me`. A failed session check (API unreachable or rate
  limited) is **not** treated as being logged out.
- **`src/lib/api/public.ts`** holds the server-side fetches for public
  pages, such as the tutors list.
- **`src/lib/types.ts`** re-exports `shared/types.ts`.

### 5.3 Notable frontend modules

| Module | What it does |
| --- | --- |
| `src/components/alphabet/alphabet-view.tsx` | Renders the alphabet sheets. **Playback priority:** a tutor's recording, then the generated Tamil file, then the browser's speech synthesis. `RecordChip` gives signed-in tutors a record mode. Marks with no sound of their own get no audio. |
| `src/components/portal/content-editor.tsx` | The Content page's editors: phrase lists, alphabet sheets, holidays, stage descriptions |
| `src/lib/content.ts` | Pure helpers for teaching content (`audioKey`, `scriptOf`, holiday category labels). **No content**: that is fetched with `api.content` or, on public pages, `fetchContent` |
| `month-calendar.tsx`, `holidays-panel.tsx` | The original calendar. Day keys are local `yyyy-mm-dd`, never `toISOString` (which shifts days across UTC midnight). |
| `voice-recorder.tsx`, `voice-note-player.tsx` | `MediaRecorder` capture, capped at **180 seconds**; playback of private notes |
| `feedback-prompt.tsx`, `feedback-list.tsx` | The in-portal half of the feedback loop |
| `google-*-connect.tsx`, `google-button.tsx` | Google sign-in button and the Calendar/Gmail connection cards |
| `help-widget.tsx`, `src/lib/help-guide.ts` | The bottom-left **Help** button on every page: guided topics for whoever is looking (visitor, student, tutor; admins see all), a search, and **Ask us** (name, email, question → Admin → Questions). The guide is product help, not teaching content, so it lives in code. **When a flow in §2.3 changes, update its topic.** |
| `demo-inbox.tsx` | The bottom-right panel that shows every "email" in demo mode, and resets the data |
| `src/lib/features.ts` | `features = { games: false }`, the switch for parked features |

### 5.4 Frontend headers

`next.config.ts` sets:

- `X-Frame-Options: SAMEORIGIN`, `nosniff`, `strict-origin-when-cross-origin`
  and HSTS.
- `Permissions-Policy: camera=(), microphone=(self), geolocation=()`. The
  microphone is allowed for voice notes and alphabet recording.

There is deliberately **no CSP** yet. Google Identity Services and
Turnstile load external scripts, so a strict CSP needs per-request nonces.

`output: "standalone"` is used for the Docker image only. It's off when
`VERCEL` is set, because the two clash.

---

## 6. The API

### 6.1 Request pipeline (`server/src/index.ts`)

```
trust proxy (1 hop, Cloud Run)
→ helmet()
→ cors({ origin: CORS_ORIGINS allowlist, credentials: true })
→ POST /api/payments/webhook   ← raw body, mounted BEFORE json (signature covers exact bytes)
→ express.json({ limit: 256kb })  (skipped for /api/voice-notes, /api/post-images, /api/alphabet-audio,
                                   which bring their own 5mb / 3mb / 2mb parsers)
→ parseCookies → loadSession (cookie → request.user)
→ /api rate limiter
→ routers (auth has its own stricter limiter)
→ 404 → errorHandler (ApiError → JSON { error, code })
```

On boot, the API:

1. Connects to the store (Mongo if `MONGODB_URI` is set, otherwise JSON),
   and seeds an empty database.
2. Runs `ensureSuperAdmin()`.
3. Starts the reminder timer.
4. Listens. The log says which store is in use and whether demo mode is
   on.

### 6.2 Routers

The full endpoint table is in `server/README.md` → "Endpoints".

| Mount | File | Covers |
| --- | --- | --- |
| `/api/auth` | `routes/auth.ts` | Sign-up (zod-validated, optional Turnstile), verify, resend, login, Google sign-in, logout, forgot and reset password, `me` |
| `/api/users` | `routes/users.ts` | Admin user list, directory, public tutors, invite, roles, tutor status, membership, delete, profile patch, tutees and tutors, audit log |
| `/api/availability` | `routes/availability.ts` | Weekly rules and open slots |
| `/api/bookings` | `routes/bookings.ts` | Create, checkout, payment status, demo/admin pay, cancel, complete, meeting link |
| `/api/payments` | `routes/payments.ts` | `GET /config`. The webhook handler is mounted separately (above). |
| `/api/feedback`, `/api/voice-notes` | `routes/feedback.ts` | Pending items, ratings, lesson write-ups, voice notes |
| `/api/chapters` | `routes/chapters.ts` | Course chapters (admins write) |
| `/api/materials` | `routes/materials.ts` | Library, assign, file under a chapter |
| `/api/homework` | `routes/homework.ts` | Assign, submit, review |
| `/api` (progress) | `routes/progress.ts` | Lesson notes, tutor's progress view |
| `/api/posts`, `/api/post-images` | `routes/community.ts` | Posts, likes, replies, moderation, photos |
| `/api/community` | `routes/connections.ts` | Practice partners, friend requests |
| `/api/threads` | `routes/messages.ts` | Conversations and messages |
| `/api/alphabet-audio` | `routes/alphabet-audio.ts` | Public list and audio; tutors and admins upload or delete |
| `/api/content` | `routes/content.ts` | Teaching content by kind (`phrase-lists`, `alphabet`, `holidays`, `stages`, `heritage`): public reads; tutors edit phrase lists and alphabet; admins everything |
| `/api/profile-photos` | `routes/profile-photos.ts` | Tutor photos: public for listed tutors; the tutor or an admin uploads or removes |
| `/api/integrations` | `routes/integrations.ts` | Google Calendar (per tutor and system), Gmail, OAuth callback, test buttons |
| `/api/jobs` | `routes/jobs.ts` | `POST /reminders`, guarded by `X-Cron-Secret` |
| `/api/waitlist`, `/api/mail`, `/api/demo`, `/api/games` | `routes/misc.ts` | Waitlist, demo inbox, demo reset, game results |
| `/api/help` | `routes/help.ts` | Help-widget questions: anyone asks (rate-limited, Turnstile for visitors); admins list, reply (emailed), close, delete |
| `/api/health` | `index.ts` | `{ ok, demoMode }` |

### 6.3 Libraries (`server/src/lib/`)

| File | Responsibility |
| --- | --- |
| `sessions.ts` | `sl_session` cookie (30 days), `loadSession`, `requireAuth`, `requireAdmin`, `requireSelfOrAdmin` |
| `passwords.ts` | scrypt hashes stored as `scrypt$salt$hash`, constant-time compare, random tokens, six-digit codes |
| `accounts.ts` | Password links (reset 24h, invite 7 days), invites, `notifyAdmins`, `ensureSuperAdmin` |
| `domain.ts` | 60-minute slots in the tutor's timezone, 2-hour booking notice, price = `LESSON_PRICE_LKR` × duration (LKR 5,000 an hour, every tutor), bookable tutors, public tutor shape, progress, tutees |
| `time.ts` | Wall-clock time in a named timezone (never the server's, which is UTC on Cloud Run); email times in the reader's zone |
| `payments.ts` | Payments.lk client: config, LKR conversion, `checkoutFor` (reuses an open checkout), `refreshFromCheckout`, `verifyWebhook` |
| `booking-confirmation.ts` | `scheduleMeeting` (tutor's calendar, then the system calendar, then none) and idempotent `confirmBooking` |
| `feedback.ts` | Lesson end time, 14-day feedback window, who still owes what |
| `reminders.ts` | Lesson reminders (24h and 1h before), feedback reminders (at the end of class, then 24h later), the timer |
| `community.ts` | `isVetted`, friendships, `mayMessage` |
| `google.ts` | OAuth URLs and code exchange, Meet event create/delete, `sendGmail`, ID-token verification |
| `mail.ts` | `deliver()`: always records to the demo inbox, and also sends through Gmail when connected; never throws on a failed send |
| `rate-limit.ts`, `turnstile.ts`, `validate.ts`, `audit.ts`, `errors.ts`, `http.ts`, `ids.ts` | Cross-cutting helpers |

### 6.4 Storage layer (`server/src/db/`)

- **`store.ts`** is the JSON-file store and the `Collection<T>` interface:
  `find`, `findOne`, `findById`, `insertOne`, `updateOne`, `deleteOne` and
  `count`, with Mongo-style filters (`$in`, `$ne`, `$gt`, `$lt`, `$exists`).
- **`mongo-store.ts`** is the same interface over the MongoDB driver.
  - Documents keep the app's own string `id`, with a unique index on it.
    `_id` is stripped on every read.
  - Sorting takes a JavaScript comparator, so it runs in Node after the
    filter.
  - An update that sets a field to `undefined` becomes a `$unset`, and an
    empty update is never sent.
- **`database.ts`** declares the typed collections, picks the store, seeds
  the database and reseeds it.
  - The demo seed is skipped when `DEMO_MODE=false`.
  - The default chapters are written whenever the chapters collection is
    empty.

---

## 7. Data model

All ids are prefixed strings, for example `bk_37d33cf08f` or `u_nimali`.
Timestamps are ISO strings.

| Collection | Holds | Notes |
| --- | --- | --- |
| `users` | `User` | Role, verification, membership, languages, timezone, tutor profile fields, `tutorStatus`, `superAdmin`, `avatarId`, `openToPractice`, `googleId` |
| `credentials` | Password hash per user | Never leaves the server |
| `sessions` | Opaque token → user, with expiry | |
| `verificationCodes` | Six-digit email codes | |
| `resetTokens` | Single-use reset and invite links | `expiresAt` |
| `availability` | `AvailabilityRule` | Weekday plus local `HH:mm` start and end |
| `bookings` | `Booking` | Status, price, Meet link, Google event and owner, `payment` or `creditId`, `reschedules`, `lessonReminders`, `feedbackReminders`, `cancelReason` |
| `paymentEvents` | Processed webhook event ids | De-duplication |
| `lessonNotes` | Tutor write-ups | Summary, went well, work on, vocabulary, optional voice note |
| `feedback` | `SessionFeedback` | 1–5 rating, comment, optional voice note |
| `voiceNotes` | Audio (base64) and metadata | Visible only to the two people on the lesson, and admins |
| `chapters` | `CourseChapter` | Stage, order, optional link to a vocabulary list |
| `materials` | `Material` | pdf, audio, video, link or deck; language; level; `assignedTo`; `chapterId` |
| `homework` | `HomeworkItem` | assigned → submitted → reviewed, with score |
| `posts`, `replies`, `postImages` | Community content | Posts are moderated: pending, approved or rejected |
| `connections` | Friend requests | pending, accepted or declined |
| `threads`, `messages` | Conversations | `readBy` per message |
| `alphabetAudio` | Tutor recordings per language and letter key | |
| `phraseLists` | Phrase lists (`PhraseList`): stage, order, emoji, title, scene, phrases in English + both scripts + romanisations | Filled once from `server/src/seed/`; edited in Content |
| `alphabetSheets` | One sheet per language: groups, letters (sound, IPA, example), vowel signs, `draft`/`reviewed` | Same |
| `holidays` | Sri Lankan holidays by date, category and a fun fact | Same; admins add each year's dates |
| `courseStages` | The description on each learning hub stage folder | Same |
| `heritageSites` | The parked heritage game's places | Same |
| `profilePhotos` | Tutor photos (base64), keyed by user id | `User.photoId` versions the URL |
| `lessonCredits` | Free and prepaid lessons: reason, used-by booking; prepaid ones add `paidOn`, `amountLkr` (their share) and `paymentNote` | Given back if that booking is cancelled |
| `studentRequests` | Free-session requests and missed-lesson reports | pending → approved / declined, with the admin's note |
| `materialFeedback` | Ratings and comments on materials, per person | Student and tutor questions differ |
| `waitlist` | "Register your interest" entries | |
| `helpQuestions` | Questions from the Help button's **Ask us**, with admins' replies | |
| `mail` | Every outgoing message (the demo inbox) | |
| `auditLog` | Admin actions | |
| `googleAccounts` | Calendar refresh tokens per tutor, plus the `"system"` row | Never sent to the browser |
| `googleMailer` | The single Gmail sender (`"system"`) | |
| `oauthStates` | OAuth CSRF state | |
| `gameResults` | Parked games' scores | |

### Booking lifecycle

```mermaid
stateDiagram-v2
  [*] --> awaiting_payment: POST /bookings (slot held)
  awaiting_payment --> confirmed: payment.succeeded webhook<br/>or status poll<br/>or demo / admin "mark paid"
  awaiting_payment --> cancelled: checkout.expired (slot released)<br/>or cancelled by a party
  confirmed --> completed: tutor writes up the lesson<br/>or marks it complete
  confirmed --> cancelled: cancel (Google event deleted best-effort)
  completed --> [*]
  cancelled --> [*]
```

Both `awaiting_payment` and `confirmed` hold the tutor's slot.

---

## 8. Features in depth

### 8.1 Accounts and sign-in

- **Sign-up.** The person gives their name, email, password (validated by
  zod), role, languages, timezone and character. Tutors can also fill in
  an optional application: headline, bio, home town and years teaching.
  A six-digit code is emailed, and the account is verified at
  `/portal/verify`. **Any email address works** (Gmail, Yahoo, Outlook,
  iCloud…); the forms say so, and "Create your account" is a full button
  on the login card.
- **Codes that never arrive.** The code only reaches a real inbox once
  Gmail sending is connected (Administration → Google). Logging in before
  verifying takes the person to the verify page (error code
  `not_verified`), which tells them to check spam and how to reach us. An
  admin can confirm a stuck account with **Mark verified** in
  Administration → People.
- **Login.** Login answers a wrong password and an unknown email with the
  **same message**, so it can't be used to find out which emails have
  accounts.
- **Google sign-in.** The Google Identity Services ID token is verified on
  the server. With `intent: "login"` it never creates an account; an
  unknown person is sent to sign-up to choose a role first. Signing in
  with Google links to an existing account that has the same email.
- **Passwords.** Passwords are hashed with scrypt from Node's crypto
  module. Reset links last 24 hours; invite links last 7 days.
- **Sessions.** A random token goes in an httpOnly `sl_session` cookie for
  30 days. In production the cookie is `SameSite=None; Secure`. Since the
  move to serendiblearn.com the site (www.) and the API (api.) are the same
  site, so browsers that block third-party cookies (Safari, iPhones,
  private windows) keep people signed in; `None` still works and keeps any
  other origin (a Vercel preview) able to sign in.
- **Tutor approval.** Applicants stay `pending` (unlisted and unbookable),
  and admins are emailed. An admin approves or rejects under
  Administration → Tutor applications.
- **Invites.** An admin creates someone's account already verified (and
  approved, for tutors). The person gets an email to set their password.
- **Tutors listed before they have an email.** An admin can add a tutor
  with no email address. Their profile and photo appear on the public
  Tutors page straight away, but they aren't bookable and can't be
  messaged until an admin uses **Add email & invite** in Administration →
  People. That sends the invite and makes them bookable.
- **Super admin.** `SUPER_ADMIN_EMAIL` ensures the owners' account on
  every boot: it is created if missing and promoted if it exists as
  something else. An existing password is never changed. Production keeps
  only the owners' super admin and the accounts they chose to keep.

### 8.2 Tutors, availability and booking

- **Profiles.** Tutors fill in a headline, bio, home town, years teaching,
  specialties and languages. The public tutors page shows the lesson price
  (the same for everyone) and never shows emails. Tutors' own dollar rates
  are no longer used.
- **Hours.** Tutors publish weekly blocks, for example "Monday 09:00–12:00",
  in **their profile's timezone** — the API works out the real times from
  that, not from the server's clock (UTC) — and students see them in their
  own timezone. The editor warns when the tutor's device and profile
  timezones differ.
  Open slots are 60-minute hours inside those blocks. They start at least
  2 hours from now, and exclude any slot that overlaps an
  `awaiting_payment` or `confirmed` booking.
- **Booking.** A student books from the calendar's day panel: they pick
  an open hour, then give the language and a focus. This creates an
  `awaiting_payment` booking priced at `LESSON_PRICE_LKR` × duration, and the student
  goes to checkout.
- **Meeting link.** On confirmation, the API creates a Google Calendar
  event with Meet on the tutor's calendar, or else on the shared Serendib
  calendar. Google invites both people. If neither calendar is connected,
  the tutor adds a link by hand.
- **Rescheduling is free.** Either party can move a lesson to another time;
  the price, payment and Meet link stay with it, the Google event moves,
  and both are emailed. Students need 6 hours' notice and pick one of the
  tutor's open hours; tutors and admins can move it any time before it
  starts. Each move is kept on the booking ("Moved from …").
- **Cancelling** follows the published refund policy (`/refunds`, the
  notice is `STUDENT_NOTICE_HOURS` = 6). Either party can cancel, and the
  Google event is deleted on a best-effort basis. Cancelled by the tutor or
  an admin, or by the student at least 6 hours ahead, the student keeps
  the lesson: a paid one becomes a free lesson, one booked with a free
  lesson gets it back. Cancelled later by the student, it is used.
- **Refunds.** Unused paid lessons can be refunded within 30 days of
  payment. Refund the payment in the Payments.lk dashboard, then press
  **Mark refunded** under Administration → Requests → *Free lessons held*,
  which removes the free lesson and emails the student.
- **Policy pages.** `/terms` (Terms and Conditions), `/refunds`
  (Cancellation and Refund Policy) and `/privacy` share
  `components/site/legal.tsx`, are linked in the footer, and are agreed to
  at sign-up and checkout. Change the rules and the pages together.

### 8.2a Free lessons and help requests

- **Free lessons** are one-hour lessons a student books instead of paying
  ("Book with a free lesson" on the calendar and the checkout page).
- **Students ask** from **Free lessons & help** on their calendar: a free
  session (with a reason), or **Report missed lesson** on a past lesson
  (what happened, up to 30 days later).
- **Only admins decide** (the super admin included), under
  Administration → Requests. Approving grants a free lesson; declining
  needs a note. The student is emailed either way and sees the status and
  the note on their calendar.
- **Prepaid lessons** are the same one-hour credits, for lessons paid for
  outside the site (a bank transfer, or before the portal launched). An
  admin adds them under People → **Add prepaid lessons** (lessons, amount,
  date paid, note); each holds an equal share of the payment. They don't
  expire; the owners revisit them if lesson prices change. The student
  books with "Book with a prepaid lesson", and Tutor hours shows them as
  *Prepaid* with that share. Refunds follow the same 30-day rule, by bank
  transfer: the student presses **Ask for a refund**, the admins get an
  email with the payment dates, and after the transfer an admin presses
  **Mark refunded** under Requests.
- Who may do what as a student, tutor or admin is tabulated in
  `server/README.md` → "Who can do what".

### 8.2b Bundles (5 or 10 lessons, paid once)

- **Booking.** On the calendar a student chooses *5 lessons* or *10
  lessons* (or arrives with `?bundle=5` from the pricing page), presses
  **Add** on open hours with any tutors (or picks the first ones and
  presses **Repeat weekly** to fill the rest with the same days and times,
  week after week; while repeating, Add on another day makes that a weekly
  time too, and each weekly time can be removed), picks the language and what to
  work on, then **Continue to payment**. `POST /bundles` checks every hour
  is open (up to 90 days ahead), in a language the tutor teaches, and that
  no two are at the same time, then books them as ordinary bookings
  carrying `bundleId`, plus one `bundles` record with the total.
- **Paying.** `/portal/checkout/bundle/[id]`: one Payments.lk checkout for
  the total (reference = the bundle). The webhook, or the page's check on
  return, confirms every lesson (each carries its share of the payment, so
  Tutor hours and refunds work per lesson), with **one receipt** for the
  student and **one note per tutor**.
- **Unpaid, a bundle is one unit.** Its lessons can't be paid for one by
  one; cancelling one releases the bundle; the reminders job releases it
  30 minutes after booking with no checkout, or once the checkout runs out.
- **Paid, each lesson is ordinary:** moved, cancelled (6-hour rule, kept
  as a free lesson), refunded per lesson within 30 days, reminded and
  reported like any other.
- `lib/bundles.ts`, `routes/bundles.ts`, `components/portal/bundle-picker.tsx`.

### 8.3 Payments (Payments.lk)

```mermaid
sequenceDiagram
  participant S as Student (browser)
  participant API as API
  participant P as Payments.lk / Payable
  S->>API: POST /bookings/:id/checkout
  API->>P: create hosted checkout (LKR cents, reference = booking)
  P-->>API: checkout { id, url, expiresAt (30 min) }
  API-->>S: url
  S->>P: pay on hosted page (card + 3-D Secure)
  P->>API: POST /api/payments/webhook (signed)
  API->>API: verify signature, de-dup event, check amount → confirmBooking()
  P-->>S: redirect back to /portal/checkout/:id
  loop every 2.5s, up to 24×
    S->>API: GET /bookings/:id/payment
    API->>P: read checkout back (if not yet confirmed)
    API-->>S: booking (confirmed)
  end
```

- **Mode.** The key decides it: `sk_test_…` takes sandbox payments on
  Payable's sandbox, and `sk_live_…` takes real ones. Without a key, a
  **demo checkout** confirms bookings without charging.
- **Currency.** Every lesson costs `LESSON_PRICE_LKR` rupees an hour
  (default 5,000), whoever the tutor, while the pricing model is decided.
  The booking keeps its price (`priceLkr`); checkouts charge it. `USD_TO_LKR`
  (default 300) only shows a rough dollar figure at checkout.
- **Checkout reuse.** An open checkout with more than a minute left is
  reused rather than a new one being created.
- **Webhook.** The webhook is verified against the raw body with
  `PAYMENTS_LK_WEBHOOK_SECRET` (with a five-minute replay window), and
  each event id is processed once (`paymentEvents`).
  - `payment.succeeded` confirms the booking, but only if the amount
    matches what was asked.
  - `payment.failed` records the decline reason.
  - `checkout.expired` cancels the booking, releases the slot and emails
    the student.
- **Unpaid bookings.** The reminders job (every 5 minutes) also releases
  any booking left unpaid: 30 minutes after booking if the checkout was
  never opened, or once its checkout has run out (`lib/unpaid-bookings.ts`).
  It checks the checkout first, so a payment whose webhook went missing is
  confirmed, never released.
  - A bad signature returns 400. If payments aren't configured, the
    endpoint returns 404.
- **Confirmation** (`confirmBooking`) is idempotent. It:
  - sets `confirmed` and `paidAt`;
  - creates the Meet link;
  - activates the student's membership;
  - emails a receipt (amount, card's last four digits, Meet link) and a
    tutor notice.
- **Admin "mark paid".** Once a key is set, students can't use the instant
  `/pay` endpoint. Admins keep it to record a payment taken some other
  way.
- **Status (October 2026):** production runs the **sandbox**. A test-card
  payment and a signed webhook were verified end to end. Going live only
  means swapping in the live key and the live webhook secret after
  Payments.lk approves the account.

### 8.4 Learning hub: chapters and materials

- **Chapters.** A fresh database starts with these stages:
  - **Foundation:** alphabet, Say hello, Who's who, Calling grandma.
  - **Survival Sri Lanka:** Arriving, Finding your driver, Tuk tuk
    adventure, At the shop, Ordering food, Finding the bathroom, Weather
    chat, Meeting relatives.
  - **Building & fluency:** Holding a conversation, Telling your own
    story.
  - **Worksheets & printables.**

  Admins can rename, reorder, add and remove chapters, and link each to a
  phrase list (Learning hub → Manage chapters). Deleting a chapter unfiles
  its materials rather than deleting them. Survival chapters link to their
  phrase lists, so no chapter is ever empty. The stage folders' text and
  the phrase lists come from the database (see 8.10).
- **Materials.** A material is a pdf, audio, video, link or deck, with a
  language (Sinhala, Tamil or both) and a level. Its owner files it under
  a chapter and assigns it to students.
- **Homework.** A tutor sets a title, brief and due date. The student
  submits a note, and the tutor reviews it with feedback and a score.
- **Progress.** A tutor sees, for each student: lessons completed and
  upcoming, homework outstanding, average score, last lesson and chapters
  practised.

### 8.5 The feedback loop

**Switched off (November 2026).** The owners decided against asking after
every lesson: the after-lesson banner (`features.lessonFeedback`, search
`FEEDBACK-HIDDEN`) and its reminder emails (`FEEDBACK_REMINDERS_ON` in
`lib/reminders.ts`) are off, for students and tutors alike. Instead, the
calendar has a small **Questions or concerns?** form for students and
tutors; it lands in Administration → **Inbox** as feedback, and the team
replies by email. Tutor hours no longer need a write-up to count (8.8).

**Feedback is for the team only.** Students never see what their tutor
wrote about them, and tutors never see students' ratings (of lessons or of
their materials): `GET /feedback`, the materials ratings endpoints and
students' `GET /lesson-notes` are admin-only, the tutor and student
dashboards and the learning hub no longer show them, and the emails that
used to tell the other side go to the admins instead. Admins read it all
under Lesson ratings.
Everything below still works and is tested, for when it is switched back
on.

1. Once a lesson's end time passes, `GET /feedback/pending` lists it for
   both sides, and **each side is asked different things**:
   - **Student:** a rating (1–5), the pace (too slow / about right / too
     fast), how helpful the materials were, what to work on next, a
     comment and an optional voice note.
   - **Tutor:** a write-up (what was covered, what went well, what to work
     on, new words, optional voice note), plus where the student stands
     (needs support / on track / ahead, which the student sees), how
     engaged they were (1–5, for the tutor and the team only) and the
     materials used, which land in the student's learning hub. Writing it
     up also marks the booking `completed`.
2. The portal shows `feedback-prompt.tsx` on every page until it is done.
3. **Email reminders** go out at the end of class and once more 24 hours
   later, only for what's still missing, within a 14-day window. They are
   recorded on the booking, so none is sent twice.
4. **Voice notes:**
   - **Upload:** base64 JSON with a 5 MB limit, up to 3 minutes long.
   - **Who can hear them:** only the two people on the lesson, and admins.
   - **Who can attach them:** only the author, to their own feedback or
     write-up.
5. Admins see all lesson ratings and write-ups under Administration → Lesson ratings.
6. **Materials feedback.** Every material card has "Rate this" for
   students (how helpful it was, whether the level was right) and tutors
   (how well it works in a lesson, a suggested improvement — tutors rate
   the "Shared library" in their hub). One entry per person, editable.
   Only admins see the ratings (no longer the material's owner), and the
   Rate this button is switched off with after-lesson feedback.

Before the lesson, **lesson reminders** go to both people 24 hours ahead
and 1 hour ahead, with the Meet link and a link to the calendar.

### 8.6 Alphabet sheet

- **Content.** `/alphabet` shows both scripts, read from the database
  through `/api/content/alphabet` (refreshed every minute). Each letter has
  a romanisation, a sound hint, IPA and an example word. Tutors edit the
  sheets under Content → Alphabet sheets. Until one marks a sheet
  *checked*, the page says it was drafted with AI for tutor review.
- **Tamil audio.** Tamil plays generated files in
  `public/audio/alphabet/tamil/` (83 files). They were made by
  `node scripts/generate-alphabet-audio.mjs` using Google Cloud
  Text-to-Speech, voice `ta-IN-Wavenet-A`. The script reads the Tamil
  sheet from the API (`API_URL`), so rerun it after letters change.
- **Sinhala audio.** Google has **no Sinhala voice**. Sinhala audio comes
  from tutors recording each letter on the page (signed in → "Record
  pronunciations"). Recordings are served by `/api/alphabet-audio`, and a
  tutor's recording also replaces the generated Tamil file.
- **Fallback.** When there's no file, the browser's speech synthesis is
  used if it has a voice for the language.

### 8.7 Community

- **Vetted only.** Everyone listed is verified, and is a paying student,
  an approved tutor or the team.
- **Posts.** "Stories worth keeping" posts come in four kinds: story,
  review, idea and photo. A post can carry an uploaded photo (3 MB limit).
  New posts are **moderated** (pending → approved or rejected, with a
  note). There are likes and replies.
- **Practice partners.** The directory lists vetted members who haven't
  opted out (`openToPractice: false`), filtered by language. It never
  shows contact details.
- **Friend requests.** A request can be accepted, declined (quietly),
  cancelled or removed. Asking someone who has already asked you accepts
  their request.
- **Messaging.** Students can message each other only while they are
  friends. Anything involving a tutor or admin is open. Conversations
  never expose email addresses.

### 8.8 Admin area

| Tab | Purpose |
| --- | --- |
| People | Every account, with search, filters and sorting (needs attention first by default): change roles and membership, delete accounts (not super admins), invite someone, edit profiles, **Mark verified** for a code that never arrived |
| Requests | Free-session requests and missed-lesson reports: approve (grants a free lesson) or decline with a note |
| Inbox | Everything people send the team, filtered by kind: **questions** from the Help button's Ask us, **feedback** from the calendar's Questions or concerns?, and **free intro call** requests from the pricing page (with a WhatsApp link and good times). Reply (emailed, with their message; follow-ups allowed), mark answered without email, or delete. Open ones count towards the Admin badge |
| Tutor hours | Month by month, each tutor's lessons taught, **verified** hours (taught and not reported missed: what pay is worked out from), lessons to come, card payments and free lessons, with a CSV download. Admins only |
| Tutor applications | Approve or reject pending tutors |
| Lesson ratings | Ratings and write-ups from when the portal asked after every lesson (switched off; see 8.5) |
| Moderation | Approve or reject community posts |
| Waitlist | "Register your interest" entries |
| Google | Connect the shared Serendib calendar and the Gmail sender, with **test buttons** for each. The admin dashboard warns while either is missing. |
| Audit log | Role and membership changes, deletions and moderation decisions |

### 8.9 Demo mode

When `DEMO_MODE` is anything other than `false`:

- Seeded accounts exist, all with the password `serendib` (see
  `README.md`).
- The **Demo Inbox** shows every email.
- `POST /demo/reset` restores the seed.

Production runs with `DEMO_MODE=false`, which closes the inbox and the
reset endpoint, and never seeds the database.

---

### 8.10 Course content (all from the database)

Nothing a tutor teaches from is written into the code. It is all in the
database, and every screen reads it through one API:

| Content | Shown on | Edited by (Content page) |
| --- | --- | --- |
| **Phrase lists** (8 Survival Sri Lanka lists to start) | Learning hub chapters; the parked language game | Tutors and admins; admins add and remove lists |
| **Alphabet sheets** (Sinhala, Tamil) | `/alphabet`; learning hub Alphabet folder | Tutors and admins |
| **Holidays** | Portal calendar dots and the holidays panel | Admins |
| **Course stage descriptions** | Learning hub stage folders | Admins |
| **Course chapters** | Learning hub; suggestions in the booking form | Admins (Learning hub → Manage chapters) |
| **Heritage sites** | The parked heritage game | Admins, through the API |
| **Materials, homework, write-ups** | Learning hub, homework, lesson notes | Their tutors |

- **The API.** `GET /api/content/:kind` and `/:kind/:id` are public.
  `PUT` creates (admins) or changes (its editors) an item. `DELETE` is for
  admins. Every change is in the audit log, with who made it.
- **First start.** A fresh database fills each empty collection once from
  `server/src/seed/` (production filled itself on its first deploy with
  this code). After that, edit in the portal, not the seed files.
- **Guard.** An ESLint rule makes it an error for any file under `src/` to
  import seed data or server code, so content can't creep back into the
  site's code.
- **Not content.** Marketing copy (home, how it works, privacy), the
  character avatars and their words, and the demo seed stay in code.

## 9. Integrations

| Service | Used for | Turned on by | Without it |
| --- | --- | --- | --- |
| **Google Sign-In** | "Continue with Google" | `GOOGLE_CLIENT_ID` (API) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (site) | The button is hidden |
| **Google Calendar and Meet** | A real event and Meet link per booking | `GOOGLE_CLIENT_SECRET`, plus a tutor connecting their calendar, or an admin connecting the shared Serendib calendar | No link; the tutor adds one by hand |
| **Gmail** | Real email (codes, receipts, reminders, invites) | An admin connecting the sender under Admin → Google | Mail only goes to the demo inbox |
| **Payments.lk** | Card payments | `PAYMENTS_LK_SECRET_KEY` and `PAYMENTS_LK_WEBHOOK_SECRET` | Demo checkout |
| **Cloudflare Turnstile** | CAPTCHA on sign-up and the waitlist | `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | No CAPTCHA |
| **Google Cloud Text-to-Speech** | Generating the Tamil alphabet audio (offline script) | Run by hand with Google Cloud credentials | Speech synthesis fallback |
| **Cloud Scheduler** | Runs reminders every 5 minutes | `CRON_SECRET` and the scheduler job | Reminders only run while an instance is awake |

**Google OAuth scopes:** `calendar.events.owned`, `gmail.send` and
`userinfo.email`, plus `openid`, `email` and `profile` for sign-in. The
first two are sensitive scopes. Until the consent screen is published and
verified, Google shows an "unverified app" warning and caps use at 100 test
users.

Refresh tokens are stored server-side only, in `googleAccounts` and
`googleMailer`. Disconnecting, or deleting the account, deletes the token and
revokes it at Google, unless another connection still uses that Google account
(`lib/google-connections.ts`).

---

## 10. Security and privacy

- **Transport and headers.** The API sends `helmet()` defaults (CSP,
  framing, nosniff, HSTS). The site sends its own headers (§5.4).
- **CORS and CSRF.** `CORS_ORIGINS` is an exact allowlist, never a
  wildcard, with credentials. Every write is JSON, which forces a
  preflight that a foreign origin fails. There is no separate CSRF token,
  so keep both rules.
- **Rate limits.** 1,500 requests per 15 minutes on `/api`, and 20
  credential attempts per 15 minutes on `/api/auth`. `GET /auth/me` and
  logout don't count toward the auth limit. Limits key off the real
  client IP (`trust proxy` set to 1).
- **Authorization.** Every route checks `requireAuth`, `requireAdmin` or
  `requireSelfOrAdmin`. Writes also check ownership:
  - only the tutor who set homework can mark it;
  - only the owner of a material can assign it;
  - only a party to a booking can cancel it.
- **Input.** zod validates auth and profile bodies. Every value is coerced
  with `String()` or `Number()` before it reaches a filter, which blocks
  NoSQL operator injection.
- **Secrets.** In production, secrets live in Google Secret Manager,
  never in the repo or GitHub. The CI secret scan (Trivy) fails on
  committed secrets. Keys are pasted into Secret Manager with
  `pbpaste | tr -d '[:space:]' | gcloud secrets versions add …`, which
  keeps them out of shell history and chat.
- **Payments.** Card data never touches this app. Webhooks are
  signature-verified, protected against replay and de-duplicated, and
  amounts are checked.
- **Privacy by design:**
  - Members only ever see other members' public profiles (no emails).
  - Voice notes are private to the lesson's two people.
  - Practice-partner listing is opt-out.
  - The privacy page lists the outside services used.
- **Audit.** Admin actions are logged to `auditLog`.
- **Not done yet:** request logging with actor and IP, a strict frontend
  CSP, and documented secret rotation.

---

## 11. Infrastructure and deployment

| Piece | Where | Deployed by |
| --- | --- | --- |
| Site | **Vercel** (Next.js native builds; a preview URL for every PR) | Vercel's GitHub integration, on every push to `main` |
| API | **Google Cloud Run** `serendib-api` (scales to zero, public) | `.github/workflows/deploy-backend.yml`, after CI passes on `main` |
| Images | Artifact Registry repo `serendib` | Same workflow |
| Database | **MongoDB Atlas** (M0), database `serendib_learn` | — |
| Secrets | **Secret Manager**: `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `CRON_SECRET`, `PAYMENTS_LK_SECRET_KEY`, `PAYMENTS_LK_WEBHOOK_SECRET` | Referenced as `:latest` in the deploy |
| Jobs | **Cloud Scheduler** runs `serendib-reminders` every 5 minutes (`POST /api/jobs/reminders`) | One-time setup |
| Auth from CI to GCP | Workload Identity Federation (no stored keys) | One-time setup |

### CI/CD pipeline

```mermaid
flowchart LR
  push["git push main"] --> ci["ci.yml"]
  ci --> fe["Frontend: lint · typecheck · build"]
  ci --> be["API: typecheck · node --test"]
  ci --> dk["Docker: build both images · Trivy CRITICAL/HIGH gate"]
  ci --> ss["Secret scan (Trivy)"]
  fe & be & dk & ss --> ok{"all green?"}
  ok -- yes --> deploy["deploy-backend.yml → build API image → Cloud Run"]
  push --> vercel["Vercel builds and deploys the site"]
```

**Deploy environment.**

- **Environment variables:** `DEMO_MODE=false`, `COOKIE_SAMESITE=none`,
  `COOKIE_SECURE=true`, `CORS_ORIGINS=$APP_URL`,
  `GOOGLE_REDIRECT_URI=$API_URL/api/integrations/google/callback` and
  `MONGODB_DB_NAME`.
- **GitHub variables:** `APP_URL` and `API_URL`, with **no trailing
  slash**. A trailing slash silently breaks CORS.

**Runtime identity.** Both the deployer service account and the runtime
(default Compute) service account need `secretAccessor` on every secret.

**Docker.** The root `Dockerfile` builds the site and `server/Dockerfile`
builds the API.

- Both build from the repo root, because both need `shared/`.
- Both remove npm's bundled CLI after the build, to clear vendored CVEs.
- `docker compose up --build` runs Mongo, the API and the site together
  for local use. It is not how production is deployed.

Full one-time setup is in `DEPLOYMENT.md`, sections 1–10, with a go-live
checklist.

---

## 12. Configuration reference

**API** (`server/.env`; in production, Cloud Run environment variables and
secrets):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | 4000 | Listen port |
| `CORS_ORIGINS` | localhost:3000, 3001 | Allowed credentialed origins |
| `MONGODB_URI` / `MONGODB_DB_NAME` | empty / `serendib_learn` | Mongo connection (empty uses the JSON store) |
| `DATA_FILE` | `server/data/db.json` | JSON store location |
| `COOKIE_SAMESITE` / `COOKIE_SECURE` | `lax` / `false` | Session cookie flags |
| `DEMO_MODE` | on | `false` disables the seed, demo inbox and reset |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` | empty | Google sign-in, Calendar and Gmail |
| `APP_URL` | localhost:3000 | Links in emails; the redirect after OAuth |
| `TURNSTILE_SECRET_KEY` | empty | CAPTCHA |
| `PAYMENTS_LK_SECRET_KEY` / `PAYMENTS_LK_WEBHOOK_SECRET` | empty | Payments (empty means the demo checkout) |
| `LESSON_PRICE_LKR` | 5000 | What an hour-long lesson costs, in rupees (every tutor) |
| `USD_TO_LKR` | 300 | Rupees per dollar: the rough dollar figure at checkout |
| `REMINDER_INTERVAL_MS` | 60000 on Cloud Run, off elsewhere | In-process reminder timer (0 turns it off). Off locally so a laptop on the production database never emails real people |
| `CRON_SECRET` | empty | Enables `POST /api/jobs/reminders` |
| `SUPER_ADMIN_EMAIL` / `_NAME` / `_PASSWORD` | empty | Owners' account bootstrap |
| `RATE_LIMIT_SCALE` | 1 | Tests only |

**Site** (`.env.local`; in production, Vercel environment variables, baked
in at build time):

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Where the API is (default localhost:4000) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | The same client id as the API's |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | CAPTCHA site key |
| `NEXT_PUBLIC_SITE_URL` | Absolute URLs for share images (default `https://www.serendiblearn.com`) |

---

## 13. Testing and quality gates

| Gate | Command | Runs in CI |
| --- | --- | --- |
| Lint | `npm run lint` | ✓ |
| Typecheck (site) | `npm run typecheck` (`next typegen && tsc --noEmit`) | ✓ |
| Build (site) | `npm run build` | ✓ |
| Typecheck (API) | `npm --prefix server run typecheck` | ✓ |
| Tests (API) | `npm --prefix server test` | ✓ |
| Image vulnerabilities | Trivy on both images, failing on fixable CRITICAL/HIGH | ✓ |
| Secret scan | Trivy filesystem scan | ✓ |

**How the API tests work.**

- The tests use Node's own runner and an in-memory MongoDB, over real
  HTTP. There are 13 test files.
- `startTestServer(env)` boots the real app with per-file environment
  variables.
- Payments run the real SDK against `test-support/fake-payments-lk.ts`.

**What's covered.**

- Accounts: sign-up, verify and login; password reset and invites; tutor
  approval; the super admin.
- Bookings, and Payments.lk: pricing, checkout reuse, forged and replayed
  signatures, wrong amounts, expiry.
- Feedback and reminders, and voice-note privacy.
- Chapters, connections and messaging, alphabet audio.
- Free lessons, prepaid lessons and their refund requests.
- Google connections: consent scopes, disconnecting and revoking, and
  deleting an account's token.
- Rate limits, and the Mongo store's handling of `undefined` updates.

**Not covered yet.**

- Materials beyond chapters, homework and posts.
- Calls to Google's own APIs (creating Calendar events, sending Gmail).
- All frontend behaviour, which is checked by hand in a browser.

Before pushing, run the four commands in `DEPLOYMENT.md` → "Local testing".

---

## 14. Operations runbook

| Task | How |
| --- | --- |
| Deploy | Push to `main`. CI runs, then the API deploys and Vercel builds the site. |
| Check API health | `GET /api/health` |
| Check payments | `GET /api/payments/config` returns `{ enabled, mode, usdToLkr }` |
| Go live with payments | After Payments.lk approval, add the `sk_live_…` key and the live webhook's `whsec_…` as new secret versions (`pbpaste` method), disable the old versions, and redeploy. No code changes. |
| Rotate a secret | `gcloud secrets versions add <NAME> --data-file=-`, disable the old version, redeploy |
| Change the lesson price | Add `LESSON_PRICE_LKR=<rupees>` to `deploy-backend.yml`'s `env_vars` |
| Create or restore the owners' admin | `SUPER_ADMIN_EMAIL` on deploy, or `npm --prefix server run create-admin -- --email … --name "…"` |
| Bring on a tutor | They apply at `/portal/signup?role=tutor` and you approve them, or you invite them from Admin → People |
| Connect Google | Publish the OAuth consent screen, then in Admin → Google connect the Serendib calendar and Gmail and press the test buttons |
| Webhook logs | Cloud Run logs for `/api/payments/webhook`: 200 is fine, 400 is a bad signature, 404 means payments aren't configured |
| Reminder job | Cloud Scheduler `serendib-reminders`. Without the header the endpoint returns 403. |
| Reseed (local only) | `npm --prefix server run seed` |
| Back up the production database | Export the collections to JSON (an earlier backup is in `server/data/backups/`, which is gitignored) |
| Update holidays | Portal → Content → Holidays: add next year's dates once gazetted (Poya and Muslim dates shift every year) |
| Edit phrase lists or the alphabet | Portal → Content (tutors or admins); link a list to a chapter in Learning hub → Manage chapters |
| Regenerate Tamil audio | `API_URL=https://… node scripts/generate-alphabet-audio.mjs` (needs Google Cloud TTS; reads the Tamil sheet from the API) |

**Common problems.**

- **Every API call fails from the site, and the API answers 503 "The
  service you requested is not available yet":** check the Cloud Run logs.
  "billing is disabled for this project" means the Google Cloud billing
  account is closed or unlinked (as on 26 Nov 2026, when it closed): reopen
  it or link one under Billing in the Cloud Console. Nothing else is needed;
  the next request starts an instance.
- **Every API call fails from the site:** a trailing slash in
  `APP_URL`, or a missing `CORS_ORIGINS` entry.
- **Search Console "Page with redirect":** expected for
  `http://`, `serendiblearn.com` (no www) and `http://www.`, which all
  redirect to `https://www.serendiblearn.com`. **"Not found (404)"** is
  usually the parked `/games`. Neither needs fixing.
- **"Permission denied on secret" on deploy:** the runtime service
  account is missing `secretAccessor`.
- **Vercel `.nft.json` error:** `output: "standalone"` is leaking into
  the Vercel build.
- **CI skipped the deploy:** usually the Trivy gate. Update the flagged
  dependency.
- **People signed out while busy:** the auth limiter counting `GET /me`.
  This is fixed, so keep it excluded.

---

## 15. Parked, demo-shaped and next steps

**Parked, not deleted.**

- The two learning games are switched off: Survival Sri Lanka phrase
  missions (`/games/languages`) and Explore Heritage (`/games/heritage`).
- To bring them back, set `features.games = true` and uncomment every
  `GAMES-HIDDEN` block.
- **Messages** (direct messages between students, tutors and practice
  partners) are switched off: lessons are arranged on WhatsApp. The page,
  API and data are intact; set `features.messages = true` and check every
  `MESSAGES-HIDDEN` spot (nav, unread badge, dashboard link, community
  friends' button) to bring them back.

**Demo-shaped.**

- The alphabet sheets start as AI first drafts (status *draft*). Tutors
  correct them in Content and mark them *checked*. The character words are
  AI drafts too, in code.
- The seeded tutors (Nimali, Arjun and Dilani) are placeholders that exist
  only in demo mode.

**Before launch: the owners' checklist (October 2026).** The step-by-step,
tick-box version is the owners' local `OWNER-CHECKLIST.md` (not in git).
The code is ready; these need the owners. The *blocking* items stop real users from
signing up, paying or getting lesson links.

1. ~~**Email.**~~ **Done 28 Oct 2026:** the Gmail sender
   (serendib.learn@gmail.com) is connected and the test email arrived.
   The test button appears once a connection exists.
2. **Google consent screen.** Published 29 Oct 2026. **Branding verified
   and published, and the sensitive scopes submitted for verification on
   3 Nov 2026.** Google's audit (5 Nov) and request for a new demo video
   (6 Nov) were answered: the app moved from `calendar.events` to the
   narrower `calendar.events.owned` (Console updated, working in production
   since 5 Nov), the privacy policy was expanded, and a new demo video
   (Unlisted on YouTube, all four consent flows) and a reviewer login were
   prepared on 7 Nov. Waiting on Google; the owners' local
   `GOOGLE-VERIFICATION.md` has the details. Until Google approves, connecting Calendar or Gmail shows the
   "unverified app" screen (Advanced → Go to Serendib Learn); sign-in with
   Google is unaffected. Forward Google's emails to the developer.
3. ~~**Meet links.**~~ **Done 28 Oct 2026:** the shared Serendib calendar
   is connected, so every booking gets a Meet link. Tutors can also
   connect their own under Calendar → My hours.
4. **Payments.** **Live since 2 Nov 2026:** the account is approved, the
   `sk_live_…` key and the live webhook's `whsec_…` secret are stored
   (DEPLOYMENT §7), the API reports `mode: live`, and a dashboard test
   event to the live webhook was accepted. Still to do:
   - One real payment end to end, then cancel it in good time, refund it
     in the Payments.lk dashboard and press **Mark refunded**.
   - ~~Point the live webhook at the new API.~~ Done 3 Nov 2026: it is
     `https://api.serendiblearn.com/api/payments/webhook` (test event 200).
   - Ask Payments.lk to accept **overseas phone numbers and postcodes**.
     Their hosted checkout page takes only Sri Lankan ones; the API sends
     just the name and email, and their SDK has no country option, so it
     cannot be fixed on our side.
5. ~~**Terms and refunds.**~~ **Done 2 Nov 2026:** `/terms` and
   `/refunds` are live (6 hours' notice to move or cancel and keep the
   lesson; unused lessons refundable within 30 days), linked in the
   footer, sign-up and checkout. Worth a lawyer's read before launch.
   **Pricing is agreed** (LKR 5,000 a lesson; LKR 8,000 for two people
   together; the owners' local `PRICING-MODEL.md`). The site charges LKR
   5,000 a lesson for every tutor (`LESSON_PRICE_LKR`); pair lessons are not
   built yet.
6. **Tutors.**
   - Send the four listed tutors' emails, so you can **Add email &
     invite**.
   - Send Zeynab's and Amani's details.
   - Each tutor checks their timezone, sets weekly hours and (optionally)
     connects Google Calendar.
7. **Content.**
   - Tutors check both alphabet sheets and mark them *checked*.
   - Tutors record the Sinhala alphabet.
   - Review the phrase lists.
   - **Add 2027 holidays before January** (the starting list covers
     2026).
8. ~~**Domain.**~~ **Done 3 Nov 2026:** the site is
   `https://www.serendiblearn.com` (the bare domain redirects to it) and the
   API `https://api.serendiblearn.com` (Cloud Run domain mapping, verified
   in Search Console). `APP_URL`, `API_URL`, `CORS_ORIGINS`, the Vercel
   variables, the OAuth origins and redirect, the authorised domains and the
   Payments.lk webhook all use it; `CORS_ORIGINS` allows only
   serendiblearn.com and www; the old `vercel.app` address redirects to www.
   Every link in emails comes from `APP_URL`
   (`https://www.serendiblearn.com`). The old `run.app` API address still
   answers but nothing uses it.
9. **Accounts.** Use **Mark verified** for the gmail.com student stuck
   since before Gmail was connected. Then tell the waitlist you are open.
10. **Safety nets (recommended).**
    - Atlas M0 has no automatic backups: export the database regularly or
      move to a paid tier.
    - Add an uptime check on `/api/health`.
    - Optionally switch on Turnstile CAPTCHA for sign-ups.

Later: frontend tests, a strict CSP and request logging.

**Known issues (found November 2026, not fixed yet).**

- **Events left behind after a tutor disconnects.** Disconnecting deletes
  the tutor's token, so a lesson already on their calendar can no longer be
  moved or cancelled there: cancelling leaves the event and its Meet link,
  and moving leaves it at the old time while the emails give the new one.
  The disconnect dialog doesn't warn about it, and the privacy policy's
  "events stay until the lesson is cancelled" is not true in that case.
  Matters once tutors connect their own calendars.
- **A rare duplicate on card payments.** `confirmBooking`
  (`lib/booking-confirmation.ts`) checks the status and then writes, so the
  Payments.lk webhook and the browser's status check arriving at the same
  moment could both confirm a booking: two Calendar events and two
  receipts. Found by reading the code; never seen.
- **Overseas phone numbers** at the Payments.lk checkout (item 4 above).

---

## 16. Repository map

```
.
├── AGENTS.md / CLAUDE.md        Where-to-look table for AI assistants and newcomers
├── HANDBOOK.md                  This document
├── README.md                    Run it locally, demo accounts, overview
├── DEPLOYMENT.md                Production setup and go-live checklist
├── Dockerfile                   Site image (self-hosting / compose)
├── docker-compose.yml           Mongo + API + site, one command
├── next.config.ts               Headers, standalone output
├── branding/                    Brand guide, palette, logos, brand-tokens.txt
├── docs/                        Source content: vocabulary cards, website review tracker
├── public/                      Brand images, app icons, audio/alphabet/tamil/*.mp3
├── scripts/
│   └── generate-alphabet-audio.mjs   Google TTS → Tamil letter audio (reads the sheet from the API)
├── shared/                      The contract between site and API
│   ├── types.ts                 Every domain type
│   ├── seed.ts                  Demo data (demo mode only)
│   ├── curriculum.ts            Default course chapters
│   ├── avatars.ts               Character ids and their words
│   └── tutors.ts                Placeholder tutor profiles
├── src/                         Next.js app
│   ├── app/
│   │   ├── (public)/            Home, how-it-works, tutors, alphabet, privacy, games (parked)
│   │   ├── portal/              login, signup, verify, forgot/reset password
│   │   │   └── (app)/           Signed-in portal: home, calendar, checkout, learning hub,
│   │   │                        homework, community, messages, content, profile, admin
│   │   ├── globals.css          Theme tokens and base styles
│   │   ├── layout.tsx           Fonts, metadata, AuthProvider, DemoInbox
│   │   └── manifest.ts          Installable app manifest
│   ├── components/
│   │   ├── site/                Header, footer, logo, Araliya flower, demo inbox
│   │   ├── portal/              Shell, nav, dashboards, calendar, booking, feedback, Google connect…
│   │   ├── alphabet/            Alphabet sheet with audio and recording
│   │   ├── home/                Waitlist form, phrase cards
│   │   ├── games/               Parked game components
│   │   └── ui/                  Button, Card, Field, Modal, characters, primitives
│   └── lib/                     api/ (Backend + HTTP client + revision), auth, hooks, features, format,
│                                content.ts (helpers only — content comes from the API)
└── server/                      Express API
    ├── Dockerfile
    └── src/
        ├── index.ts             Middleware order and router mounting
        ├── config.ts            Every environment variable, documented
        ├── db/                  store.ts (JSON), mongo-store.ts, database.ts
        ├── lib/                 sessions, passwords, accounts, domain, payments,
        │                        booking-confirmation, feedback, reminders, community,
        │                        google, mail, rate-limit, turnstile, validate, audit…
        ├── routes/              One file per area (+ *.test.ts), content.ts for teaching content
        ├── seed/                Teaching content a fresh database starts with (phrase lists,
        │                        alphabet, holidays, stages, heritage) — never imported by the site
        ├── scripts/             create-admin.ts, reseed.ts
        └── test-support/        harness, account helpers, fake Payments.lk
```

---

## 17. Glossary

| Term | Meaning |
| --- | --- |
| **Araliya** | Frangipani; the five-petal flower in the logo |
| **Poya** | The full-moon public holiday in Sri Lanka, marked in the calendar |
| **Vetted member** | A verified account that is a paying student, an approved tutor or an admin |
| **System calendar** | The shared Serendib Google calendar that makes Meet links for tutors who haven't connected their own |
| **Demo checkout** | Instant, free confirmation used when no Payments.lk key is set |
| **Sandbox** | Payments.lk test mode (`sk_test_`), running on Payable's sandbox; no money moves |
| **Write-up** | A tutor's lesson note: summary, what went well, what to work on, vocabulary |
| **Survival Sri Lanka** | The eight practical chapters (Arriving → Meeting relatives) |
| **GAMES-HIDDEN** | The marker on every commented-out game link |
| **Revision** | The frontend counter that triggers refetches after writes |
