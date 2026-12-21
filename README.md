# Miftari Vision — storefront + CMS

**Live demo:** https://ariongj.github.io/optika/ · CMS: https://ariongj.github.io/optika/admin

A complete, clickable web shop and back office for **Miftari Vision** (formerly Optika Miftari; Mitrovicë, Kosovo), rebuilt on the design and
architecture of the [Selca](https://ariongj.github.io/Selca/) build: warm paper palette, serif headings with an italic accent,
pill buttons, a full-bleed hero slider and a client-side CMS. The 2026 Miftari Vision identity (mark, Montserrat wordmark,
black / cream / gold) lives in `src/components/brand/Logo.tsx` and the brand colour setting. The frames in the shop are the store's
real stock — 339 frames from its 2026 product shoots (`src/data/frames.ts`, photos in `public/images/p`) — together with the
**virtual try-on** (live camera, photo and 3D, processed on the device).

- **Storefront** — home page (hero slider, categories, bestsellers, end-of-season offer with countdown, process, services,
  lookbook, FAQ, advice), catalogue with filters, product pages with lens choices (frame only / single vision / screen /
  progressive / prescription sun) and the **Kujdes+** add-on (12-month breakage cover), cart, checkout (cash on delivery, bank
  transfer, simulated card) with a prescription step, order confirmation, eye-exam booking, services, lookbook, about,
  contact, advice articles, CMS pages, search (products, pages and advice), wishlist and **Provo virtualisht**
  (`/provo-virtualisht`). Also:
  - **Rezervo termin** (`/rezervo`) — real slot booking (service → day → time → details) against the CMS opening hours and
    calendar, with an `.ics` calendar file on confirmation;
  - **Gjurmo porosinë** (`/gjurmo-porosine`) — order tracking by order number + e-mail/phone;
  - **Klinika Miftari** (`/klinika`) and **Optical Lab** (`/optical-lab`, with a B2B partner application);
  - **Udhëzuesi i lenteve** (`/lentet`) — opens on the lens simulator (look through the lens at street, driving and desk scenes, with and without glasses; 3D lens with thickness, weight and price per material; no frames in it; scenes are CC0 Poly Haven panoramas with path-traced objects, baked with `scripts/sim-bake`, then a traced lens map per prescription; a solved, illustrative progressive surface; 2D comparison as the no-WebGL fallback), coatings and prescription
    explainer; **Gjeni kornizën tuaj** (`/gjej-kornizen`) — a five-step frame-finder quiz with shareable results.
- **CMS** (`/admin`) — dashboard, orders, draft orders, returns, products, collections, inventory, purchasing, customers and
  segments, discounts and offer campaigns, homepage builder with live preview, slides and banners, pages, advice posts, lookbook,
  menus, media, appointments (eye exams, fittings, Klinika Miftari), B2B quotes for Optical Lab, markets, analytics, settings.
- **Languages** — Albanian (default) and English on the storefront. A third slot holds Serbian (Latin) and can be switched on in
  *Konfigurimet → Gjuhët*. The CMS itself is available in all three.

Everything runs in the browser (no backend). Data is kept in `localStorage`, and open tabs stay in sync, so an order placed in the
shop appears in the CMS straight away. Each visitor's browser keeps its own copy of the demo data.

**CMS demo login** (pre-filled): `admin@optikamiftari.com` / `miftari2026`

## Run it

Requirements: Node.js 20.19+ (tested with Node 24).

```bash
npm ci
```

```bash
npm run dev -- --port 4190
```

Open http://localhost:4190 — the CMS is at http://localhost:4190/admin. The camera mode of the virtual try-on needs `localhost` or
HTTPS.

Production build (static files in `dist/`):

```bash
npm run build
```

## Deploy

Every push to `main` builds the site with `BASE_PATH=/optika/` and publishes it to GitHub Pages
(`.github/workflows/pages.yml`). After the build, `scripts/prerender-meta.mjs` writes an HTML shell for every known route
with its own title, description, social preview image (`public/og/*.jpg`), canonical URL and JSON-LD, plus `sitemap.xml`
and `robots.txt`; `dist/404.html` stays the SPA fallback. For a root deployment (Vercel, Netlify or a custom domain) build
without `BASE_PATH` and set `SITE_URL`; `vercel.json` and `public/_redirects` handle client-side routes.

### Security headers and privacy

GitHub Pages cannot send custom response headers or change its TLS settings (HSTS there is GitHub's own). The build
therefore puts the Content-Security-Policy and Referrer-Policy in a `<meta>` on every page (`vite.config.ts`), and
`src/main.tsx` refuses to run inside another site's frame. The full header set — CSP with `frame-ancestors`,
`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` — is written to `dist/_headers`
(Cloudflare Pages, Netlify) and copied in `vercel.json`; behind a CDN such as Cloudflare in front of a custom domain,
add the same headers as response-header rules. The site sets no cookies and loads nothing from other hosts while
browsing; the only outside request is the form delivery to Web3Forms when `WEB3FORMS_KEY` is set. Anything optional
(analytics, the offer statistics switch in `src/lib/launch.ts`) needs an opt-in first, and the privacy notice
(*Faqe → Privatësia*) must be updated to match.

### The real shop (own domain, with a server)

The same code builds a server-backed shop (PHP 8.1+ and SQLite under `server/`) with staff accounts, orders and backups:
`node scripts/package-hostinger.mjs --site https://<domain>`. Step by step: [server/GO-LIVE.md](server/GO-LIVE.md).

## The previous PHP site

The earlier React + PHP version (Hostinger deployment with server-side accounts, orders and the staff portal) is preserved
unchanged on the [`hostinger-php`](https://github.com/ariongj/optika/tree/hostinger-php) branch.

## What is placeholder

- Frame prices: 184 come from the price written on the demo lens in the shoot photos; the other 155 (all 102 sunglasses
  and 53 untagged optical frames) are provisional — the median tag of the same brand, else a brand tier, else a flat price
  for unbranded frames — and carry the tag `cmimi-provizor` in the CMS. Brand and
  model are as printed on each frame (null when not legible). Stock levels are placeholders.
- Lens packages and their prices — based on the previous Optika catalogue; edit them in the CMS. The concept frames of the
  first demo (Prism M2, Vortex X1 …) are archived; old demo orders still refer to them.
- Orders, customers, bookings, quotes and staff — generated demo data (fictional names, `@example.com` addresses).
- E-mail address, NUI / TVSH numbers and bank account in *Konfigurimet* — samples to be replaced.
- Card payment is simulated; no card data is collected. The second store's address is not listed.
- The try-on frames are dimensional approximations built from the catalogue measurements, not product scans; PD and fit are
  confirmed in store.

## Tech

Vite · React 19 · TypeScript · Tailwind CSS v4 · React Router 7 · Zustand · Motion · Recharts · Lucide icons · three.js and
MediaPipe Face Landmarker (try-on, loaded only on that page) · Montserrat + JetBrains Mono fonts (self-hosted), logo and colours from the Miftari Vision Brand Guidelines 2026 (95% monochrome, 5% gold: `src/styles/app.css`, `src/components/brand/Logo.tsx`).

```
src/
  App.tsx              routes (storefront + /admin; CMS and try-on are code-split)
  lib/                 types, pricing (VAT, shipping zones, discounts), formatting, search
  i18n/                typed SQ / EN / SR dictionaries
  data/                catalogue, homepage sections, pages, posts, lookbook, demo orders and CMS data
  store/               zustand stores (db = CMS data, ui = cart/lang/session) + cross-tab sync
  components/          UI kit, logo, icons
  site/                storefront layout, sections, pages, virtual try-on
  admin/               CMS layout, components, pages
public/images/         WebP photography (+ -sm thumbnails)
public/mediapipe/      face-landmark model and WASM runtime for the try-on
```
