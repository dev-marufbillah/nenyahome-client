# NenyaHome — Client (`nenyahome-client`)

The public website and dashboards for **NenyaHome**: verified family homes across
Bangladesh with transparent fixed nightly pricing. Customers book first, stay,
and only then pay the **full amount once** — never before the stay is completed.

- **Stack:** Next.js 14 (App Router, TypeScript), Tailwind CSS, shadcn/ui-style
  components, Motion (`motion/react`), React Hook Form + Zod, Recharts, Sonner,
  Lenis smooth scrolling, Better Auth (MongoDB adapter + JWT plugin).
- **Server:** [`nenyahome-server`](../nenyahome-server) — Express + MongoDB API
  (JWT-verified), Stripe Checkout (test mode), Gemini-powered assistant.
- **Design:** ink `#111111`, white, mist `#F3F4F6`, sky frame `#A9CBE5`,
  wood accent `#8A4F24`. Inter Tight. Fully responsive (360px → 1440px+),
  `prefers-reduced-motion` fallbacks, no horizontal scrolling on phones.

## Signature experiences

1. **Scroll-driven virtual home tour** — sticky full-screen stage, 7 rooms,
   photo markers, clickable stage rail, captions crossfade with scroll.
   `src/components/VirtualTour.tsx`
2. **Page-turning story book** — 3D sheets flip with scroll (or ← → keys /
   arrow buttons), spine shading, spread counter. `src/components/StoryBook.tsx`
3. **Shelf gallery** — real published properties on wooden shelves with a
   shared-layout detail modal (bottom sheet on mobile, focus-trapped, Esc to
   close). `src/components/ShelfGallery.tsx`

Both scroll experiences degrade to a readable static gallery/list when
`prefers-reduced-motion` is set (or JS is off), and content is never hidden
behind an animation.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in values (see below)
npm run dev                  # http://localhost:3000
```

The API server should be running too (see the server README). In local dev,
`NEXT_PUBLIC_API_URL` may be left empty — `next.config.mjs` then rewrites
`/api/*` to `http://localhost:4000`.

### Environment variables (`.env.local`)

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of `nenyahome-server` (empty in local dev → rewrite proxy) |
| `BETTER_AUTH_URL` | Public URL of this app (Better Auth runs here, same-origin cookie) |
| `BETTER_AUTH_SECRET` | Long random secret for auth cookies/JWT signing |
| `AUTH_JWT_ISSUER` | Must match the server's `AUTH_JWT_ISSUER` |
| `AUTH_JWT_AUDIENCE` | Must match the server's `AUTH_JWT_AUDIENCE` |
| `MONGODB_URI` | MongoDB Atlas (used by Better Auth adapter when set) |
| `NEXT_PUBLIC_ALLOW_DEMO_LOGIN` | `true` enables the one-tap demo accounts below |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Optional — enables real Google sign-in button |

Without `MONGODB_URI`, Better Auth falls back to a local demo mode backed by
the seeded data in `src/lib/data.ts`, so the whole UI still works end-to-end.

## Demo accounts (seeded, local/demo only)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@nenyahome.com` | `Admin#123` |
| Property Manager | `manager@nenyahome.com` | `Manager#123` |
| Property Manager 2 | `manager2@nenyahome.com` | `Manager#123` |
| Customer | `customer@nenyahome.com` | `Customer#123` |

These exist so every flow (booking lifecycle, manager approvals, payment
after stay, reviews) can be exercised instantly. In production with Better
Auth + MongoDB they are replaced by real registered accounts.

## Money rules (enforced by the server, mirrored in the UI)

- All prices are shown in **BDT (৳)**; the server alone computes
  `total = pricePerNight × nights`.
- For Stripe Checkout, BDT is converted at a documented internal rate:
  **1 USD = 120 BDT**, rounded to the nearest cent
  (`round(BDT / 120 × 100)` cents). Example: ৳25,500 → $212.50.
- "Pay Now" appears only for the booking owner, only after the stay is
  `completed`, and only while payment is `unpaid`. Revenue dashboards count
  **paid transactions only**.

## Pages & dashboards

Public: `/`, `/properties`, `/properties/[id]`, `/about`, `/contact`,
`/login`, `/register`, `/become-partner`, `/unauthorized`, custom 404 + error
boundary. Dashboards: `/dashboard/customer/*`, `/dashboard/manager/*`,
`/dashboard/admin/*` (21 routes) plus Stripe return pages under
`/dashboard/customer/payments/*`. The AI assistant ("NenyaHome Assistant")
lives on public pages and in the customer dashboard.

## Photo credits

All imagery comes from editable data (Admin → Site Content, manager property
images) — nothing is hot-linked from a copyrighted source. Seed photos are
free-to-use images served from `images.unsplash.com` (Unsplash License);
the exact URLs live in `src/lib/data.ts` (and mirror the server seed) so
every photo is replaceable from the dashboard. This also covers the home-page discovery sections (hotspot pins, day/night photo, lifestyle gallery) — their defaults live in `siteContent` in `src/lib/data.ts` and are managed under Admin → Site Content.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # serve the production build
npm run typecheck  # tsc --noEmit
npm run lint       # next lint
```
