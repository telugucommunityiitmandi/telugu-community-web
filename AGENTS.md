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
  - NO 3D/WebGL, NO video backgrounds, NO heavy third-party UI libraries (no MUI/Chakra). Use Tailwind CSS + `lucide-react` + native smooth scroll.
  - NO payment gateways, NO payment screenshot uploads. Paid events simply link out to an external Google Form URL (`registrationUrl`) with a short `feeText` label (e.g., `"₹150 via Google Form"` or `"Free"`).
  - Keep the public site open to incoming freshers, parents, and alumni. The shell uses a quiet `Sign in` button for guests, a viewer-backed account menu for signed-in users, and a quiet footer `Admin` link pointing to `/admin`.
  - Keep the community name and all external links centralized in `src/config/site.ts` so future batches can rename or update links in one place.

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
│   │   ├── Navbar.tsx          # Sticky blurred header, desktop dropdowns, mobile drawer, account controls
│   │   ├── Footer.tsx          # Multi-column inverse links, decorative wordmark, subtle Admin link
│   └── ui/
│       ├── Muggu.tsx           # Signature geometric SVG pattern
│       └── Reveal.tsx          # IntersectionObserver scroll-reveal wrapper
└── app/
    ├── layout.tsx              # Fonts, metadata, Navbar, Footer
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
- Keep pages as Server Components where possible; isolate interactivity (`Navbar`, `Reveal`, event category filter tabs, Freshers' Guide tabs/accordions) into small `'use client'` components.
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
- Use native smooth scrolling with `scroll-padding-top` for the sticky header.
- Respect `prefers-reduced-motion` for all new animation.
- Admin tables: sticky header, search, horizontal scroll container on small screens; no page-level sideways scroll.

## 13. Definition of done (every prompt)
`npx tsc --noEmit`, `npm run lint` and `npm run build` all pass with zero new errors or warnings. List changed files and a manual test script. Do not run `vercel`.
---

# v2 UI Elevation Rules

Scope for v2: CSS, a shared UI kit, shell/page composition, `site.ts`, `layout.tsx`, Telugu strings in `mock-data.ts`, and small seam files. **Do not edit** `src/lib/demo/**`, `src/lib/types.ts`, or any route path/anchor. Where this section conflicts with earlier UI rules (scroll behavior, theme), this section wins.

## 1. Light-only
No `prefers-color-scheme` or `[data-theme]` blocks anywhere. `:root { color-scheme: light }`. Export `viewport = { colorScheme: "light" }` from `layout.tsx` (Next renders the meta tag).

## 2. Tokens (register every one in `@theme inline`; use theme utilities, not arbitrary values, in new code)
| Token | Value | Use | Verified contrast |
|---|---|---|---|
| `--bg` / `--sf` | #FAF6F0 / #F2EAE0 | page / sand surface | n/a |
| `--ac` | #A83226 | vermilion: text, primary buttons, ring | 6.19 on ivory, 5.60 on sand |
| `--gd` | #D98A1F | marigold: **decorative only** (rules, dots, shapes) | 2.56 on ivory (fails for text/focus) |
| `--gd-text` | #8F5C0A | marigold as TEXT | 5.27 ivory, 4.76 sand, 4.63 on `--gd-soft` |
| `--gd-soft` | #F6E7C4 | soft marigold chip/background | n/a |
| `--bd` | #E4D8C8 | hairlines/dividers only | 1.30 (decorative) |
| `--bd-strong` | #8A7A6E | borders of inputs, selects, checkboxes | 3.83 on ivory |
| `--mu` | #6B5A52 | muted text | 6.08 ivory, 5.49 sand |
| `--on-inverse` | #FAF6F0 | text/buttons on vermilion or espresso surfaces | 6.19 on vermilion, 16.65 on espresso |
| `--ring` | `var(--ac)` | focus ring | 6.19 on ivory |
Utility names: `text-gold-text`, `bg-gold-soft`, `border-border-strong`, `text-on-inverse`, `outline-ring` (map `--color-gold-text`, `--color-gold-soft`, `--color-border-strong`, `--color-on-inverse`, `--color-ring`).

**Inverse surfaces** (vermilion band, espresso footer) carry the class `surface-inverse`, which sets `--ring: var(--on-inverse)`. The ring is invisible on vermilion otherwise (vermilion on vermilion = 1.00:1) and only 2.69:1 on espresso. Never put `.eb` (accent-coloured) on an inverse surface; use `.eb-inverse`.

## 3. Buttons and focus
`.btn` (min-height 44px, explicit border) plus exactly one variant: `.bp` (primary: `--ac` bg, `--on-inverse` text), `.bo` (outline: transparent bg, `--tx` text and border), `.bi` (inverse for dark bands: `--on-inverse` bg, `--ac` text), `.bgh` (ghost: transparent, `--ac` text, underline on hover). Every variant sets foreground, background and border explicitly. Global `:focus-visible { outline: 2px solid var(--ring); outline-offset: 3px }`.

## 4. Telugu
- Wrap Telugu in `<Te>` (`ui/Te.tsx`: `<span lang="te" class="te">`, renders nothing when empty).
- `.te`: Noto Sans Telugu, `line-height: 1.7`, font-size at least 14px. `.eb` and all-caps/tracking classes must NOT affect Telugu (`[lang="te"]` resets `letter-spacing: 0; text-transform: none`).
- `.serif` stack is `var(--font-serif), var(--font-telugu), Georgia, serif` so Telugu glyphs inside Playfair headings fall back to Noto Sans Telugu deterministically.
- Subtitles render `festival.name.te` / `event.title.te` only when present. Never invent Telugu, never use a Telugu word as a stand-in for a section label.

## 5. Motion and Muggu
Use native smooth scroll with `scroll-padding-top` for the sticky header; all motion respects `prefers-reduced-motion`. **Muggu appears in exactly 3 places**: the Home hero poster (slow spin), a faint static texture on the Freshers' band, and `EmptyState`. Remove `.fl` (float), moments hover-zoom, banner spin and the overlapping hero badge. Reveal-on-scroll must be opt-in (content visible by default; JS marks elements as pending), so a failed or slow hydration never leaves content invisible.

## 6. Seams (Phase 2 swaps these, nothing else)
Components under `src/components/**` must not import `@/lib/demo/**`, except: `DemoToolbar.tsx`, `DemoToolbarLoader.tsx`, and the legacy interactive islands/admin files that already use the demo store. Anything new reads the viewer and live events only through:
- `src/lib/seams/viewer.ts`: `useViewer()`, `useUnreadCount()`, `signIn()`, `signOut()`, `previewAsAdmin()` (demo only), `isDemo`.
- `src/lib/seams/live-events.ts`: `useLiveEvents(candidates)` (demo: merges the store; Phase 2: returns candidates unchanged).

## 7. Public projection
Anything passed from a server component to a client component on a public page uses `PublicFestivalEvent` / `PublicFestival` (`src/lib/public-types.ts`, mapped by `src/lib/public.ts`): no `payment.payeeName`, no `payment.payeeUpiId`, no `updatedBy.id` (only `updatedByName`). Payee details appear only inside the Register tab after the viewer has registered.

## 8. Static shell
No `cookies()`, `headers()`, `searchParams` or `new Date()` in `layout.tsx`, `page.tsx` of Home, or any public shell. Time-dependent choices (live / next) are made in client islands with `useNow`. Server helpers that need "now" take it as a parameter and live in `src/lib/home.ts` so Phase 2 can wrap them in `'use cache'` with a short `cacheLife`.

## 9. UI kit API (`src/components/ui/*`)
`PageHeader({ eyebrow?, title, titleTe?, description?, actions? })`, `SurfaceCard({ tone?: "plain"|"sand"|"inverse", as?, className? })`, `Notice({ tone, title?, children })`, `StatusBadge({ status, chip? })`, `Tabs({ tabs, value, onChange, label, variant?: "underline" | "pill", wrap? })` (each tab may carry `badge?: number`) (ARIA tablist, underline style, arrow-key navigation), `Modal` and `Drawer` (one shared `useFocusTrap`, Escape closes, focus returns, body scroll lock, `role="dialog"`, `aria-modal`), `Field` + `Input`/`Select`/`Textarea`/`Checkbox` (borders `--bd-strong`, errors via `aria-describedby`), `EmptyState({ title, description?, action? })` (uses Muggu), `DateTile({ iso })`, `PosterTile({ title, titleTe?, meta?, href?, tone? })`, `Te`. Pure helpers: `lib/labels.ts` (all human labels and `ordinal()`), `lib/featured.ts` (`pickFeatured(events, now)`).

## 10. Definition of done
`npx tsc --noEmit`, `npm run lint`, `npm run build` pass with no new warnings. Native smooth scroll uses browser behavior and `scroll-padding-top` for the sticky header. Only `DemoToolbar.tsx` and `DemoToolbarLoader.tsx` in `src/components/layout` may reference `lib/demo`; `src/components/ui` has no such imports. Never run `vercel`. `grep -R "Telugu Community\|తెలుగు కమ్యూనిటీ" src` returns only comments.

## 11. Admin console (v2)
`/admin` is a horizontal console in the same light ivory palette: `max-w-[1440px]` container, header row (eyebrow + H1 + role chip, "View site" link), wrapping pill `Tabs` (`variant="pill"`), one `role="status"` feedback bar (`useAdminFeedback`), tab state in the URL hash, and a split-pane create/edit form + card list for Festivals & Events. New admin components import only `src/lib/seams`, `ui`, `labels`, `time` and `config`. Tab visibility is computed in the page container with the existing `can()` checks and passed down as ids. Never render admin form markup before the viewer is a hydrated admin or advisor.

---

# Phase 2: Real Backend Rules (append to AGENTS.md)

Phase 2 replaces `src/lib/demo/` with Neon Postgres + Drizzle + Better Auth + Server Actions, **keeping the existing UI**. Where this section conflicts with the "Phase 1.5 Interactive Prototype Rules", this section wins for anything backend. Phase 1.5 rules about UI, copy, IST display, CSV, bilingual content and links still apply.

## 0. Non-negotiables
- **$0 forever.** No paid services, no email sending, no Redis/KV/queues, no cron jobs, no background workers. Everything must be correct with nothing running between requests.
- Allowed new dependencies: `drizzle-orm`, `drizzle-kit`, `@neondatabase/serverless`, `better-auth`, `zod`, `server-only`, `tsx` (dev), and `ws` (only if the Neon driver needs it on your Node version). Anything else needs a written justification.
  `pg` is allowed as a devDependency for drizzle-kit and scripts only.
- Never trust the client: ignore any client-sent `viewer`, `now`, `route`, `role`, `actor`, `status`, `payeeUpiId`, `year-of-record`, or price. Derive them on the server.
- No real personal data in the repo. `scripts/seed-dev.ts` (fictional) runs only against the DEV database; production gets `scripts/seed-admin.ts` only.

## 1. Regions, connections and drivers (iron rules)
- **Neon region = `aws-ap-southeast-1` (Singapore). Vercel Function region = `sin1`.** Region is fixed at Neon project creation. Every query pays the round-trip between them; a cross-ocean pair multiplies lock hold times and breaks the rush design.
- Run all server code on the **Node.js runtime** (no Edge).
- Three connection roles, three files:
  1. `src/db/index.ts`: `drizzle-orm/neon-http` over the **pooled** URL (`DATABASE_URL`, host contains `-pooler`). Stateless; **reads only** (and Better Auth's own queries; if Better Auth throws "no transactions in neon-http", give Better Auth the `withTx` pool instead).
  2. `src/db/tx.ts`: `withTx(fn)` using `drizzle-orm/neon-serverless` with a WebSocket `Pool` over the pooled URL. Create the pool **inside the call** with `max: 1`, run `db.transaction(fn)` at `read committed`, and `await pool.end()` in `finally`. **Every write goes through `withTx`**, because the neon-http driver has no interactive transactions.
  3. `DATABASE_URL_DIRECT` (non-pooled): used only by `drizzle-kit` and `scripts/*`. Never set on Vercel.
- Never use session-level features through the pooler (session `SET`, session advisory locks, `LISTEN`). Transaction-level locks are fine.
- Validate env with zod in `src/env.ts`; fail the build on a missing variable.

## 2. Free-tier survival rules
- **Public unauthenticated routes must never hit the database uncached.** Each uncached hit can wake the compute for 5 minutes, and the free plan has only 100 CU-hours a month (suspension until the next cycle if exceeded). The only allowed unauthenticated DB hits are Turnstile-protected complaint submission and case-code lookup.
- No polling, no `setInterval` fetches, no uptime monitors that touch the DB. `GET /api/health` returns a static `ok` and never queries.
- Keep pages light (target under 500 KB transferred, no autoplay video). Hobby pauses the whole project when limits are exceeded.
- Hobby is a single-owner personal account. Treat the Vercel login as club-owned (see SETUP-CHECKLIST.md).
- Add Vercel usage alerts; check the usage page weekly during registration weeks.

## 3. Concurrency recipes (copy these shapes)
All business writes live in `src/server/services/*.ts` as `(ctx, input) => ActionResult<T>` where `ctx` is built **server-side** (`getActionContext()`). Server Actions are thin wrappers (section 6).

**Time:** inside a transaction use the database clock (`now()` = transaction start). Never compare against a client or Node clock for windows or holds.

**Register for an event (individual / core_teams / self_teams captain):**
1. (Outside the tx) zod-parse; resolve viewer; `can()`; cheap pre-check against the cached seat snapshot: if it says Full, return `full` without opening a transaction.
2. `withTx`:
   - **Statement 1:** `SELECT ... FROM events WHERE id = $1 FOR UPDATE` (this serialises registrations per event) and read `now()` in the same statement. Check not deleted, not cancelled, window open (`override` / `reg_opens_at <= now < reg_closes_at`).
   - **Statement 2 (separate):** look for an existing active registration for `(event_id, user_id)`; if present, return it as success (idempotent double-click).
   - **Statement 3 (separate):** count seats taken:
     `count(*) WHERE event_id=$1 AND status='active' AND (payment_status IN ('not_required','pending_verification','verified') OR (payment_status='awaiting_utr' AND created_at > now() - make_interval(hours => $hold)))`.
   - If `max_capacity IS NOT NULL AND count >= max_capacity` return `full`.
   - **Statement 4:** `INSERT` the registration (snapshot year, payee, amount, `short_code`). Retry `short_code` on a unique violation.
   - Commit. **After** commit: if the new count reached capacity, `updateTag(seatTag(eventId))` once.
3. **Do not merge lock + count into one CTE statement.** Under READ COMMITTED, a statement that waits on a row lock keeps its original snapshot for other CTEs and can miss rows committed while it waited, which causes overselling. Lock first, count in the next statement.
4. Map Postgres error `23505` to `duplicate` (or idempotent success for the one-active-registration index) and never leak raw SQL errors.

**Self-team join by code:** `withTx`: lock the **team row** (`FOR UPDATE`); check the code is not locked, the event window is open, member count `< max_team_size`; insert the member (partial unique `team_members_one_active_team_per_event` rejects a second team). Wrong code returns a generic `not_found`.

**Withdraw:** inside the same `withTx` pattern, lock the event row, check the window (students) or `can(admin)` (after cutoff), set `status='withdrawn'`, and set `payment_status='refund_pending'` if it was `pending_verification` or `verified`. Self-team: captain withdraws the team; members only leave.

**UTR submission:** validate `/^\d{12}$/`; `UPDATE registrations SET utr=..., payment_status='pending_verification'` for the caller's own active registration. The partial unique index `registrations_utr_unique_per_payee` is the duplicate guard; map `23505` to `duplicate` ("This UTR is already used"). Admin reject sets `rejected`, which releases the UTR.

**Minimum 2 active admins:** `withTx`: `SELECT ... FROM committee_members WHERE role='admin' AND active FOR UPDATE`, count the rows after the proposed change, reject if `< 2`. Without the lock, two admins deactivating each other simultaneously leaves zero.

**Audit (same transaction as the change):** lock the single `audit_head` row `FOR UPDATE`; compute `row_hash = sha256(prev_hash || canonicalJson(entry))` (stable key order); insert the `audit_log` row with `prev_hash`/`row_hash`; update `audit_head`. No mutation path may skip this helper (`writeAudit(tx, entries)`).

## 4. Caching (Next.js 16, `cacheComponents: true`)
- Enable `cacheComponents: true`. Every access to request data (`cookies()`, `headers()`, `searchParams`) must sit under `<Suspense>`; cached functions use `'use cache'` + `cacheLife` + `cacheTag` and must be `async`.
- All caching lives in **`src/lib/cache.ts`** (tag registry + cached reads). If `cacheComponents` costs more than half a day to get building, fall back to `unstable_cache` with tags inside this one file; nothing else changes.
- Cached (public, viewer-independent): terms, festivals, events, published team sets, published results, approved alumni, community member count.
- Tags (few, coarse): `catalog` (terms+festivals+events), `teams:<eventId>`, `results:<eventId>`, `alumni`, `seats:<eventId>`. Community member count has a 5-minute `cacheLife`, no tag.
- Invalidate with `updateTag` from Server Actions only. Admin edits use `updateTag('catalog')` so notices (e.g. Cancelled) appear immediately.
- **Seat snapshot:** `getSeatSnapshot(eventId)` is cached with a ~15 s `cacheLife`. Do **not** invalidate it on every registration (write amplification). Expire it only when the last seat is taken and on admin changes to capacity/window. The transaction is always authoritative; the snapshot only drives the "Full" fast-path and the bar.
- Never cache per-user data (registrations, complaints, audit, viewer). No per-user cache keys.
- Never put `cookies()`/`headers()` inside a `'use cache'` function.
- Page shells (`/`, `/events`, `/events/[id]`, `/community`, `/about`) must be prerendered/static. Viewer-specific UI is a client island that calls Better Auth's `useSession()`; viewer-scoped reads from client islands (e.g. "my registration") go through a read-only Server Action (`getMyEventState`). `/admin` is dynamic.

## 5. Auth and viewer (Better Auth + Google)
- Google is the only provider. No email/password, no magic links, no email sending.
- Allowed login domains live in `src/config/identity.ts`: `students.iitmandi.ac.in` and `iitmandi.ac.in`. Enforce **server-side, exact match** on the part after the last `@`, plus `email_verified === true`. Do it in `databaseHooks.user.create.before` (blocks account creation) **and** `databaseHooks.session.create.before` (blocks every sign-in). `hd` is only a hint and accepts one domain: set the provider's `hd` to `'*'` (any Workspace account) and verify the **observed** `hd` values (Day-1 test) against an allowlist in `identity.ts`. Reject on mismatch.
- **Role is never stored in the session or cookie.** `getViewer()` (wrapped in React `cache`, once per request) does: session → `student_profiles` → `committee_members` row matched by `lower(email)` with `active = true` → `Viewer`. Demotions therefore apply on the next request. `cookieCache` may be enabled for identity only.
- `can()` and `requireAuth` run inside every Server Action and every `ViewerScopedReads` function. Do not rely on `proxy.ts`/middleware or on hiding UI.
- Roll number / year (pure functions in `src/lib/identity.ts`, checked by `scripts/check-identity.ts`):
  - Patterns live in `src/config/identity.ts` (default UG: `^b(\d{2})(\d{3})$` on the lowercased local part; **confirm against real emails across batches and programmes before relying on it**). Anything that does not match returns `null`; never guess.
  - Store `rollNumber`, `admissionYear` (e.g. 2024 for `24`), `programme`. Compute the study year at read time with the **July-IST rule**: `startYear = month >= July ? currentYear : currentYear - 1` (IST); `yearOfStudy = startYear - admissionYear + 1`; valid UG range 1-4 → `Y1..Y4`, otherwise `null`. PG/PhD patterns map to `'PG'`.
  - When the result is `null`, show a one-time "Confirm your batch" prompt (editable `admissionYear` + programme; `yearSource='manual'`). Registrations always **snapshot** the year at registration.

## 6. Server Actions contract
- File layout: `src/server/services/*` (pure domain logic taking `(ctx, input)`), `src/app/actions/*.ts` (thin `'use server'` wrappers), `src/server/ctx.ts` (`getActionContext()`), `src/db/*`.
- Every action: `'use server'`; accept `unknown`; `zod.parse`; build `ctx` on the server; `can()`; call the service; return `ActionResult<T>`. Server Actions are public HTTP endpoints, so never skip auth/validation.
- Extend `ActionErrorCode` with `'unauthenticated' | 'verification_failed' | 'unavailable'`.
- Import `server-only` in every `src/server/**` and `src/db/**` file. Secrets never reach the client; only `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `NEXT_PUBLIC_DEMO_MODE` are public.
- Map DB errors centrally in `src/server/errors.ts` (`23505` → duplicate, `23514` → validation, `40001`/`40P01` → conflict with one automatic retry).
- Convert `Date` ↔ ISO strings only in `src/db/mappers.ts`. Never return Drizzle rows to the client.
- Mutations call `updateTag` after commit (Server Actions only).

## 7. Anonymous complaints
- Isolation is structural: `complaints` has no identity columns; confidential identity lives in `complaint_submitters`. Only `complaintsRepo` may touch either table, and every read goes through `listComplaintsFor(viewer)` (advisor: all; admin: `route='core_admins'`). Nothing else may `select` from `complaints`.
- **Turnstile (real, server-side):** the client sends the token; the server POSTs `secret` + `response` to `https://challenges.cloudflare.com/turnstile/v0/siteverify` and requires `success === true`, `hostname` in the allowed list, and `action === 'anonymous_complaint'`. **Do not send `remoteip`.** Tokens expire after 5 minutes and are single-use; on `timeout-or-duplicate` return `verification_failed` and have the widget reset. Use the same check for the case-code lookup.
- Do not log request bodies, headers or IPs in these actions. No `console.log` of complaint text anywhere.
- `target === 'core_member'` forces `route = 'advisor_only'` in the service (also enforced by a DB CHECK). Complaint text is never emailed, sent to WhatsApp or put in audit rows.
- Case code: 12 chars from `JOIN_CODE_ALPHABET`, shown once, stored as SHA-256 hex.
- Updated honesty copy for anonymous submissions: "Our database stores no user ID, session or IP with this complaint · date only." plus "Cloudflare's verification check sees your connection, and our hosting provider may keep standard server logs that we don't control."
- Circuit breaker (not a per-IP limit): cap anonymous submissions at 200/day globally; beyond that return `unavailable` ("Try again tomorrow, or use the confidential option").

## 8. Abuse guardrails
**Do:** Google login as the bot filter for all student actions; DB unique constraints and idempotency as the spam control; Turnstile on the two unauthenticated DB paths; payload limits and zod everywhere; Vercel's default DDoS mitigation; usage alerts; keep one of the three Hobby WAF custom rules in reserve for incident response.
**Skip on purpose:** per-IP rate limits (hostel NAT), CAPTCHA on login, geo-blocking, device fingerprinting, queues/waiting rooms, email OTP, a Telegram bot in this phase. Set Better Auth's built-in IP-keyed limiter generously (or off) for `/sign-in/*` and note that its default in-memory storage is per-instance on serverless anyway.

## 9. Migrations and seeding
- `npm run db:generate` creates SQL; **commit it**. `npm run db:migrate` applies it using `DATABASE_URL_DIRECT`, run by a human. Never auto-migrate during the Vercel build.
- `custom-migrations.sql` (audit triggers, complaint immutability, email-domain CHECK, audit head seed) is part of the migration history.
- `scripts/seed-admin.ts --admin a@... --admin b@... --advisor c@...` inserts committee rows (idempotent) and the first terms. It refuses to run if fewer than 2 admins are given.
- Seeds refuse to run when `NODE_ENV === 'production'` or the host is not the DEV database.

## 10. Demo removal checklist
Delete `src/lib/demo/`, the role switcher, "Switch to Demo Admin Preview", the "Prototype · sample data" ribbon and `NEXT_PUBLIC_DEMO_MODE` branches; `mock-data.ts` stays only for `scripts/seed-dev.ts`. `grep -R "lib/demo" src` must return nothing. Real Google Sign-In replaces the role switcher behind the same `useViewer()` shape. Feature flags `complaintBox` and `alumniDirectory` in `site.ts` hide unfinished features in production.

## 11. Definition of done (every prompt)
`npx tsc --noEmit`, `npm run lint`, `npm run build` all pass; no new warnings; no secrets in the diff; list changed files and a manual test script; do not run `vercel`.

---

# Phase 2 addendum (post-v2). Append AFTER AGENTS-phase2.md

If this addendum conflicts with an earlier Phase 2 rule, this addendum wins.

## A. Next.js docs first
This repo's Next.js has breaking changes (see the first block of this file). Before writing code that touches caching (`'use cache'`, `cacheLife`, `cacheTag`, `updateTag`), Server Actions, route handlers or `next.config`, read the matching guide in `node_modules/next/dist/docs/`.

## B. Public projection (extends v2 section 7)
- Public reads return public shapes: `PublicFestival` / `PublicFestivalEvent`. `payment` is `{ amountInr } | null` (no `payeeName`, no `payeeUpiId`) and `updatedBy` becomes `updatedByName` (no actor id). Cached or prerendered output and RSC payloads are visible to everyone.
- Payee details come only from the viewer-scoped `getMyEventState(eventId)`, and only when the viewer has an active registration for that event.
- `src/db/mappers.ts` has `toAdminX` (full) and `toPublicX` (projected) per entity. Public reads must never call an admin mapper.
- Time-dependent public helpers (`getFeaturedCandidates`, default term) are cached with a short `cacheLife` (stale 60 s, revalidate 15 min, expire 1 h) and tag `catalog`. A frozen `new Date()` in a cache entry is acceptable only because clients re-evaluate live/next with `useNow`; never use it for authorization or registration windows.
- After a build, grep the output and `curl` the pages (`/`, `/events`, `/events/<id>`) for `payeeUpiId`, `payeeName`, `updatedBy` and any actor/user id: nothing may match.

## C. The committee is not the About roster
`committee_members` holds admin/advisor ACCOUNTS (minimum 2 active admins). The About `#team` roster (flat, 5 per year, ordered 4th to 1st, no coordinator titles, `CoreTeamProfile`) is static content in `src/lib/mock-data.ts`/config and is NEVER written to the database. Seeds create 5 fictional admins and 1 fictional advisor for the DEV database only; production admins are created with `scripts/seed-admin.ts`.

## D. Env staging
`src/env.ts` validates lazily (at first use, never at import time). Required now: `DATABASE_URL`, `BETTER_AUTH_SECRET` (32+ chars), `BETTER_AUTH_URL`. `GOOGLE_CLIENT_ID/SECRET` and `TURNSTILE_SECRET_KEY` become required in the prompt that first uses them. `DATABASE_URL_DIRECT` is read only by `drizzle.config.ts` and `scripts/*`. Client code reads only `NEXT_PUBLIC_*` directly from `process.env`.

## E. Script and seed guards
- Scripts cannot import `server-only` modules. They build their own client in `scripts/_db.ts` (direct URL) and never import `src/db/index.ts` or `src/db/tx.ts`. `src/db/schema.ts`, `src/db/auth-schema.ts` and `src/db/mappers.ts` must stay free of `server-only` so scripts can use them.
- Destructive or seeding scripts (`seed-dev`, `reset-dev`, `concurrency-check`) run only when `NODE_ENV !== 'production'` AND the host of `DATABASE_URL_DIRECT` equals `DEV_DB_HOST` exactly (an allowlist, not a denylist).
- Audit rows are never seeded (they are produced by real admin actions). Resetting the dev database means dropping the schemas (`reset-dev`), not truncating, because the append-only triggers block it.

## F. Strict TypeScript (src/db, src/server, scripts)
No `any`, no `@ts-ignore`/`@ts-expect-error`, no non-null assertions (`!`), no unchecked `as` casts across the DB boundary. Use `satisfies`, discriminated unions and exhaustive `never` checks (for example when rebuilding `RegistrationConfig`). Impossible database states throw a typed `DataIntegrityError`; they are never silently coerced.

## G. Demo-only markers
Every demo-only element carries a `[DEMO-ONLY]` comment. Known: the "Demo data stays in this browser only." pill in `AdminShell` and the "Switch to Demo Admin Preview" button in `AdminGate` (`isDemo` / `previewAsAdmin`). After the demo-removal step, `grep -R "DEMO-ONLY" src` must be empty.

## H. Seam boundaries
Phase 2 prompts may edit only: `src/lib/seams/viewer.ts`, `src/lib/seams/live-events.ts`, `src/lib/data.ts`, the layout providers, and (when rewiring) the legacy islands and admin files that still call the demo store. Never edit the ui kit, `Navbar`/`MobileNav`/`AccountMenu`/`Footer`, or Home to wire auth or data.

---

# Phase 2 addendum 2 (Prompt 3)

## I. Build needs the database
`next build` reads Postgres for prerendered pages. `DATABASE_URL` must be present for builds. Cached reads never catch-and-hide errors (never return [] or null on failure); a thrown error is not cached and fails the build, leaving the previous deployment live.

## J. Demo-mode module
`src/lib/demo-mode.ts` (no "use client") exports `isDemoMode`. Server and client code import it from there. Never import runtime VALUES from a "use client" module into server code (they become client references).

## K. Data source switch
`src/lib/public-reads.ts` returns public-projected mock data when `isDemoMode`, otherwise the cached database reads in `src/lib/cache.ts`. Components never import mock-data directly. Only public mappers are used on public paths.

## L. Dev-only artifacts
Markers `[DEV-ONLY]` (expire-cache route, DB_QUERY_LOG logger) and `[DEV-PLACEHOLDER]` (real-mode placeholders for controls not yet wired) name the prompt that removes them. They are active only when `ENABLE_DEV_ROUTES`/`DB_QUERY_LOG` is "1" AND `process.env.VERCEL` is unset. Before any deploy, `grep -R "DEV-ONLY\|DEV-PLACEHOLDER" src` must be empty.

## M. Route handlers and Cache Components
No `export const runtime`, `dynamic` or `revalidate` segment config. Caching is `'use cache'` + `cacheLife` + `cacheTag`, invalidated with `updateTag` in Server Actions (route handlers use `revalidateTag` with immediate expiry). Dynamic params (`await params`) sit inside a `<Suspense>` boundary unless `generateStaticParams` covers them.

## N. Leak scans
`npm run check:leaks` scans `.next/server/app` (prerendered html/rsc) for payee/actor fields after every build. Scanning `.next/static` joins the check after demo code is deleted in Prompt 5b.

## O. About roster and advisor
The About team roster stays static content (`CoreTeamProfile`), never database-driven. The Faculty Advisor card reads the advisor's NAME ONLY from the cached `getFacultyAdvisor()`; never expose the email.
## P. Prompt 4 (student writes)
- Server logic lives in src/server/services/* with thin wrappers in src/app/actions/*. All writes use withTx. Every registration and team write takes the EVENT row lock first (there is no separate team lock).
- updateTag only in action wrappers: seats:<id> when the last seat is taken; community-count on join/leave.
- Payee name, UPI ID, amount and reference come only from getMyEventState, only to a viewer with their own active registration.
- Unauthenticated writes require Turnstile, so alumni opt-in and anonymous complaints wait for Prompt 5b.
## Q. Prompt 5a (admin)
- Admin writes go through src/app/actions/admin.ts: admin role checked server-side, audit row in the same transaction, audit_head locked last. The advisor is read-only.
- getAdminSnapshot() returns demo-store shapes. Complaints stay empty until Prompt 5b.
- Never fewer than 2 active admins. Soft-deleting a festival hides its events too.
- The server snake draft (services/admin/draft.ts) is authoritative in real mode.
## R. Prompt 5b (final)
- Demo mode no longer exists. src/lib/mock-data.ts is used only by scripts/; static site content lives in src/config/content.ts.
- Complaint tables are touched only by src/server/repos/complaintsRepo.ts. The anonymous path reads no session.
- Unauthenticated writes (anonymous complaint, case-code check, alumni opt-in) require Turnstile verification.
- core_member complaints are always advisor_only; admins may also escalate other complaints to advisor_only.