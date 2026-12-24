// Post-build: per-route HTML shells with their own <title>, description, Open Graph / Twitter tags, canonical URL and
// JSON-LD, plus sitemap.xml and robots.txt.
//
// GitHub Pages has no rewrites: unknown paths fall back to 404.html (the app shell) with HTTP 404. Writing
// <route>/index.html for every route known at build time makes shared links, previews and crawlers get a 200 and the
// right preview text. The data comes from the same seed the app uses (src/data/seed.ts, bundled for Node with Vite).
// Content created later in the CMS still opens through 404.html.
//
// usage (after `vite build`): node scripts/prerender-meta.mjs   env: BASE_PATH (default "/"), SITE_URL (origin)
// The second version of the demo (/optika/2/, see src/site/look/room.ts) is built with FILES_BASE=/optika/ too: its pages take
// photos and icons from the first one, name the first one's address as the real one and stay out of search engines.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { anatomyNoscript } from './anatomy-noscript.mjs';
import { makeFrame } from './openings/_frame.mjs';
import * as wall from './openings/wall.mjs';
import * as choose from './openings/choose.mjs';
import * as counter from './openings/counter.mjs';
import * as visit from './openings/visit.mjs';
import * as machine from './openings/machine.mjs';
import * as mirror from './openings/mirror.mjs';

const DIST = process.env.OUT_DIR || 'dist';
// Server-backed build (VITE_BACKEND=1): prices and stock are edited in the CMS after this build, so the static pages
// must not state them — a stale price in a search result is worse than none. The page itself shows the live price.
const LIVE_PRICES = process.env.VITE_BACKEND === '1';
const raw = (process.env.BASE_PATH ?? '/').trim();
const BASE = !raw || raw === '/' ? '/' : `/${raw.replace(/^\/+|\/+$/g, '')}/`;
const FILES = process.env.FILES_BASE ? `/${process.env.FILES_BASE.trim().replace(/^\/+|\/+$/g, '')}/` : BASE;
const SECOND = FILES !== BASE;
const ROOM = process.env.VITE_ROOM === 'white' ? 'white' : 'sand';
/** Is there such a file in public/ (dist holds a copy of it, except for the second version)? */
const hasFile = (rel) => fs.existsSync(path.join('public', rel));
const ORIGIN = (process.env.SITE_URL ?? 'https://ariongj.github.io').replace(/\/+$/, '');
// Seeded image paths may already carry the base (the vite config prefixes "/images/…" literals at build time).
const relative = (p) => (p ? (FILES !== '/' && p.startsWith(FILES) ? p.slice(FILES.length) : p).replace(/^\/+/, '') : '');
const abs = (p = '') => `${ORIGIN}${FILES}${relative(p)}`;

/* ---- load the seed data (TypeScript + "@/" aliases) through a tiny Vite SSR build ---- */
// (in this copy's own folder: node_modules may be shared between working copies that are built at the same time)
const tmp = path.join('.vite', 'optika-seed');
await build({
  logLevel: 'warn',
  publicDir: false,
  build: {
    ssr: true, outDir: tmp, emptyOutDir: true, minify: false, copyPublicDir: false,
    rollupOptions: { input: ['src/data/seed.ts', 'src/lib/publishing.ts', 'src/lib/offers.ts', 'src/site/look/photos.ts', 'src/site/components/anatomy/texts.ts'] },
  },
});
const { createSeed } = await import(pathToFileURL(path.resolve(tmp, 'seed.js')).href);
const { isOpen } = await import(pathToFileURL(path.resolve(tmp, 'publishing.js')).href);
const { offerState } = await import(pathToFileURL(path.resolve(tmp, 'offers.js')).href);
const { knownPhoto, besideAt } = await import(pathToFileURL(path.resolve(tmp, 'photos.js')).href);
const anatomyTexts = await import(pathToFileURL(path.resolve(tmp, 'texts.js')).href);
const db = createSeed(new Date());
const s = db.settings;

/* ---- helpers ---- */
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (v) =>
  String(v ?? '')
    .replace(/\*/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/^[>-]\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
const clip = (v, n = 158) => {
  const t = plain(v);
  return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…`;
};
const brand = s.companyName || 'Miftari Vision';
/** (a title written in the CMS may already carry the brand: not twice) */
const titled = (t) => (plain(t).includes(brand) ? plain(t) : `${plain(t)} · ${brand}`);
/** "Main — detail": the detail is dropped when the whole title would run past what results pages show (~65 chars). */
const fitTitle = (main, detail) => (detail && titled(`${main} — ${detail}`).length <= 65 ? `${main} — ${detail}` : main);
/** schema.org BreadcrumbList for a trail of [name, route] (route '' = home). */
const crumbs = (trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Ballina', ''], ...trail].map(([name, route], i) => ({ '@type': 'ListItem', position: i + 1, name: plain(name), item: abs(route ? `${route}/` : '') })),
});
const shell = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

const business = {
  '@context': 'https://schema.org',
  '@type': 'Optician',
  name: brand,
  url: abs(),
  image: abs('images/hero/optical.webp'),
  logo: abs('icon-512.png'),
  telephone: s.phone,
  email: s.email,
  priceRange: '€€',
  address: { '@type': 'PostalAddress', streetAddress: s.address, postalCode: '40000', addressLocality: s.city, addressCountry: 'XK' },
  openingHours: 'Mo-Sa 10:00-19:30',
  sameAs: s.instagram ? [`https://www.instagram.com/${s.instagram}/`] : [],
  parentOrganization: { '@type': 'Organization', name: s.legalName },
};

// The group: Miftari Vision Group (parent company) with three member companies — Klinika Miftari (clinic), Optika
// Miftari (optical boutique, the business above) and Optical Lab. Each company page says whose it is.
const address = business.address;
const parent = { '@type': 'Organization', name: s.legalName, url: abs('rreth-nesh/') };
const clinic = { '@type': 'MedicalClinic', name: 'Klinika Miftari', url: abs('klinika/'), image: abs('images/s/klinika.webp'), telephone: s.phone, address, medicalSpecialty: 'Optometric', parentOrganization: parent };
const lab = { '@type': 'Organization', name: 'Optical Lab', url: abs('optical-lab/'), image: abs('images/s/lab-polish.webp'), telephone: s.phone, address, parentOrganization: parent };
const group = {
  '@context': 'https://schema.org',
  ...parent,
  logo: abs('icon-512.png'),
  address,
  subOrganization: [
    { '@type': 'MedicalClinic', name: 'Klinika Miftari', url: clinic.url },
    { '@type': 'Optician', name: brand, url: business.url },
    { '@type': 'Organization', name: 'Optical Lab', url: lab.url },
  ],
};

/** route → { title, description, image, type?, noindex?, jsonld? } */
const pages = new Map();
const put = (route, meta) => pages.set(route, meta);

// Home: preload the first hero photo (portrait crop on phones) so it downloads in parallel with the JavaScript.
const hero = db.home.find((h) => h.enabled && h.type === 'hero');
// The home page shows the running slides of "Slideshow & banners"; one with dates or an offer may not run when the page is opened.
const firstSlide = db.placements
  .filter((p) => p.position === 'home-hero' && p.status === 'active' && !p.offerId && !p.startsAt && !p.endsAt)
  .sort((a, b) => a.order - b.order)[0];
const heroSlide = hero && (firstSlide ?? hero.data.slides?.[0]);
const heroImg = heroSlide?.image;
const heroRel = relative(heroImg);
// (as in src/site/sections/Hero.tsx: the slide's own photo for phones, else the portrait crop of a bundled one)
const heroPortrait = relative(heroSlide?.imageMobile) || (/^images\/hero\/[^/]+\.webp$/.test(heroRel) ? heroRel.replace(/\.webp$/, '-m.webp') : '');
const heroFocal = heroSlide?.focal && `${Math.round(heroSlide.focal.x)}% ${Math.round(heroSlide.focal.y)}%`;
const heroPreload = heroRel
  ? heroPortrait && hasFile(heroPortrait)
    ? [
        `<link rel="preload" as="image" href="${FILES}${heroPortrait}" media="(max-width: 767px)" fetchpriority="high" />`,
        `<link rel="preload" as="image" href="${FILES}${heroRel}" media="(min-width: 768px)" fetchpriority="high" />`,
      ]
    : [`<link rel="preload" as="image" href="${FILES}${heroRel}" fetchpriority="high" />`]
  : [];
put('', { title: s.seo.title, description: s.seo.description, image: '/images/hero/optical.webp', jsonld: business, raw: true, preload: heroPreload });
const STATIC = [
  ['produktet', 'Produktet — syze optike, syze dielli dhe lente', 'Korniza optike dhe syze dielli në titan dhe acetat, lente me recetë nga laboratori ynë. Dërgesë në gjithë Kosovën.', '/images/cat/optike.webp'],
  ['sherbimet', 'Shërbimet — kontroll i syve, laborator dhe klinikë', 'Kontroll profesional i syve, matje e PD-së dhe përshtatje, lente nga laboratori ynë, riparime, Klinika Miftari dhe Optical Lab për optikat.', '/images/s/kontrolli.webp'],
  ['lookbook', 'Lookbook — fytyra, dritë dhe stil', 'Fushatat dhe fotografitë editoriale të Miftari Vision — nga Mitrovica deri në Rugovë.', '/images/lookbook/riviera.webp'],
  ['rreth-nesh', 'Rreth nesh — 30 vjet traditë familjare', 'Miftari Vision: optikë familjare nga Mitrovica me laborator optik dhe Klinikën Miftari — qartësi, brez pas brezi.', '/images/hero/family.webp'],
  ['kontakt', 'Kontakt — Mbretëresha Teutë 182, Mitrovicë', `Na telefononi në ${s.phone}, na shkruani në WhatsApp ose ejani në optikë. Hën–Sht 10:00–19:30.`, '/images/misc/contact.webp'],
  ['keshilla', 'Këshilla për syzet dhe shëndetin e syve', 'Si ta lexoni recetën, çfarë është PD, lentet progresive, lentet për ekran dhe më shumë — të shpjeguara thjesht.', '/images/misc/lens.webp'],
  ['provo-virtualisht', 'Provo virtualisht — syzet në fytyrën tuaj', 'Provoni kornizat me kamerën live, me një foto ose në 3D. Imazhi përpunohet vetëm në pajisjen tuaj.', '/images/hero/sun.webp'],
  ['matja-pd', 'Matja e PD-së me kamerë — distanca pupilare', 'Matni distancën pupilare (PD) me kamerën e telefonit ose kompjuterit. Vlerë orientuese; imazhi përpunohet vetëm në pajisjen tuaj. Matja e saktë në optikë është falas.', '/images/misc/lens.webp'],
  ['klinika', 'Klinika Miftari — kujdes specialistik për sytë', 'Konsulta specialistike dhe vlerësim për sytë në Klinikën Miftari, Mitrovicë. Rezervoni termin online ose me telefon.', '/images/s/klinika.webp'],
  ['optical-lab', 'Optical Lab — lente me recetë dhe partneritet B2B', 'Laboratori optik i Miftari Vision Group: punim, centrim, montim dhe kontroll i lenteve me recetë — edhe për optikat partnere në Kosovë dhe BE.', '/images/s/lab-polish.webp'],
  ['lentet', 'Udhëzuesi i lenteve — zgjidhni lentet e duhura', 'Njëvizore, progresive, për ekran, fotokromatike apo me dioptri dielli? Gjeni lentet dhe indeksin e duhur për recetën tuaj.', '/images/misc/lens.webp'],
  ['gjej-kornizen', 'Gjeni kornizën tuaj — kuiz i shpejtë', 'Pesë pyetje për formën e fytyrës, stilin dhe madhësinë — dhe tri korniza që ju shkojnë, me provë virtuale.', '/images/cat/optike.webp'],
  ['syze-inteligjente', 'Syze inteligjente Ray-Ban Meta dhe Oakley Meta', 'Syze me kamerë, audio dhe asistent zanor. Provojini te Miftari Vision në Mitrovicë; lente me dioptri nga laboratori ynë, kur modeli e lejon. Çmimi dhe disponueshmëria sipas kërkesës.', '/images/smart/hero.webp'],
  ['rezervo', 'Rezervo kontrollin e syve', 'Zgjidhni shërbimin, ditën dhe orën — kontroll i syve, përshtatje, lente kontakti ose konsultë në Klinikën Miftari.', '/images/hero/exam.webp'],
];
for (const [r, t, d, img] of STATIC) put(r, { title: t, description: d, image: img });
pages.get('rreth-nesh').jsonld = group;
pages.get('klinika').jsonld = { '@context': 'https://schema.org', ...clinic };
pages.get('optical-lab').jsonld = { '@context': 'https://schema.org', ...lab };

// Every page is a lazy chunk. Preload it from the HTML so the download starts while the main bundle is still arriving:
// main.tsx waits for it, so the first thing React draws is the whole page. Smart glasses also has its live 3D model
// preloaded, because the glasses have no still image to show first.
const manifestPath = path.join(DIST, '.vite', 'manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const shellSource = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
function chunkLinks(sources) {
  const files = new Set();
  const css = new Set();
  const walk = (key) => {
    const e = manifest[key];
    if (!e || files.has(e.file)) return;
    files.add(e.file);
    (e.css ?? []).forEach((c) => css.add(c));
    (e.imports ?? []).forEach(walk);
  };
  sources.forEach(walk);
  return [
    ...[...files].filter((f) => !shellSource.includes(f)).map((f) => `<link rel="modulepreload" crossorigin href="${BASE}${f}" />`),
    ...[...css].filter((c) => !shellSource.includes(c)).map((c) => `<link rel="preload" as="style" crossorigin href="${BASE}${c}" />`),
  ];
}
/** First path segment → page source (mirrors src/site/pages/lazy.ts). */
const PAGE_SOURCE = {
  '': 'Home', produktet: 'Shop', produkt: 'ProductPage', shporta: 'CartPage', pagesa: 'Checkout', porosia: 'OrderSuccess', sherbimet: 'Services',
  lookbook: 'Projects', 'rreth-nesh': 'About', kontakt: 'Contact', faqe: 'CmsPageView', kerko: 'SearchPage', 'te-preferuarat': 'Wishlist',
  koleksioni: 'CollectionPage', oferta: 'OfferPage', klinika: 'Clinic', 'optical-lab': 'OpticalLab', lentet: 'LensGuide', 'gjej-kornizen': 'FrameFinder',
  rezervo: 'BookingPage', 'gjurmo-porosine': 'OrderTracking', 'provo-virtualisht': 'TryOn', 'syze-inteligjente': 'SmartGlasses', 'matja-pd': 'PdMeasure',
};
function pageChunkLinks(route) {
  const [first, second] = route.split('/');
  const name = first === 'keshilla' ? (second ? 'PostPage' : 'Blog') : PAGE_SOURCE[first];
  const extra = first === 'syze-inteligjente' ? ['src/site/components/smart/three/SmartGlasses3D.tsx', 'src/site/components/smart/three/engine.ts'] : [];
  return name ? chunkLinks([`src/site/pages/${name}.tsx`, ...extra]) : [];
}
for (const [r, t] of [['shporta', 'Shporta'], ['pagesa', 'Pagesa'], ['kerko', 'Kërko'], ['te-preferuarat', 'Të preferuarat'], ['gjurmo-porosine', 'Gjurmo porosinë'], ['admin', 'CMS'], ['admin/login', 'Hyrje në CMS']])
  put(r, { title: t, description: s.seo.description, image: '/images/hero/optical.webp', noindex: true });

const catName = new Map(db.categories.map((c) => [c.id, c.name.sq]));
for (const c of db.categories)
  put(`produktet/${c.slug}`, { title: fitTitle(c.name.sq, c.tagline.sq), description: c.description.sq, image: c.image, jsonld: crumbs([['Produktet', 'produktet'], [c.name.sq, `produktet/${c.slug}`]]) });
const catSlug = new Map(db.categories.map((c) => [c.id, c.slug]));
// Frames photographed in several colours can share the same short text: those descriptions start with the product's
// own name, so no two pages hand search engines the same summary.
const shortCount = new Map();
for (const p of db.products) shortCount.set(plain(p.short.sq), (shortCount.get(plain(p.short.sq)) ?? 0) + 1);
for (const p of db.products.filter((x) => x.status === 'active' && (x.channels ?? ['online']).includes('online'))) {
  const price = p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price; // as the page shows it (basePrice)
  // "price on request" listings (smart glasses): no price in the text and no Offer in the structured data
  const onRequest = !!p.quoteOnly && !(p.price > 0);
  put(`produkt/${p.slug}`, {
    title: p.seo?.title || fitTitle(p.name.sq, catName.get(p.categoryId)),
    description: p.seo?.description || `${shortCount.get(plain(p.short.sq)) > 1 ? `${plain(p.name.sq)}. ` : ''}${plain(p.short.sq)} ${onRequest ? 'Çmimi sipas kërkesës' : LIVE_PRICES ? '' : `${price} €`} · ${brand}, Mitrovicë.`.replace(/\s+·/, ' ·'),
    image: p.images[0],
    type: 'product',
    jsonld: [{
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name.sq,
      sku: p.sku,
      brand: { '@type': 'Brand', name: p.vendor || brand },
      description: plain(p.description.sq),
      image: p.images.map((i) => abs(i)),
      category: catName.get(p.categoryId),
      ...(onRequest || LIVE_PRICES ? {} : { offers: {
        '@type': 'Offer',
        price: String(price),
        priceCurrency: 'EUR',
        availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
        url: abs(`produkt/${p.slug}`),
        seller: { '@type': 'Organization', name: brand },
      } }),
    }, crumbs([...(catSlug.has(p.categoryId) ? [[catName.get(p.categoryId), `produktet/${catSlug.get(p.categoryId)}`]] : []), [p.name.sq, `produkt/${p.slug}`]])],
  });
}
for (const c of db.collections.filter((x) => x.published)) put(`koleksioni/${c.slug}`, { title: c.seo?.title || c.title.sq, description: c.seo?.description || c.description.sq, image: c.image });
// (only offers running now: a coming one is not announced before its time, a paused or ended one is not on offer)
for (const o of db.offers.filter((x) => offerState(x) === 'active')) put(`oferta/${o.slug}`, { title: o.landing?.title?.sq || o.name.sq, description: o.landing?.text?.sq || o.description.sq, image: o.image });
// (hidden pages and articles open by their address, but search engines are not sent there; scheduled ones are not out yet)
for (const pg of db.pages.filter((x) => isOpen(x))) put(`faqe/${pg.slug}`, { title: pg.seo?.title || pg.title.sq, description: pg.seo?.description || pg.body.sq, image: '/images/misc/contact.webp', noindex: pg.hidden });
for (const po of db.posts.filter((x) => isOpen(x)))
  put(`keshilla/${po.slug}`, {
    noindex: po.hidden,
    title: po.seo?.title || po.title.sq,
    description: po.seo?.description || po.excerpt.sq,
    image: po.cover,
    type: 'article',
    lastmod: String(po.publishedAt ?? '').slice(0, 10),
    jsonld: [{
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: plain(po.title.sq),
      description: plain(po.excerpt.sq),
      image: abs(po.cover),
      datePublished: po.publishedAt,
      author: { '@type': 'Organization', name: po.author || brand },
      publisher: { '@type': 'Organization', name: brand, logo: { '@type': 'ImageObject', url: abs('icon-512.png') } },
    }, crumbs([['Këshilla', 'keshilla'], [po.title.sq, `keshilla/${po.slug}`]])],
  });

/** Prefer the 1200×630 JPG made for link previews (public/og/<dir>-<name>.jpg) over the WebP page image. */
function ogImage(img) {
  const rel = relative(img);
  const m = rel.match(/^images\/(.+)\.webp$/);
  const og = m ? `og/${m[1].replace(/\//g, '-')}.jpg` : null;
  return og && hasFile(og) ? abs(og) : abs(rel);
}

// the home page's exploded pair of glasses, for a browser without JavaScript
const anatomy = db.home.find((h) => h.enabled && h.type === 'anatomy');
const homeNoscript = anatomy ? anatomyNoscript({ data: anatomy.data, texts: anatomyTexts.ANATOMY, steps: anatomyTexts.EXPLAINED, shop: s, base: FILES }) : '';

/* ---- write shells ---- */
function render(route, m, shellFor = route) {
  const { opening, css, html } = firstScreen(shellFor);
  const url = abs(route ? `${route}/` : '');
  // a long title (an article's) keeps its own words rather than losing them to the brand name at the cut-off
  const title = m.raw || titled(m.title).length > 70 ? plain(m.title) : titled(m.title);
  const desc = clip(m.description);
  const image = ogImage(m.image || '/images/hero/optical.webp');
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    m.noindex || SECOND ? '<meta name="robots" content="noindex, follow" />' : '<meta name="robots" content="index, follow" />',
    `<meta property="og:site_name" content="${esc(brand)}" />`,
    `<meta property="og:locale" content="sq_AL" />`,
    `<meta property="og:type" content="${m.type === 'article' ? 'article' : m.type === 'product' ? 'product' : 'website'}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    ...(m.preload ?? opening?.preload(shellFor, ctx) ?? []),
    ...(shellFor === '404' ? [] : pageChunkLinks(route)),
    ...[m.jsonld ?? []].flat().map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
  ]
    .filter(Boolean)
    .join('\n    ');
  return shell
    .replace(/\s*<title>[\s\S]*?<\/title>/, '')
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace(/\s*<meta property="og:[^>]*>/g, '')
    .replace(/\s*<meta name="twitter:[^>]*>/g, '')
    .replace(/\s*<link rel="canonical"[^>]*>/, '')
    .replace(/\s*<meta name="robots"[^>]*>/, '')
    .replace('body{margin:0;background:#fafafa}', css)
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${html}</div>${shellFor === '' ? homeNoscript : ''}`);
}

/*
 * Static first screen inside #root, painted before any JavaScript runs (React replaces it on mount): the announcement
 * line, the header, the black bar of phones and what the page opens on, each exactly where the real page draws it. A phone
 * on a slow network sees the page at once instead of a blank screen, and nothing moves when React takes over. The drawings
 * are in scripts/openings: the frame and the home page in _frame.mjs, every other page in the module of its group.
 */
// (the script runs from the project root; the output folder may be anywhere)
const logoSource = fs.readFileSync('src/components/brand/Logo.tsx', 'utf8');
const logoPath = (name) => logoSource.match(new RegExp(`const ${name} = '([^']+)'`))[1];
const frame = makeFrame({ logo: ['ARCH', 'LENS_L', 'LENS_R', 'WORDMARK'].map((n) => `<path d="${logoPath(n)}"/>`).join(''), room: ROOM });
const OPENINGS = [wall, choose, counter, visit, machine, mirror];
/** A picture's path inside the output folder, without the base; '' when it is not there (an uploaded or outside one). */
const relOf = (src) => {
  const rel = relative(src);
  return rel && hasFile(rel) ? rel : '';
};
/** Which part of a photo is shown beside the words of an opening, from 1024 px (object-position; src/site/look/photos.ts). */
const atBeside = (src) => (knownPhoto(src) ? besideAt(knownPhoto(src)) : '50% 20%');
/** What the modules in scripts/openings get to know about the shop. */
const ctx = {
  base: BASE,
  db,
  esc,
  page: frame.page,
  beside: atBeside,
  img: (src) => (relOf(src) ? `${FILES}${relOf(src)}` : ''),
  /** The picture a page opens with, fetched from the HTML: nothing else finds it until the JavaScript has run. */
  preloadImage: (src, media) => (relOf(src) ? [`<link rel="preload" as="image" href="${FILES}${relOf(src)}"${media ? ` media="${media}"` : ''} fetchpriority="high" />`] : []),
  category: (route) => db.categories.find((c) => `produktet/${c.slug}` === route),
  product: (route) => productOf.get(route),
  /** a smart glasses product: it has a page of its own kind (src/site/look/machine/SmartProduct.tsx) */
  smart: (route) => {
    const p = productOf.get(route);
    return p?.categoryId === 'cat-smart' && !!p.quoteOnly && !(p.price > 0);
  },
};
const productOf = new Map(db.products.map((p) => [`produkt/${p.slug}`, p]));

/** The first screen of a page: who draws it, its rules and its HTML. */
function firstScreen(route) {
  if (route === '' && heroRel)
    return {
      css: frame.css + frame.homeCss,
      html: frame.home({ src: `${FILES}${heroRel}`, portrait: heroPortrait && hasFile(heroPortrait) ? `${FILES}${heroPortrait}` : '', at: heroFocal, atWide: heroFocal ?? atBeside(heroImg), across: !!knownPhoto(heroImg)?.quiet, quiet: heroFocal ?? knownPhoto(heroImg)?.quiet, after: withoutScript() }),
    };
  // the CMS has a frame of its own: nothing of the shop's is drawn before it
  if (route === 'admin' || route.startsWith('admin/')) return { css: frame.css, html: frame.load };
  for (const opening of OPENINGS) {
    const html = opening.html(route, ctx);
    if (html !== null) return { opening, css: frame.css + opening.css, html };
  }
  return { css: frame.css, html: frame.page() };
}

/*
 * The homepage without JavaScript: what the first slide says, over its photo, then the services, the address and the phone,
 * all from the shop's own data. Browsers that run the app never build this. In Albanian: the page can't read a choice.
 */
function withoutScript() {
  const t = (v) => esc(typeof v === 'string' ? v : (v?.sq ?? '')).trim();
  const rich = (v) => t(v).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const slide = firstSlide ?? hero?.data.slides?.[0];
  const s = db.settings;
  const services = db.home.find((h) => h.enabled && h.type === 'services')?.data;
  const tel = (n) => String(n).replace(/[^+\d]/g, '');
  const css = [
    '.sh-load{display:none}',
    '.sh-n,.sh-n *{box-sizing:border-box;margin:0}.sh-n{font:400 16px/1.6 "Montserrat Variable",system-ui,sans-serif;color:#111111}.sh-n em{font-style:normal;color:#a67c00}',
    '.sh-n a{display:inline-flex;align-items:center;min-height:48px;padding:0 22px;border-radius:99px;font-weight:600;text-decoration:none;background:#111111;color:#fafafa}',
    '.sh-n1{position:absolute;inset:32px 0 auto;height:calc(100svh - 32px);min-height:560px;max-height:1100px;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:20px;width:100%;max-width:1680px;margin:0 auto!important;padding:0 16px 104px;color:#fff}.sh-n1 em{color:#d4af37}',
    '.sh-n1 h1{max-width:12ch;font-size:clamp(48px,8.6vw,150px);line-height:.98;letter-spacing:-.04em;font-weight:800}.sh-n1 p{max-width:44ch}.sh-n1 a{background:#d4af37;color:#111111}',
    '.sh-n2{display:grid;gap:40px;max-width:1680px;margin:0 auto!important;padding:56px 16px}.sh-n2 h2{font-size:clamp(34px,5.6vw,80px);line-height:1.02;letter-spacing:-.04em;font-weight:800}',
    '.sh-n2 ul{list-style:none;padding:0;margin-top:20px}.sh-n2 li{padding:14px 0;border-top:1px solid #e5e5e5}.sh-n2 p{margin:12px 0}',
    '@media(min-width:1024px){.sh-n1{color:#0d0d0d}.sh-n1 h1{font-size:clamp(48px,6.4vw,110px)}.sh-n1 em{color:inherit;border-bottom:.08em solid #d4af37}.sh-n1 p{max-width:34ch}.sh-n1 h1{max-width:7ch}}@media(min-width:768px){.sh-n1,.sh-n2{padding-left:32px;padding-right:32px}}@media(min-width:1024px){.sh-n1,.sh-n2{padding-left:48px;padding-right:48px}.sh-n1{padding-bottom:64px}.sh-n2{grid-template-columns:1.2fr 1fr;gap:64px;padding-top:88px;padding-bottom:88px}}',
  ].join('');
  return (
    `<noscript><style>${css}</style><div class="sh-n"><div class="sh-n1">${slide ? `<h1>${rich(slide.title)}</h1><p>${rich(slide.text ?? slide.subtitle)}</p>` : ''}<a href="tel:${tel(s.phone)}">${t(s.phone)}</a></div><div class="sh-n2">` +
    (services ? `<div><h2>${rich(services.title)}</h2><ul>${services.items.map((i) => `<li><b>${t(i.title)}</b><br>${t(i.text)}</li>`).join('')}</ul></div>` : '') +
    `<div><h2>${esc(brand)}</h2><p>${[t(s.address), t(s.city)].filter(Boolean).join(', ')}<br>${t(s.hours)}<br>${t(s.email)}</p><p>Dyqani online ka nevojë për JavaScript. Na telefononi ose na vizitoni në optikë.</p></div></div></div></noscript>`
  );
}

let n = 0;
for (const [route, meta] of pages) {
  const dir = route ? path.join(DIST, ...route.split('/')) : DIST;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), render(route, meta));
  n++;
}
// Fallback for anything unknown (CMS-created pages, typos): generic shell, not indexed.
fs.writeFileSync(
  path.join(DIST, '404.html'),
  render('', { ...pages.get(''), noindex: true, preload: [] }, '404'),
);

// <lastmod> only where the date is real (an article's publication date): a build date on every URL would tell search
// engines that everything changed on every release, and they learn to ignore the field.
// (the second version has no sitemap and no robots.txt: the first one's speak for the site)
const urls = SECOND ? [] : [...pages].filter(([, m]) => !m.noindex).map(([r, m]) => ({ loc: abs(r ? `${r}/` : ''), lastmod: /^\d{4}-\d{2}-\d{2}$/.test(m.lastmod ?? '') ? m.lastmod : '' }));
if (!SECOND) fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`,
);
// The CMS is not blocked here: its pages say noindex themselves (and the server adds X-Robots-Tag), which a crawler can
// only read if it may fetch them. The API is not a page.
if (!SECOND) fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\n${LIVE_PRICES ? `Disallow: ${BASE}api/\n` : ''}Allow: /\n\nSitemap: ${abs('sitemap.xml')}\n`);
fs.rmSync(tmp, { recursive: true, force: true });
fs.rmSync(path.join(DIST, '.vite'), { recursive: true, force: true }); // the build manifest isn't part of the site
console.log(`prerender-meta: ${n} route shells, ${urls.length} URLs in sitemap.xml, robots.txt, 404.html`);
