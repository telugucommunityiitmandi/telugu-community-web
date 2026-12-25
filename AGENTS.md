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