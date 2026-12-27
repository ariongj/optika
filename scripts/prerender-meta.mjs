// Post-build: per-route HTML shells with their own <title>, description, Open Graph / Twitter tags, canonical URL and
// JSON-LD, plus sitemap.xml and robots.txt.
//
// GitHub Pages has no rewrites: unknown paths fall back to 404.html (the app shell) with HTTP 404. Writing
// <route>/index.html for every route known at build time makes shared links, previews and crawlers get a 200 and the
// right preview text. The data comes from the same seed the app uses (src/data/seed.ts, bundled for Node with Vite).
// Content created later in the CMS still opens through 404.html.
//
// usage (after `vite build`): node scripts/prerender-meta.mjs   env: BASE_PATH (default "/"), SITE_URL (origin)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { anatomyNoscript } from './anatomy-noscript.mjs';

const DIST = process.env.OUT_DIR || 'dist';
// Server-backed build (VITE_BACKEND=1): prices and stock are edited in the CMS after this build, so the static pages
// must not state them — a stale price in a search result is worse than none. The page itself shows the live price.
const LIVE_PRICES = process.env.VITE_BACKEND === '1';
const raw = (process.env.BASE_PATH ?? '/').trim();
const BASE = !raw || raw === '/' ? '/' : `/${raw.replace(/^\/+|\/+$/g, '')}/`;
const ORIGIN = (process.env.SITE_URL ?? 'https://ariongj.github.io').replace(/\/+$/, '');
// Shareable photo comparison for the public demo only. Never include a
// second copy of the catalogue in the shop's server-backed installation.
if (!LIVE_PRICES && ORIGIN === 'https://ariongj.github.io' && BASE === '/optika/') {
  const { buildComparison } = await import('./preview-sun.mjs');
  await buildComparison(path.join(DIST, 'Miftari-3D.html'));
}
// Seeded image paths may already carry the base (the vite config prefixes "/images/…" literals at build time).
const abs = (p = '') => `${ORIGIN}${BASE}${(BASE !== '/' && p.startsWith(BASE) ? p.slice(BASE.length) : p).replace(/^\/+/, '')}`;

/* ---- load the seed data (TypeScript + "@/" aliases) through a tiny Vite SSR build ---- */
const tmp = path.join('node_modules', '.optika-seed');
await build({
  logLevel: 'warn',
  publicDir: false,
  build: {
    ssr: true, outDir: tmp, emptyOutDir: true, minify: false, copyPublicDir: false,
    rollupOptions: { input: ['src/data/seed.ts', 'src/lib/publishing.ts', 'src/lib/offers.ts', 'src/site/components/anatomy/texts.ts'] },
  },
});
const { createSeed } = await import(pathToFileURL(path.resolve(tmp, 'seed.js')).href);
const { isOpen } = await import(pathToFileURL(path.resolve(tmp, 'publishing.js')).href);
const { offerState } = await import(pathToFileURL(path.resolve(tmp, 'offers.js')).href);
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
const heroImg = hero && (firstSlide ?? hero.data.slides?.[0])?.image;
const heroRel = heroImg ? (BASE !== '/' && heroImg.startsWith(BASE) ? heroImg.slice(BASE.length) : heroImg).replace(/^\/+/, '') : '';
const heroPortrait = /^images\/hero\/[^/]+\.webp$/.test(heroRel) ? heroRel.replace(/\.webp$/, '-m.webp') : '';
const heroPreload = heroRel
  ? heroPortrait && fs.existsSync(path.join(DIST, heroPortrait))
    ? [
        `<link rel="preload" as="image" href="${BASE}${heroPortrait}" media="(max-width: 767px)" fetchpriority="high" />`,
        `<link rel="preload" as="image" href="${BASE}${heroRel}" media="(min-width: 768px)" fetchpriority="high" />`,
      ]
    : [`<link rel="preload" as="image" href="${BASE}${heroRel}" fetchpriority="high" />`]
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
// main.tsx waits for it, so the first thing React draws is the whole page. The live 3D model of the smart glasses is not
// named here: the HTML cannot know who saves data (they get a still), so the page asks for it itself (smart/Stage.tsx).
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
  return name ? chunkLinks([`src/site/pages/${name}.tsx`]) : [];
}
/** The picture a page opens with, fetched from the HTML: nothing else finds it until the JavaScript has run. */
const inDist = (src) => {
  const rel = (BASE !== '/' && src.startsWith(BASE) ? src.slice(BASE.length) : src).replace(/^\/+/, '');
  return rel && fs.existsSync(path.join(DIST, rel)) ? rel : '';
};
const openingImage = (src, media) => {
  const rel = inDist(src);
  return rel ? [`<link rel="preload" as="image" href="${BASE}${rel}"${media ? ` media="${media}"` : ''} fetchpriority="high" />`] : [];
};
/** The categories' own photos and the wide ones their banner shows from 640 px (`OWN` in src/site/components/shop/ShopHeader.tsx). */
const WIDE = {
  'images/cat/optike.webp': { wide: '/images/lookbook/optical-portrait.webp', at: '50% 16%' },
  'images/cat/dielli.webp': { wide: '/images/lookbook/sun-portrait.webp', at: '50% 16%' },
  'images/cat/lente.webp': { wide: '/images/misc/lens.webp', at: '50% 30%', narrow: true },
};
const wideOf = (image) => { const own = WIDE[inDist(image)]; return own && inDist(own.wide) ? own : undefined; };
const isSmart = (image) => /\/images\/(?:smart\/|cat\/smart)/.test(image);
const smallOf = (image) => image.replace(/\.webp$/, '-sm.webp');
const bannerImage = (image) => {
  const wide = wideOf(image)?.wide ?? (isSmart(image) ? image : '');
  return wide ? [...openingImage(isSmart(image) ? smallOf(image) : image, '(max-width: 639px)'), ...openingImage(wide, '(min-width: 640px)')] : openingImage(image);
};
pages.get('lentet').preload = openingImage('/images/sim/street-poster.webp');
pages.get('sherbimet').preload = openingImage('/images/hero/exam.webp');
for (const [r, t] of [['shporta', 'Shporta'], ['pagesa', 'Pagesa'], ['kerko', 'Kërko'], ['te-preferuarat', 'Të preferuarat'], ['gjurmo-porosine', 'Gjurmo porosinë'], ['admin', 'CMS'], ['admin/login', 'Hyrje në CMS']])
  put(r, { title: t, description: s.seo.description, image: '/images/hero/optical.webp', noindex: true });

const catName = new Map(db.categories.map((c) => [c.id, c.name.sq]));
/** Product route → its first photo (file path inside dist) and whether a thumbnail strip stands beside it. */
const productPhoto = new Map();
for (const c of db.categories)
  put(`produktet/${c.slug}`, { title: fitTitle(c.name.sq, c.tagline.sq), description: c.description.sq, image: c.image, preload: bannerImage(c.image), jsonld: crumbs([['Produktet', 'produktet'], [c.name.sq, `produktet/${c.slug}`]]) });
const catSlug = new Map(db.categories.map((c) => [c.id, c.slug]));
// Frames photographed in several colours can share the same short text: those descriptions start with the product's
// own name, so no two pages hand search engines the same summary.
const shortCount = new Map();
for (const p of db.products) shortCount.set(plain(p.short.sq), (shortCount.get(plain(p.short.sq)) ?? 0) + 1);
for (const p of db.products.filter((x) => x.status === 'active' && (x.channels ?? ['online']).includes('online'))) {
  const price = p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price; // as the page shows it (basePrice)
  // "price on request" listings (smart glasses): no price in the text and no Offer in the structured data
  const onRequest = !!p.quoteOnly && !(p.price > 0);
  const firstRel = (BASE !== '/' && (p.images[0] ?? '').startsWith(BASE) ? p.images[0].slice(BASE.length) : (p.images[0] ?? '')).replace(/^\/+/, '');
  if (firstRel && fs.existsSync(path.join(DIST, firstRel))) productPhoto.set(`produkt/${p.slug}`, { rel: firstRel, many: p.images.length > 1 });
  put(`produkt/${p.slug}`, {
    title: p.seo?.title || fitTitle(p.name.sq, catName.get(p.categoryId)),
    description: p.seo?.description || `${shortCount.get(plain(p.short.sq)) > 1 ? `${plain(p.name.sq)}. ` : ''}${plain(p.short.sq)} ${onRequest ? 'Çmimi sipas kërkesës' : LIVE_PRICES ? '' : `${price} €`} · ${brand}, Mitrovicë.`.replace(/\s+·/, ' ·'),
    image: p.images[0],
    preload: p.images[0] ? openingImage(p.images[0]) : [],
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
    preload: openingImage(po.cover),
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
  const rel = (BASE !== '/' && img.startsWith(BASE) ? img.slice(BASE.length) : img).replace(/^\/+/, '');
  const m = rel.match(/^images\/(.+)\.webp$/);
  const og = m ? `og/${m[1].replace(/\//g, '-')}.jpg` : null;
  return og && fs.existsSync(path.join(DIST, og)) ? abs(og) : abs(rel);
}

// the home page's exploded pair of glasses, for a browser without JavaScript
const anatomy = db.home.find((h) => h.enabled && h.type === 'anatomy');
const homeNoscript = anatomy ? anatomyNoscript({ data: anatomy.data, texts: anatomyTexts.ANATOMY, steps: anatomyTexts.EXPLAINED, shop: s, base: BASE }) : '';

/* ---- write shells ---- */
function render(route, m, shellFor = route) {
  const url = abs(route ? `${route}/` : '');
  // a long title (an article's) keeps its own words rather than losing them to the brand name at the cut-off
  const title = m.raw || titled(m.title).length > 70 ? plain(m.title) : titled(m.title);
  const desc = clip(m.description);
  const image = ogImage(m.image || '/images/hero/optical.webp');
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    m.noindex ? '<meta name="robots" content="noindex, follow" />' : '<meta name="robots" content="index, follow" />',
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
    ...(m.preload ?? []),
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
    .replace('body{margin:0;background:#fafafa}', SHELL_CSS)
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${appShell(shellFor)}</div>${shellFor === '' ? homeNoscript : ''}`);
}

/*
 * Static first screen inside #root, painted before any JavaScript runs (React replaces it on mount): the announcement
 * strip, the header laid out as the real one (src/site/layout/Header.tsx), the colour the page opens on and, on the
 * homepage, the first hero photo exactly where the real hero draws it (portrait crop on phones). A phone on a slow network
 * sees the page at once instead of a blank screen, and the header doesn't move when React takes over. The words in the
 * header depend on the visitor's language, which this page can't read (no inline script), so they come with React.
 */
// (the script runs from the project root; the output folder may be anywhere)
const logoSource = fs.readFileSync('src/components/brand/Logo.tsx', 'utf8');
const logoPath = (name) => logoSource.match(new RegExp(`const ${name} = '([^']+)'`))[1];
const LOGO =
  '<svg class="sh-logo" viewBox="0 0 1557 274">' +
  ['ARCH', 'LENS_L', 'LENS_R', 'WORDMARK'].map((n) => `<path d="${logoPath(n)}"/>`).join('') +
  '</svg>';
const icon = (body) => `<svg viewBox="0 0 24 24">${body}</svg>`;
const MENU = icon('<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>');
const SEARCH = icon('<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>');
const HEART = icon('<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>');
const BAG = icon('<path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>');
const SHELL_CSS = [
  'body{margin:0;background:#fafafa}',
  '.sh-bar{height:36px;background:#111111}',
  // content-box: 76px + the 1px border, as the real header — also once the app stylesheet (border-box everywhere) has
  // arrived but React hasn't mounted yet, so what stands below the header doesn't move by a pixel in between
  '.sh-h{box-sizing:content-box;height:76px;border-bottom:1px solid rgb(229 229 229/.8);color:#111111}',
  '.sh-over{position:absolute;inset:36px 0 auto;z-index:1;border-color:transparent;color:#fff}',
  '.sh-c{box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;max-width:1320px;height:76px;margin:0 auto;padding:0 16px}',
  '.sh-logo{display:block;flex:none;height:28px;fill:currentColor}@media(min-width:360px){.sh-logo{height:30px}}',
  '.sh-i{display:grid;place-items:center;width:40px;height:40px}',
  '.sh-i svg{display:block;width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
  '.sh-m{margin-left:-8px}.sh-m svg{width:20px;height:20px}',
  '.sh-r{display:flex;align-items:center;gap:2px;margin-left:auto}',
  '.sh-w,.sh-b{display:none}',
  '.sh-dark{height:calc(100svh - 113px);min-height:560px;background:#111111}',
  // measured heights of those heroes (the dark box's own min-height must not stretch them): services 664 / 689 / 598 px (692 on narrow phones),
  // categories 480 / 460 px (540 on the narrowest phones; a long description makes it a little taller, the app's box then takes over)
  '.sh-srv,.sh-cat{min-height:0}.sh-srv{height:664px}.sh-cat{height:480px}@media(max-width:374px){.sh-srv{height:692px}}@media(max-width:359px){.sh-cat{height:540px}}',
  '@media(min-width:640px){.sh-srv{height:689px}.sh-cat{height:460px}}@media(min-width:768px){.sh-srv{height:598px}}@media(min-width:1024px){.sh-srv{height:599px}}',
  // services and category heroes: the photo covers the whole dark box (PageHero / ShopHeader), under the same shading
  '.sh-hero{position:relative;overflow:hidden}.sh-hero img,.sh-hero i{position:absolute;inset:0;width:100%;height:100%}.sh-hero img{object-fit:cover}',
  // home: the first slide under the shade of the slides (sections/Hero.tsx, Shade.tsx); on computers the four promises stand below it
  '.sh-home{position:relative;height:calc(100svh - 36px);min-height:600px;max-height:1000px;overflow:hidden;background:#111}.sh-home img,.sh-home i{position:absolute;inset:0;width:100%;height:100%}.sh-home img{object-fit:cover}',
  '.sh-home i{background:linear-gradient(to top,rgb(17 17 17/.92) 8%,rgb(17 17 17/.82) 42%,rgb(17 17 17/.62) 56%,rgb(17 17 17/.2) 70%,transparent 78%,transparent 84%,rgb(17 17 17/.45))}@media(min-width:640px){.sh-home{min-height:640px}}',
  '@media(min-width:1024px){.sh-home{height:calc(100svh - 94px)}.sh-home i{background:linear-gradient(to right,rgb(17 17 17/.8),rgb(17 17 17/.62) 40%,transparent 72%),linear-gradient(to top,rgb(17 17 17/.6),transparent 45%,transparent 76%,rgb(17 17 17/.62))}}',
  '@media(max-width:639px) and (max-height:700px){.sh-home i{background:linear-gradient(to top,transparent 46%,rgb(17 17 17/.52) 60%,rgb(17 17 17/.52) 78%,transparent 97%),linear-gradient(to top,rgb(17 17 17/.92) 8%,rgb(17 17 17/.82) 42%,rgb(17 17 17/.62) 56%,rgb(17 17 17/.2) 70%,transparent 78%,transparent 84%,rgb(17 17 17/.45))}}',
  // services: the photo behind the words, from 1024px beside them (PageHero with its veil in src/site/pages/Services.tsx)
  '.sh-hero .sh-exam{object-position:78% 50%}.sh-vs{background:linear-gradient(to top,#111 0%,rgb(17 17 17/.86) 45%,rgb(17 17 17/.7) 76%,rgb(17 17 17/.66) 90%,rgb(17 17 17/.4) 100%)}',
  '@media(min-width:1024px){.sh-hero .sh-exam{left:auto;right:0;width:68%;object-position:0% 30%}.sh-vs{background:linear-gradient(to right,#111 30%,rgb(17 17 17/.82) 54%,rgb(17 17 17/.7) 62%,transparent 82%)}}',
  '@media(min-width:1280px){.sh-hero .sh-exam{object-position:50% 30%}.sh-vs{background:linear-gradient(to right,#111 32%,rgb(17 17 17/.72) 48%,rgb(17 17 17/.06) 74%)}}',
  // a category's own photo: upright, words under the glasses on phones; the wide one beside the words from 640px (CategoryBanner)
  '.sh-hero .sh-wide{object-position:50% 100%}.sh-ws{background:linear-gradient(0deg,rgb(17 17 17/.94) 36%,rgb(17 17 17/.7) 58%,rgb(17 17 17/.52) 69%,rgb(17 17 17/.1) 79%,rgb(17 17 17/.52) 88%,rgb(17 17 17/.6))}',
  '@media(max-width:359px){.sh-nar{background:linear-gradient(0deg,rgb(17 17 17/.94) 36%,rgb(17 17 17/.76) 58%,rgb(17 17 17/.66) 71%,rgb(17 17 17/.12) 81%,rgb(17 17 17/.52) 88%,rgb(17 17 17/.6))}}',
  '@media(min-width:640px){.sh-hero .sh-wide{left:auto;right:0;width:66%;object-position:var(--at);-webkit-mask-image:linear-gradient(90deg,transparent,#000 34%);mask-image:linear-gradient(90deg,transparent,#000 34%)}' +
    '.sh-ws{background:linear-gradient(90deg,#111 30%,rgb(17 17 17/.7) 58%,rgb(17 17 17/.1) 92%),linear-gradient(0deg,rgb(17 17 17/.6),transparent 55%)}}',
  '@media(min-width:1280px){.sh-ws{background:linear-gradient(90deg,#111 30%,rgb(17 17 17/.55) 52%,transparent 74%),linear-gradient(0deg,rgb(17 17 17/.35),transparent 40%)}}',
  // the smart glasses category: its dark launch banner, on phones with the picture card where it stands (SmartBanner)
  '.sh-sg{position:relative;box-sizing:border-box;min-height:0;height:787px;padding:68px 16px 0;background:#0d0d0d}.sh-sg img{display:block;width:100%;aspect-ratio:2/1;object-fit:cover;object-position:50% 17%;border-radius:20px}',
  '@media(max-width:374px){.sh-sg{height:798px}}@media(max-width:339px){.sh-sg{height:886px}}@media(min-width:640px){.sh-sg{height:1023px}.sh-sg img{display:none}}@media(min-width:768px){.sh-sg{height:1119px}}@media(min-width:1024px){.sh-sg{height:532px}}',
  // product page: the main photo where the gallery draws it (src/site/pages/ProductPage.tsx, product/Gallery.tsx):
  // page padding, one line of breadcrumb (19.5px), the gap, then a square rounded box; from 1024px the 7-of-12 column,
  // with room on its left for the thumbnail strip (84px + 16px) when the product has more than one photo
  '.sh-p{box-sizing:border-box;width:100%;max-width:1320px;margin:0 auto;padding:24px 16px 0}',
  '.sh-pg{margin-top:43.5px}',
  '.sh-pm{aspect-ratio:1/1;overflow:hidden;border-radius:20px;background:#f2f2f2}@media(min-width:640px){.sh-pm{border-radius:24px}}',
  '.sh-pm img{display:block;width:100%;height:100%;object-fit:cover}',
  '.sh-load{position:fixed;inset:0 0 auto;z-index:2;height:2px;overflow:hidden;animation:sh-in .2s .9s both}',
  '.sh-load:before{content:"";display:block;width:40%;height:100%;background:#d4af37;animation:sh-run 1.1s ease-in-out infinite}',
  '@keyframes sh-in{from{opacity:0}}@keyframes sh-run{from{transform:translateX(-100%)}to{transform:translateX(250%)}}',
  '@media(prefers-reduced-motion:reduce){.sh-load:before{width:100%;animation:none}}',
  '@media(min-width:640px){.sh-c{padding:0 24px}.sh-w{display:grid}.sh-p{padding:32px 24px 0}.sh-pg{margin-top:51.5px}}',
  '@media(min-width:1024px){.sh-c{padding:0 32px}.sh-m{display:none}' +
    '.sh-p{padding:32px 32px 0}.sh-pg{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:48px}.sh-pl{grid-column:span 7/span 7}.sh-pt{padding-left:100px}}',
  '@media(min-width:1280px){.sh-b{display:block;flex:none;width:166px;margin-left:8px}.sh-pg{gap:64px}}',
  '@media(min-width:1024px){.sh-logo{height:27px}}@media(min-width:1536px){.sh-logo{height:30px}}',
].join('');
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
    '.sh-n1{position:absolute;inset:36px 0 auto;height:calc(100svh - 36px);min-height:600px;max-height:1000px;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:20px;width:100%;max-width:1320px;margin:0 auto!important;padding:0 16px 56px;color:#fff}.sh-n1 em{color:#d4af37}',
    '.sh-n1 h1{font-size:clamp(40px,7vw,96px);line-height:1;letter-spacing:-.03em;font-weight:600}.sh-n1 p{max-width:44ch}.sh-n1 a{background:#d4af37;color:#111111}',
    '.sh-n2{display:grid;gap:40px;max-width:1320px;margin:0 auto!important;padding:56px 16px}.sh-n2 h2{font-size:clamp(28px,4vw,48px);line-height:1.1;letter-spacing:-.02em;font-weight:600}',
    '.sh-n2 ul{list-style:none;padding:0;margin-top:20px}.sh-n2 li{padding:14px 0;border-top:1px solid #e5e5e5}.sh-n2 p{margin:12px 0}',
    '@media(min-width:640px){.sh-n1{min-height:640px}}@media(min-width:1024px){.sh-n1{height:calc(100svh - 94px)}.sh-n1,.sh-n2{padding-left:32px;padding-right:32px}.sh-n2{grid-template-columns:1.2fr 1fr;gap:64px;padding-top:88px;padding-bottom:88px}}',
  ].join('');
  return (
    `<noscript><style>${css}</style><div class="sh-n"><div class="sh-n1">${slide ? `<h1>${rich(slide.title)}</h1><p>${rich(slide.text ?? slide.subtitle)}</p>` : ''}<a href="tel:${tel(s.phone)}">${t(s.phone)}</a></div><div class="sh-n2">` +
    (services ? `<div><h2>${rich(services.title)}</h2><ul>${services.items.map((i) => `<li><b>${t(i.title)}</b><br>${t(i.text)}</li>`).join('')}</ul></div>` : '') +
    `<div><h2>${esc(brand)}</h2><p>${[t(s.address), t(s.city)].filter(Boolean).join(', ')}<br>${t(s.hours)}<br>${t(s.email)}</p><p>Dyqani online ka nevojë për JavaScript. Na telefononi ose na vizitoni në optikë.</p></div></div></div></noscript>`
  );
}

function appShell(route) {
  const bar = '<div class="sh-load" aria-hidden="true"></div><div class="sh-bar"></div>';
  const header = (over) =>
    `<div class="sh-h${over ? ' sh-over' : ''}" aria-hidden="true"><div class="sh-c"><span class="sh-i sh-m">${MENU}</span>${LOGO}` +
    `<span class="sh-r"><span class="sh-i">${SEARCH}</span><span class="sh-i sh-w">${HEART}</span><span class="sh-i">${BAG}</span><span class="sh-b"></span></span></div></div>`;
  // the smart-glasses launch page is dark from the top
  if (route === 'syze-inteligjente') return `${bar}${header(true)}<div style="height:calc(100svh - 36px);min-height:600px;background:#0d0d0d"></div>`;
  // pages that open on something dark, so a light page doesn't flash first
  const first = route.split('/')[0];
  if (first === 'lentet' || first === 'optical-lab') return `${bar}${header()}<div class="sh-dark"></div>`;
  // the services and category pages open on a photo: drawn here (it is the largest thing on the first screen), so a slow
  // phone shows it seconds before the JavaScript does; the app's own picture then takes its place without a fade
  const heroBox = (cls, img, shades) => {
    const rel = img ? (BASE !== '/' && img.startsWith(BASE) ? img.slice(BASE.length) : img).replace(/^\/+/, '') : '';
    if (!rel || !fs.existsSync(path.join(DIST, rel))) return `<div class="sh-dark ${cls}"></div>`;
    return `<div class="sh-dark sh-hero ${cls}" aria-hidden="true"><img src="${BASE}${rel}" alt="" fetchpriority="high" decoding="sync"${shades.img}>${shades.veil ? `<i class="${shades.veil}"></i>` : shades.layers.map((bg) => `<i style="background:${bg}"></i>`).join('')}</div>`;
  };
  if (first === 'sherbimet')
    return `${bar}${header()}${heroBox('sh-srv', '/images/hero/exam.webp', { img: ' class="sh-exam"', veil: 'sh-vs' })}`;
  if (route.startsWith('produktet/')) {
    const cat = db.categories.find((c) => `produktet/${c.slug}` === route);
    // smart glasses open on their own dark launch banner, not on a photo
    if (cat && isSmart(cat.image)) {
      const card = inDist(smallOf(cat.image));
      return `${bar}${header()}<div class="sh-dark sh-sg" aria-hidden="true">${card ? `<img src="${BASE}${card}" alt="" decoding="sync">` : ''}</div>`;
    }
    const photo = cat ? cat.image : '';
    const own = photo && wideOf(photo);
    if (own)
      return (
        `${bar}${header()}<div class="sh-dark sh-hero sh-cat" aria-hidden="true"><picture><source media="(min-width: 640px)" srcset="${BASE}${inDist(own.wide)}">` +
        `<img class="sh-wide" style="--at:${own.at}" src="${BASE}${inDist(photo)}" alt="" fetchpriority="high" decoding="sync"></picture><i class="sh-ws${own.narrow ? ' sh-nar' : ''}"></i></div>`
      );
    return `${bar}${header()}${heroBox('sh-cat', photo, { img: '', layers: ['linear-gradient(90deg,rgb(17 17 17/.9) 0%,rgb(17 17 17/.62) 42%,rgb(17 17 17/.12) 100%)', 'linear-gradient(to top,rgb(17 17 17/.7),transparent,rgb(17 17 17/.3))'] })}`;
  }
  // a product: its first photo, in place. On a slow phone that is seconds before the JavaScript has it.
  const photo = productPhoto.get(route);
  if (photo)
    return (
      `${bar}${header()}<div class="sh-p" aria-hidden="true"><div class="sh-pg"><div class="sh-pl${photo.many ? ' sh-pt' : ''}">` +
      `<div class="sh-pm"><img src="${BASE}${photo.rel}" alt="" fetchpriority="high" decoding="sync"></div></div></div></div>`
    );
  if (route !== '' || !heroRel) return `${bar}${header()}`;
  const src = `${BASE}${heroRel}`;
  const portrait = heroPortrait && fs.existsSync(path.join(DIST, heroPortrait)) ? `<source media="(max-width: 767px)" srcset="${BASE}${heroPortrait}">` : '';
  return (
    `${bar}${header(true)}<div class="sh-home" aria-hidden="true">` +
    `<picture>${portrait}<img src="${src}" alt="" fetchpriority="high" decoding="sync"></picture><i></i></div>` +
    withoutScript()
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
const urls = [...pages].filter(([, m]) => !m.noindex).map(([r, m]) => ({ loc: abs(r ? `${r}/` : ''), lastmod: /^\d{4}-\d{2}-\d{2}$/.test(m.lastmod ?? '') ? m.lastmod : '' }));
fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`,
);
// The CMS is not blocked here: its pages say noindex themselves (and the server adds X-Robots-Tag), which a crawler can
// only read if it may fetch them. The API is not a page.
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\n${LIVE_PRICES ? `Disallow: ${BASE}api/\n` : ''}Allow: /\n\nSitemap: ${abs('sitemap.xml')}\n`);
fs.rmSync(tmp, { recursive: true, force: true });
fs.rmSync(path.join(DIST, '.vite'), { recursive: true, force: true }); // the build manifest isn't part of the site
console.log(`prerender-meta: ${n} route shells, ${urls.length} URLs in sitemap.xml, robots.txt, 404.html`);
