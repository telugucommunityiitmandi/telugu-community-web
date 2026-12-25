<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AGENTS.md — Telugu Community · IIT Mandi (Phase 1: Frontend)

## 1. Project Overview & Strict Guardrails
- **Purpose:** Public-facing, student-run website for the Telugu cultural community at IIT Mandi (Kamand, Himachal Pradesh).
- **Phase 1 Scope:** Frontend ONLY, backed by a clean mock data layer (`src/lib/mock-data.ts` accessed through `src/lib/data.ts`) so Phase 2 can swap in Neon Postgres + Drizzle ORM + Better Auth without rewriting UI components.
- **Zero-Cost & Low-Maintenance Rules:**
  - NO 3D/WebGL, NO video backgrounds, NO heavy third-party UI libraries (no MUI/Chakra). Use Tailwind CSS + `lucide-react` + `lenis`.
  - NO payment gateways, NO payment screenshot uploads. Paid events simply link out to an external Google Form URL (`registrationUrl`) with a short `feeText` label (e.g., `"₹150 via Google Form"` or `"Free"`).
  - NO Sign In / Login button in the top navigation bar. The entire public site is open to incoming freshers, parents, and alumni. Place only a quiet `Admin` link in the footer pointing to `/admin`.
  - Keep the community name (`"Telugu Community"`) and all external links centralized in `src/config/site.ts` so future batches can rename or update links in one place.

## 2. Exact Design System (Do Not Deviate)

### Color Palette (CSS Variables in `src/app/globals.css`)
Support light mode by default and automatic dark mode via `prefers-color-scheme: dark` (plus `[data-theme="dark"]` / `[data-theme="light"]` override support):

- **Light (`:root`)**
  - `--bg: #FAF6F0` (Warm Ivory / Parchment background)
  - `--sf: #F2EAE0` (Soft Sand surface cards)
  - `--ac: #A83226` (Deep Vermilion / Terracotta primary accent)
  - `--gd: #D98A1F` (Marigold / Turmeric Gold secondary accent)
  - `--tx: #1E1512` (Deep Espresso Charcoal primary text)
  - `--mu: #6B5A52` (Warm Umber muted text)
  - `--bd: #E4D8C8` (Crisp hairline borders)
  - `--dk: #1E1512` (Dark marquee/banner surface)
- **Dark (`@media (prefers-color-scheme: dark)` / `[data-theme="dark"]`)**
  - `--bg: #17110e`
  - `--sf: #221915`
  - `--ac: #D2503F`
  - `--gd: #D98A1F`
  - `--tx: #F5EDE3`
  - `--mu: #BBA99B`
  - `--bd: #3A2D26`
  - `--dk: #0F0A08`

### Typography (Load via `next/font/google` in `src/app/layout.tsx`)
- **Display Serif (`.serif`):** `Playfair Display` (weights `600`, `800`; normal & italic) — variable `--font-serif`.
- **Body UI Sans:** `Inter` (weights `400`, `500`, `600`) — variable `--font-sans`.
- **Telugu Script Accents (`.te`):** `Noto Sans Telugu` (weights `400`, `600`) — variable `--font-telugu`, fallback `'Nirmala UI', sans-serif`.
- **Language Rule:** Primary copy is English with short, authentic Telugu accents as eyebrow prefixes or cultural motifs (`నమస్కారం`, `వేడుకలు`, `జ్ఞాపకాలు`, `మన కుటుంబం`, `మా గురించి`, `తెలుగు`). Never write long paragraphs in Telugu.

### Signature Editorial Styling & Micro-Interactions
- **Eyebrow Labels (`.eb`):** `font-size: 0.72rem; letter-spacing: 0.22em; text-transform: uppercase; font-weight: 600; color: var(--ac);`
- **Tactile Buttons (`.btn`, `.bp`, `.bo`):** Sharp rectangular corners (no rounded pills on primary CTAs), `1.5px solid`, `padding: 0.9rem 1.5rem`, `font-weight: 600`. On hover: `transform: translate(-2px, -2px); box-shadow: 4px 4px 0 var(--gd);`.
  - Primary (`.bp`): `background: var(--ac); color: #FAF6F0; border-color: var(--ac);`
  - Outline (`.bo`): `color: var(--tx); border-color: var(--tx);`
- **Muggu Line-Art SVG (`src/components/ui/Muggu.tsx`):** Reusable `viewBox="0 0 200 200"` SVG with a 5×5 grid of rotated diamonds (`M0-15 15 0 0 15-15 0Z`) + center/offset dots + two concentric circles (`r="46"` and `r="72"`), `stroke="currentColor"`, `strokeWidth="1.2"`, `aria-hidden="true"`.
- **Scroll Reveal (`src/components/ui/Reveal.tsx`):** Client component using `IntersectionObserver` (`threshold: 0.1`). Starts at `opacity: 0; transform: translateY(26px)` and eases to `opacity: 1; transform: none` over `0.8s cubic-bezier(.2,.7,.2,1)` with optional `delay` prop in ms.
- **Animations:**
  - `.mq` marquee: `38s linear infinite` horizontal translate `-50%`, pauses on `.mqw:hover`.
  - `.fl` floating badge: `5s ease-in-out infinite` subtle float (`translateY(-10px) rotate(-2deg)`).
  - `.sp` slow Muggu spin: `90s linear infinite`.
  - `.mo` editorial moment cards: hover lifts `-6px` with warm shadow while inner `.in2` scales `1.07` over `0.9s`.
  - `.ev` secondary event rows: hover shifts background to `var(--sf)`, `padding-left: 1.4rem`, `border-left-color: var(--ac)`, and nudges arrow `translate(4px, -4px)`.
  - Always respect `@media (prefers-reduced-motion: reduce)` by disabling animations and showing `.rv` immediately.

## 3. Target Folder Structure
src/
├── config/site.ts              # Centralized name, socials, nav links, coordinates, Google Form URLs
├── lib/
│   ├── types.ts                # Shared TypeScript interfaces (EventItem, TeamMember, MomentItem, GuideSection)
│   ├── mock-data.ts            # Realistic IIT Mandi Telugu Community seed data
│   └── data.ts                 # Async data getters (reads mock-data now; Neon/Drizzle in Phase 2)
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx          # Sticky blurred header, desktop dropdowns, mobile drawer (NO login button)
│   │   ├── Footer.tsx          # Multi-column links, giant Telugu watermark, subtle Admin link
│   │   └── SmoothScroll.tsx    # Lightweight Lenis wrapper (respects prefers-reduced-motion)
│   └── ui/
│       ├── Muggu.tsx           # Signature geometric SVG pattern
│       └── Reveal.tsx          # IntersectionObserver scroll-reveal wrapper
└── app/
    ├── layout.tsx              # Fonts, metadata, Navbar, SmoothScroll, Footer
    ├── globals.css             # Theme CSS variables, editorial classes, keyframes
    ├── page.tsx                # Exact editorial landing page
    ├── events/page.tsx         # Upcoming (#upcoming), Past & Gallery (#past), Semester Calendar (#calendar)
    ├── community/
    │   ├── page.tsx            # Community hub + Freshers' Guide entry + Feedback card (#feedback)
    │   └── freshers-guide/page.tsx # Tabbed/accordion practical guide for Telangana/AP freshers & parents
    ├── about/page.tsx          # Our Story (#story), flat 1st–4th Year Core Team (#team), Contact (#contact)
    └── admin/page.tsx          # Clean Phase 2 placeholder stating IITM Google OAuth admin portal comes next

## 4. Coding Standards
- Strict TypeScript (`no explicit any`). Use Next.js `<Link>` for internal navigation and `target="_blank" rel="noopener noreferrer"` for external Google Forms / Instagram / Photo Archive links.
- Keep pages as Server Components where possible; isolate interactivity (`Navbar`, `Reveal`, `SmoothScroll`, event category filter tabs, Freshers' Guide tabs/accordions) into small `'use client'` components.
- Never invent broken external image URLs. Use the stylized warm editorial poster frames + Muggu patterns wherever real campus photos aren't provided yet, while supporting optional `coverImageUrl` fields so real photos drop in effortlessly later.
- After finishing any prompt, run `npm run build` (or `npx tsc --noEmit`) to verify zero TypeScript or build errors before reporting done.

---

# Phase 1.5 — Interactive Prototype Rules (append to AGENTS.md)

This phase builds the **whole frontend** on mock data + client-side state so every workflow can be tested before Phase 2 (Neon + Drizzle + Better Auth). Everything here must be easy to **delete or swap**. When a rule below conflicts with an earlier instruction in this file, this section wins for Phase 1.5 work.

## 0. Hard boundaries
- No chat rooms, forums, comment threads or DMs. WhatsApp stays outside the site; the site is the source of truth.
- Public pages (`/`, `/events`, `/community`, `/community/freshers-guide`, `/community/alumni`, `/about`) keep the warm editorial look (Vermilion `#A83226`, Marigold, Parchment Ivory, Espresso `#1E1512`, Muggu SVGs). Dense tables and controls live only inside `/events/[id]` tabs and `/admin`.
- **No real personal data anywhere in the repo or client bundle**: fictional names, fictional `demo.*@students.iitmandi.ac.in` emails, fictional UPI IDs (`demo.collector@upi`), no roll numbers. Mock data ships to every visitor's browser.
- Only one new dependency is allowed in this phase: `qrcode.react` (UPI QR, client-only). Anything else needs a written justification.
- Keep every existing route and anchor working: `/events#upcoming`, `#past`, `#calendar`; `/community#feedback`; `/about#story`, `#team`, `#contact`.

## 1. Architecture (the Phase 2 swap seam)
- Types live in `src/lib/types.ts` (do not redefine them elsewhere). `mock-data.ts` holds seed data only.
- **Demo-only code lives in `src/lib/demo/`** (store, actions, permissions helpers). Deleting that folder + swapping `data.ts` must be all Phase 2 needs to remove.
- `src/lib/data.ts`: async getters typed against `PublicReads` / `ViewerScopedReads`. Components never import `mock-data.ts` directly.
- **All mutations are action functions** in `src/lib/demo/actions.ts` with the shape `(ctx: ActionContext, input) => ActionResult<T>`. They call `can()`, validate, mutate via `commit()`, and append audit entries. Phase 2 re-implements the same signatures as server actions. Components never write to the store or touch `localStorage` directly.
- State: dependency-free store using `useSyncExternalStore`, persisted to `localStorage` key `tcw-demo-v<schemaVersion>`; on schema mismatch, reset to seed. `getServerSnapshot` returns the seed. Provide `resetDemo()`.
- Hydration: server components render the seed; client components read the store only after hydration (`useHydrated()`), so server and client markup match.
- `/events/[id]` is a thin server shell that renders a client component reading the store by id. **Do not 404 on the server** for ids missing from the seed (admins can create new events in the demo); show a not-found UI client-side.
- `NEXT_PUBLIC_DEMO_MODE` (default `true`): shows a slim "Prototype · sample data" ribbon, the role switcher and the "Switch to Demo Admin Preview" button. Real auth in Phase 2 replaces the switcher behind the same `useViewer()` hook (shape = `Viewer`).

## 2. Time (IST) and live status
- Store UTC ISO strings only. Display with `Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ... })` via helpers in `src/lib/time.ts`. Never use `getHours()` etc. for display.
- `useNow(intervalMs = 60000)` returns `Date | null` (null on server and first render). It pauses while `document.hidden` and refreshes on `visibilitychange`. No websockets, no polling of any server.
- Status precedence (`getEventDisplayStatus`):
  1. `effectiveStart = overrideStartsAt ?? startsAt`, `effectiveEnd = overrideEndsAt ?? endsAt`.
  2. `computed = now < effectiveStart ? upcoming : now < effectiveEnd ? live : completed`.
  3. `manualStatus === 'cancelled'` is a hard override: show **Cancelled**, hide Live/Completed, close registration, show the `statusNote` banner always.
  4. `delayed` / `rescheduled` do NOT replace the computed status; they show as a chip next to it (e.g. "Live Now · Rescheduled") and the banner shows until `computed === 'completed'`.
- Show "Last updated by {name} · {IST time}" on events using `updatedBy` / `updatedAt`.
- Current term = the term containing `now`, else the next upcoming term. Festivals belong to a term via `termId` (manual). Current term first; past terms under an "Archive" toggle.

## 3. Calendar
- `.ics`: CRLF line endings, stable `UID` (`<eventId>@telugu-community`), `DTSTAMP`, `DTSTART`/`DTEND` in UTC (`...Z`), escape `, ; \` and newlines, fold lines at 75 octets, `STATUS:CANCELLED` for cancelled events. Download via `Blob` + temporary `<a download>`.
- Google link: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=&dates=<start>/<end>&details=&location=` with UTC `YYYYMMDDTHHMMSSZ`.
- Use effective (override) times. Add a one-line note: "Calendar copies don't update if the schedule changes; check this page."

## 4. Registration rules
- Modes: `none`, `external`, `individual`, `core_teams`, `self_teams` (see types).
- `external` (Google Form) exists only so freshers without institute email aren't locked out. The admin UI must flag these events "Not tracked here" and must not allow a payment config on them. Open links with `safeHttpUrl()` + `rel="noopener noreferrer"`.
- Window: `isWindowOpen(w, now)`: `override 'open'` → true; `'closed'` → false; else `opensAt <= now < closesAt`. Cancelled events are always closed.
- Withdrawal: a student/captain may withdraw only while the window is open. After close only admins may change or withdraw (via admin actions, audit-logged).
- Capacity: `seatsTaken` counts registrations where `status==='active'` AND (`payment.status` in `pending_verification`/`verified`/`not_required`, OR `awaiting_utr` and `now < createdAt + seatHoldHours`). `rejected`/`refund_pending`/`refunded` do not hold seats. Computed at read time; **no background jobs**. For `self_teams` capacity counts teams.
- `self_teams`: captain creates a team → 6-char join code from `JOIN_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'` generated with `crypto.getRandomValues`. Teammates join by entering the code (consent; never type someone else's email). Captain can lock/rotate the code, remove a member, or withdraw the team. Enforce `minTeamSize`/`maxTeamSize` and one team per student per event.
- Payments (only when `event.payment` is set):
  - After registering, show amount, a **"Pay with UPI"** deep link (`upi://pay?pa=&pn=&am=&cu=INR&tn=<registration short code>`), a "Copy UPI ID" button, and a QR (`qrcode.react`) on `md+` screens only (phones can't scan their own screen).
  - **Payee details are shown only after the student has registered**, never on public/server-rendered markup.
  - UTR must match `/^\d{12}$/` and be unique per `payeeUpiId` among non-rejected payments (error: "This UTR is already used").
  - States: `awaiting_utr → pending_verification → verified | rejected`; withdrawal after payment → `refund_pending → refunded`. Admins verify against their own UPI app; never store screenshots.

## 5. Year-balanced snake draft (`src/lib/teams.ts`)
Pure function `draftTeams(registrations, teamCount, seed)`:
1. Use a seeded PRNG (mulberry32). Same seed + same input = same teams.
2. Group active registrations by `(year, skill)`. Shuffle within each group with the PRNG.
3. Order groups by year ascending, then skill descending, and flatten to one list.
4. Deal the list as ONE continuous snake across teams (T1..Tn, then Tn..T1, repeat). Do not restart the pointer between groups.
5. Invariants: team sizes differ by at most 1; per-year counts differ by at most 1 across teams.
`balanceReport(teams)` returns per-team counts by year and skill sums. Show it in the admin UI before publishing. Store the seed in `TeamSet`. Admins can move players manually (audit-logged); regenerating after publish requires an explicit confirmation.

## 6. Complaints
- Channels: **Confidential** (signed-in student; text "Visible to the core team admins") and **Anonymous** (no login).
- Anonymous copy (exact): "Our database stores no user ID, session or IP with this complaint · date only." Add a small secondary line: "Our hosting provider may keep standard server logs that we don't control." Never claim more than this.
- Turnstile: a styled placeholder component only, loaded **lazily when Anonymous is toggled**. No third-party script on page load.
- Target `core_member` → `route = 'advisor_only'` (set in the action, not the UI) and the banner reads "Routed directly to the Faculty Advisor (hidden from student core admins)".
- Body length 20–3000 **grapheme clusters** (`Intl.Segmenter`, never `.length`). Note on the form: "Complaint text is never emailed or sent to WhatsApp."
- Visibility lives ONLY in `listComplaintsFor(viewer)`: advisor sees all; admin sees `route === 'core_admins'`; everyone else sees none. Components must not filter for security.
- Unread badge = complaints visible to the viewer with `status === 'new' && readAt === null`. Marking read sets `readAt/readBy` (global, not per-viewer) and the navbar badge updates from the store.
- Complaints are never deletable. Admins may set status and "Escalate to Faculty Advisor" (sets `route = 'advisor_only'`).
- Audit entries for complaints record `status` / `route` / `readAt` changes only. Never log the body, submitter or case code.
- After submit, show a one-time **case code** (copy button), store only its SHA-256 hash (`crypto.subtle`). Provide a "Check a case code" box that shows the status word only.

## 7. Audit log
- Every admin/advisor mutation appends an `AuditEntry` in the same `commit()` call. No mutation path may bypass `commit()`.
- Entries: `entity`, `entityId`, `field`, `oldValue → newValue` (truncate to 200 chars), `actor`, `at` (UTC, shown in IST). Append-only in the UI: no edit or delete controls.
- CSV exports are audit-logged (`entity: 'export'`, event/festival label, row count).
- Student self-service actions are not audit-logged.

## 8. CSV export (`src/lib/csv.ts`)
UTF-8 with BOM (`\uFEFF`, needed for Telugu in Excel), CRLF, every field quoted with `"` doubled, and any cell starting with `=`, `+`, `-`, `@`, tab or CR prefixed with `'` (applies to ALL cells, including names). Filename `<slug>-<IST date>.csv`.

## 9. Permissions (`src/lib/permissions.ts`: `can(viewer, action, resource?)`)
| Capability | guest | student | admin | advisor |
|---|---|---|---|---|
| View public pages, published teams/results | ✓ | ✓ | ✓ | ✓ |
| Anonymous complaint, alumni opt-in, external registration link | ✓ | ✓ | ✓ | ✓ |
| Register / withdraw (own), volunteer, join community, confidential complaint | – | ✓ | ✓ | – |
| Manage festivals, events, windows, statuses | – | – | ✓ | view |
| Registrations, UPI verify, door check-in, CSV | – | – | ✓ | view |
| Teams, draft, publish, results | – | – | ✓ | view |
| Volunteers, alumni approvals | – | – | ✓ | view |
| Complaints | – | – | `core_admins` route only | all |
| Committee management | – | – | ✓ (min 2 active admins) | view |
| Audit log | – | – | ✓ | ✓ |
Admins are also students and keep student abilities. `Viewer` in demo mode comes from the role switcher.

## 10. Committee rule
Never allow a deactivate / remove / demote that leaves fewer than **2 active admins** (the advisor does not count). Validate emails against `@students.iitmandi.ac.in` or `@iitmandi.ac.in`.

## 11. Content, links and safety
- `LocalizedText` everywhere user-facing; render with `pickText(text, lang)` falling back to `en`. Do not build the full EN/TE UI-string toggle in this phase, but use `pickText` so it plugs in later.
- Links from data: only `https:` via `safeHttpUrl()`; alumni LinkedIn only `linkedin.com/in/...` via `isLinkedInProfileUrl()`; always `rel="noopener noreferrer"` (`nofollow` for alumni). Never use `dangerouslySetInnerHTML`.
- Telugu text must use the Telugu font stack explicitly (Playfair has no Telugu glyphs); line-height ≥ 1.6 for Telugu; no letter-spacing on Telugu.
- Alumni directory is behind `siteConfig.features.alumniDirectory`. Only `approved` profiles render publicly; opt-in creates `pending`.

## 12. UI quality bar
- Mobile-first, tap targets ≥ 44px, visible focus rings, ARIA tablist pattern for tabs, focus trap + Escape for modals.
- Add `data-lenis-prevent` to modals, popovers, dropdowns and any scrollable table. Disable Lenis on `/admin`.
- Respect `prefers-reduced-motion` for all new animation.
- Admin tables: sticky header, search, horizontal scroll container on small screens; no page-level sideways scroll.

## 13. Definition of done (every prompt)
`npx tsc --noEmit`, `npm run lint` and `npm run build` all pass with zero new errors or warnings. List changed files and a manual test script. Do not run `vercel`.
