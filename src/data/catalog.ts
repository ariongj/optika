import type { Category, L10n, Product, ProductOption, ProductSpec } from '@/lib/types';
import { FRAMES, type FrameRow, type FrameShapeKey } from './frames';

// L10n order is (me, sq, en): `me` holds the Serbian (Latin) copy for Mitrovica — off by default on the storefront.
const T = (me: string, sq: string, en: string): L10n => ({ me, sq, en });
const same = (v: string): L10n => ({ me: v, sq: v, en: v });

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */
export const CATEGORIES: Category[] = [
  {
    id: 'cat-optike',
    slug: 'syze-optike',
    name: T('Dioptrijski okviri', 'Syze optike', 'Optical frames'),
    tagline: T('Okviri spremni za dioptrijska sočiva', 'Korniza gati për lente me dioptri', 'Frames ready for prescription lenses'),
    description: T(
      'Lagani okviri od titana i acetata, birani za svakodnevno nošenje. Izaberite okvir, a sočiva po vašem receptu izrađujemo u našoj laboratoriji.',
      'Korniza të lehta prej titani dhe acetati, të zgjedhura për përdorim të përditshëm. Zgjidhni kornizën — lentet sipas recetës suaj i punojmë në laboratorin tonë.',
      'Lightweight titanium and acetate frames chosen for everyday wear. Pick the frame — we make the lenses to your prescription in our own lab.',
    ),
    image: '/images/cat/optike.webp',
    order: 1,
    featured: true,
  },
  {
    id: 'cat-smart',
    slug: 'syze-inteligjente',
    name: T('Pametne naočare', 'Syze inteligjente', 'Smart glasses'),
    tagline: T('Kamera, zvuk i AI asistent', 'Kamerë, audio dhe asistent AI', 'Camera, audio and an AI assistant'),
    description: T(
      'Naočare sa kamerom, otvorenim zvučnicima i glasovnim asistentom — Ray-Ban Meta, Oakley Meta i Meta Ray-Ban Display. Probajte ih u optici; dioptrijska sočiva izrađujemo u našoj laboratoriji, kada model to dozvoljava.',
      'Syze me kamerë, altoparlantë të hapur dhe asistent zanor — Ray-Ban Meta, Oakley Meta dhe Meta Ray-Ban Display. Provojini në optikë; lentet me dioptri i punojmë në laboratorin tonë, kur modeli e lejon.',
      'Glasses with a camera, open-ear speakers and a voice assistant — Ray-Ban Meta, Oakley Meta and Meta Ray-Ban Display. Try them in store; we make prescription lenses in our own lab where the model allows.',
    ),
    image: '/images/cat/smart.webp',
    order: 2,
    featured: true,
  },
  {
    id: 'cat-dielli',
    slug: 'syze-dielli',
    name: T('Naočare za sunce', 'Syze dielli', 'Sunglasses'),
    tagline: T('Polarizovane, UV400 i sa dioptrijom', 'Të polarizuara, UV400 dhe me dioptri', 'Polarised, UV400 and prescription-ready'),
    description: T(
      'Naočare za sunce sa punom UV400 zaštitom — od klasičnih avijatora do sportskih modela. Većinu modela izrađujemo i sa dioptrijskim sočivima.',
      'Syze dielli me mbrojtje të plotë UV400 — nga aviatorët klasikë te modelet sportive. Shumicën e modeleve i punojmë edhe me lente me dioptri.',
      'Sunglasses with full UV400 protection — from classic aviators to sport wraps. Most models can be made with prescription lenses.',
    ),
    image: '/images/cat/dielli.webp',
    order: 3,
    featured: true,
  },
  {
    id: 'cat-lente',
    slug: 'lente-me-recete',
    name: T('Dioptrijska sočiva', 'Lente me recetë', 'Prescription lenses'),
    tagline: T('Izrađena u našoj optičkoj laboratoriji', 'Të punuara në laboratorin tonë optik', 'Made in our own optical lab'),
    description: T(
      'Jednožižna, progresivna, sočiva za ekran i fotohromatska sočiva — centrirana, montirana i proverena u našoj laboratoriji u Mitrovici.',
      'Lente njëvizore, progresive, për ekran dhe fotokromatike — të centruara, të montuara dhe të kontrolluara në laboratorin tonë në Mitrovicë.',
      'Single-vision, progressive, screen and photochromic lenses — centred, fitted and verified in our lab in Mitrovica.',
    ),
    image: '/images/cat/lente.webp',
    order: 4,
    featured: true,
  },
];

/* ------------------------------------------------------------------ */
/* Shared option & spec building blocks                                */
/* ------------------------------------------------------------------ */
const L = {
  color: T('Boja okvira', 'Ngjyra e kornizës', 'Frame colour'),
  lenses: T('Sočiva', 'Lentet', 'Lenses'),
  tint: T('Boja sočiva', 'Ngjyra e lenteve', 'Lens tint'),
  index: T('Indeks sočiva', 'Indeksi i lentes', 'Lens index'),
  level: T('Nivo', 'Niveli', 'Level'),
  material: T('Materijal', 'Materiali', 'Material'),
  shape: T('Oblik', 'Forma', 'Shape'),
  size: T('Veličina', 'Madhësia', 'Size'),
  width: T('Širina okvira', 'Gjerësia e kornizës', 'Frame width'),
  lensType: T('Sočiva', 'Lentet', 'Lenses'),
  uv: T('UV zaštita', 'Mbrojtja UV', 'UV protection'),
  weight: T('Težina', 'Pesha', 'Weight'),
  rx: T('Za dioptriju', 'Gati për dioptri', 'Prescription-ready'),
  fit: T('Lice', 'Fytyra', 'Suits face shapes'),
  includes: T('U kompletu', 'Në paketë', 'Includes'),
  coating: T('Sloj', 'Shtresa', 'Coating'),
  use: T('Namena', 'Përdorimi', 'Best for'),
  warranty: T('Garancija', 'Garancia', 'Warranty'),
  ready: T('Izrada', 'Përgatitja', 'Lead time'),
};

const yes = T('Da', 'Po', 'Yes');
const no = T('Ne', 'Jo', 'No');
const years = (n: number) => T(`${n} god.`, n === 1 ? '1 vit' : `${n} vjet`, n === 1 ? '1 year' : `${n} years`);
const sw = (id: string, label: L10n, swatch: string, priceDelta = 0) => ({ id, label, swatch, priceDelta });
const spec = (label: L10n, value: L10n | string): ProductSpec => ({ label, value: typeof value === 'string' ? same(value) : value });
const inCase = T('Okvir, kutija, krpica od mikrofibera', 'Kornizë, kuti, leckë mikrofibre', 'Frame, case, microfibre cloth');

/** Lens choice for optical frames — the lab makes them after the prescription is confirmed. */
const optRxLenses: ProductOption = {
  id: 'lenses',
  name: L.lenses,
  type: 'button',
  values: [
    { id: 'frame', label: T('Samo okvir', 'Vetëm korniza', 'Frame only'), priceDelta: 0 },
    { id: 'single', label: T('Jednožižna + antirefleks', 'Njëvizore + antirefleks', 'Single vision + anti-reflective'), priceDelta: 80 },
    { id: 'screen', label: T('Za ekran (plavo svetlo)', 'Për ekran (dritë blu)', 'Screen (blue-light)'), priceDelta: 120 },
    { id: 'progressive', label: T('Progresivna', 'Progresive', 'Progressive'), priceDelta: 210 },
  ],
};

/** Sunglasses: original sun lenses or the same tint made to prescription. */
const optSunLenses: ProductOption = {
  id: 'lenses',
  name: L.lenses,
  type: 'button',
  values: [
    { id: 'original', label: T('Originalna (UV400)', 'Origjinale (UV400)', 'Original (UV400)'), priceDelta: 0 },
    { id: 'rx', label: T('Sa dioptrijom', 'Me dioptri', 'With prescription'), priceDelta: 180 },
  ],
};

/* ---- Smart glasses: sold on request (no online price), so nothing below carries a price difference ----
 * What is said about them is what the makers say (checked against the Meta, Ray-Ban and Oakley pages on 30 December 2026):
 * colours that exist for that style, the lenses each colour is sold with, the maker's prescription range. No prices,
 * and no word on what can be had in Kosovo: the shop confirms that on request. */
const sgLensesName = T('Sočiva (želja)', 'Lentet (preferenca)', 'Lenses (preference)');
const optSmartLenses: ProductOption = {
  id: 'lenses',
  name: sgLensesName,
  type: 'button',
  values: [
    { id: 'sg-original', label: T('Originalna sočiva', 'Lente origjinale', 'Original lenses'), priceDelta: 0 },
    { id: 'sg-rx', label: T('Sa dioptrijom iz naše laboratorije', 'Me dioptri nga laboratori ynë', 'Prescription, made in our lab'), priceDelta: 0 },
    { id: 'sg-photo', label: T('Fotohromatska (Transitions)', 'Fotokromatike (Transitions)', 'Photochromic (Transitions)'), priceDelta: 0 },
  ],
};
/** Meta Ray-Ban Display: one lens on every pair, and a prescription only from the maker with the order (its specs say so). */
const optDisplayLenses: ProductOption = {
  id: 'lenses',
  name: L.lenses,
  type: 'button',
  values: [{ id: 'sg-transitions', label: T('Transitions, providna do siva (na svakom paru)', 'Transitions, nga të qarta në gri (në çdo palë)', 'Clear to Grey Transitions (on every pair)'), priceDelta: 0 }],
};
const sgColor = (...values: { id: string; label: L10n; swatch: string; priceDelta: number }[]): ProductOption => ({ id: 'color', name: L.color, type: 'swatch', values });
const SG = {
  style: T('Stil', 'Stili', 'Style'),
  camera: T('Kamera', 'Kamera', 'Camera'),
  video: T('Video', 'Video', 'Video'),
  battery: T('Baterija', 'Bateria', 'Battery'),
  mics: T('Mikrofoni', 'Mikrofonat', 'Microphones'),
  audio: T('Zvuk', 'Audio', 'Audio'),
  assistant: T('Asistent', 'Asistenti', 'Assistant'),
  display: T('Ekran', 'Ekrani', 'Display'),
  features: T('Funkcije', 'Funksionet', 'Features'),
  control: T('Upravljanje', 'Kontrolli', 'Controls'),
  range: T('Sočiva i boje', 'Lentet dhe ngjyrat', 'Lenses & colours'),
  rx: T('Sočiva sa dioptrijom', 'Lentet me dioptri', 'Prescription lenses'),
  recording: T('Snimanje', 'Incizimi', 'Recording'),
  app: T('Aplikacija', 'Aplikacioni', 'App'),
  markets: T('Tržišta', 'Tregjet', 'Markets'),
  water: T('Otpornost na vodu', 'Rezistenca ndaj ujit', 'Water resistance'),
  avail: T('Dostupnost', 'Disponueshmëria', 'Availability'),
};
const sgOpenEar = spec(SG.audio, T('Otvoreni zvučnici (open-ear)', 'Altoparlantë të hapur (open-ear)', 'Open-ear speakers'));
const sgGen3 = [
  spec(SG.camera, '12 MP'),
  spec(SG.video, '3K'),
  spec(SG.battery, T('do ~9 sati', 'deri ~9 orë', 'up to ~9 h')),
  spec(SG.mics, T('6 mikrofona, smanjenje pozadinske buke', '6 mikrofona, me reduktim të zhurmës së sfondit', 'Six mics with background-noise reduction')),
  sgOpenEar,
  spec(SG.assistant, T('Meta AI, glasovni — funkcije i jezici zavise od zemlje', 'Meta AI, zanor — funksionet dhe gjuhët varen nga vendi', 'Meta AI voice assistant — features and languages vary by country')),
];
/** The maker sells a frame colour only with certain lenses: the pairs of the colours shown. */
const sgPairs = (me: string, sq: string, en: string) =>
  spec(
    SG.range,
    T(
      `Proizvođač ih prodaje kao utvrđene parove okvira i sočiva. ${me}`,
      `Prodhuesi i shet si çifte të caktuara kornizë–lente. ${sq}`,
      `The maker sells fixed pairs of frame and lenses. ${en}`,
    ),
  );
/** The maker's prescription range (total power) — the Aviator's is narrower than that of the other styles. */
const sgRx = spec(
  SG.rx,
  T(
    'Da — raspon proizvođača od −12.00 do +6.00 (ukupna jačina); proveravamo vaš recept',
    'Po — gama e prodhuesit nga −12.00 deri +6.00 (fuqi totale); e kontrollojmë recetën tuaj',
    'Yes — maker’s range −12.00 to +6.00 (total power); we check your prescription',
  ),
);
const sgRxAviator = spec(
  SG.rx,
  T(
    'Da — raspon proizvođača od −6.00 do +4.00 (ukupna jačina), uži nego kod ostalih modela; proveravamo vaš recept',
    'Po — gama e prodhuesit nga −6.00 deri +4.00 (fuqi totale), më e ngushtë se te modelet e tjera; e kontrollojmë recetën tuaj',
    'Yes — maker’s range −6.00 to +4.00 (total power), narrower than the other styles; we check your prescription',
  ),
);
const sgRxDisplay = spec(
  SG.rx,
  T(
    'Samo od proizvođača, uz porudžbinu naočara: jednožižna, ukupna jačina od −4.00 do +4.00. Ne mogu se ugraditi ni promeniti naknadno',
    'Vetëm nga prodhuesi, bashkë me porosinë e syzeve: njëvizore, fuqi totale nga −4.00 deri +4.00. Nuk mund të vendosen as të ndërrohen më vonë',
    'From the maker only, ordered together with the glasses: single vision, total power −4.00 to +4.00. Cannot be fitted or changed afterwards',
  ),
);
const sgLed = spec(SG.recording, T('Vidljiva LED lampica tokom snimanja', 'LED i dukshëm gjatë incizimit', 'Visible LED while recording'));
const sgApp = spec(SG.app, T('Povezuje se sa aplikacijom na telefonu', 'Çiftohet me aplikacionin në telefon', 'Pairs with a phone app'));
const sgAvail = spec(SG.avail, T('Na upit — potvrđuje optika', 'Sipas kërkesës — e konfirmon optika', 'On request — confirmed by the store'));
/** Our own 3D renders: a light studio shot (cards) and a dark one with rim light (second image, the landing page). */
const sgImg = (name: string) => [`/images/smart/${name}.webp`, `/images/smart/${name}-dark.webp`];
/** On-request listing: no online price, made-to-order stock, no Care+ add-on. */
const onRequest = { price: 0, quoteOnly: true, stock: 999, installation: null, unit: 'kom' as const, sold: 0 };

type Draft = Omit<Product, 'createdAt' | 'status' | 'featured' | 'badges' | 'sold' | 'options' | 'specs' | 'unit'> &
  Partial<Pick<Product, 'status' | 'featured' | 'badges' | 'sold' | 'options' | 'specs' | 'unit'>> & { age: number };

const img = (name: string, n = 2) => Array.from({ length: n }, (_, i) => `/images/p/${name}-${i + 1}.webp`);
/** Care+ add-on (12-month breakage cover + free adjustments) — stored in the `installation` add-on slot. */
const carePlus = (price = 25) => ({ available: true, price });

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */
const DRAFTS: Draft[] = [
  // ------------------------------------------------------------ OPTICAL FRAMES
  {
    id: 'p-prism-m2',
    slug: 'prism-m2',
    sku: 'OM-PRM-M2',
    categoryId: 'cat-optike',
    name: same('Prism M2'),
    short: T(
      'Lagani okvir od beta titana sa čistom, pravougaonom geometrijom.',
      'Kornizë e lehtë prej titani beta, me gjeometri të pastër drejtkëndore.',
      'Featherweight beta-titanium frame with clean rectangular geometry.',
    ),
    description: T(
      'Prism M2 je okvir za ljude koji naočare nose ceo dan. Beta titan je izuzetno lagan i elastičan, most niskog profila ne pritiska nos, a tanke drške se ne osećaju iza ušiju. Odličan je za jednožižna, progresivna i sočiva za rad za ekranom.',
      'Prism M2 është korniza për ata që i mbajnë syzet gjithë ditën. Titani beta është jashtëzakonisht i lehtë dhe elastik, ura me profil të ulët nuk rëndon mbi hundë dhe bishtat e hollë nuk ndihen pas veshëve. E shkëlqyer për lente njëvizore, progresive dhe për punë para ekranit.',
      'Prism M2 is made for people who wear their glasses all day. Beta titanium is extremely light and flexible, the low-profile bridge sits softly on the nose and the slim temples disappear behind the ears. Ideal for single-vision, progressive and screen lenses.',
    ),
    price: 360,
    salePrice: 320,
    stock: 42,
    images: img('prism-m2'),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('chrome', T('Hrom providni', 'Krom e tejdukshme', 'Chrome clear'), '#cfd3d6'),
          sw('smoke', T('Titan dim', 'Titan i tymosur', 'Titanium smoke'), '#8b8f92'),
          sw('black', T('Crni titan', 'Titan i zi', 'Black titanium'), '#2a2b2d'),
          sw('olive', T('Maslinasti titan', 'Titan ulliri', 'Olive titanium'), '#6d7256'),
        ],
      },
      optRxLenses,
    ],
    specs: [
      spec(L.material, T('Beta titan', 'Titan beta', 'Beta titanium')),
      spec(L.shape, T('Pravougaoni', 'Drejtkëndore', 'Rectangle')),
      spec(L.size, '49-19-142'),
      spec(L.width, '134 mm'),
      spec(L.weight, '14 g'),
      spec(L.rx, yes),
      spec(L.fit, T('Okruglo, ovalno, kvadratno', 'E rrumbullakët, ovale, katrore', 'Round, oval, square')),
      spec(L.includes, inCase),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(),
    badges: ['sale', 'new'],
    featured: true,
    leadDays: 3,
    warrantyYears: 2,
    sold: 74,
    age: 18,
  },
  {
    id: 'p-nova-n04',
    slug: 'nova-n04',
    sku: 'OM-NOV-N04',
    categoryId: 'cat-optike',
    name: same('Nova N-04'),
    short: T(
      'Mekani okrugli okvir od titana i bio-acetata.',
      'Kornizë e rrumbullakët dhe e butë prej titani dhe bio-acetati.',
      'Soft round frame in titanium and bio-acetate.',
    ),
    description: T(
      'Nova N-04 spaja tanki titanski obod i toplinu bio-acetata. Okrugli oblik omekšava uglaste crte lica, podesivi jastučići za nos drže okvir stabilnim, a okvir je pogodan za tanja sočiva i duge dane ispred ekrana.',
      'Nova N-04 bashkon rrethin e hollë prej titani me ngrohtësinë e bio-acetatit. Forma e rrumbullakët zbut tiparet këndore, jastëkët e rregullueshëm të hundës e mbajnë kornizën të qëndrueshme dhe është e përshtatshme për lente të holla e ditë të gjata para ekranit.',
      'Nova N-04 pairs a fine titanium rim with the warmth of bio-acetate. The round shape softens angular features, adjustable nose pads keep it steady, and it suits thin prescriptions and long screen days.',
    ),
    price: 410,
    stock: 36,
    images: img('nova-n04'),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('pearl', T('Biserni hrom', 'Krom perle', 'Pearl chrome'), '#d9d6cf'),
          sw('ice', T('Ledeno siva', 'Gri akulli', 'Ice grey'), '#a9adb0'),
          sw('blackpearl', T('Crni biser', 'Perlë e zezë', 'Black pearl'), '#2f3033'),
          sw('champagne', T('Šampanj', 'Shampanjë', 'Champagne pearl'), '#d8c3a0', 15),
        ],
      },
      optRxLenses,
    ],
    specs: [
      spec(L.material, T('Titan i bio-acetat', 'Titan dhe bio-acetat', 'Titanium and bio-acetate')),
      spec(L.shape, T('Okrugli', 'E rrumbullakët', 'Round')),
      spec(L.size, '48-20-140'),
      spec(L.width, '132 mm'),
      spec(L.weight, '16 g'),
      spec(L.rx, yes),
      spec(L.fit, T('Kvadratno, srcoliko, ovalno', 'Katrore, në formë zemre, ovale', 'Square, heart, oval')),
      spec(L.includes, inCase),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(),
    badges: ['new'],
    featured: true,
    leadDays: 3,
    warrantyYears: 2,
    sold: 58,
    age: 9,
  },
  {
    id: 'p-origin-o06',
    slug: 'origin-o06',
    sku: 'OM-ORI-O06',
    categoryId: 'cat-optike',
    name: same('Origin O-06'),
    short: T(
      'Precizan pravougaoni okvir sa diskretnim tehničkim završetkom.',
      'Kornizë drejtkëndore precize, me përfundim teknik diskret.',
      'Precise rectangular frame with a discreet technical finish.',
    ),
    description: T(
      'Origin O-06 je naš najprodavaniji muški okvir: šasija od karbonskog polimera, titanijsko jezgro u drškama i mat završna obrada koja ne pokazuje otiske. Pouzdan izbor za kancelariju, vožnju i progresivna sočiva.',
      'Origin O-06 është korniza jonë më e shitur për meshkuj: shasi prej polimeri karboni, bërthamë titani në bishta dhe përfundim mat që nuk mban gjurmë. Zgjedhje e sigurt për zyrë, vozitje dhe lente progresive.',
      'Origin O-06 is our best-selling men’s frame: a carbon-polymer chassis, titanium-core temples and a matte finish that hides fingerprints. A dependable choice for the office, driving and progressive lenses.',
    ),
    price: 340,
    stock: 48,
    images: img('origin-o06'),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('graphite', T('Mat grafit', 'Grafit mat', 'Matte graphite'), '#3d3f42'),
          sw('navy', T('Teget grafit', 'Grafit blu', 'Navy graphite'), '#2c3546'),
          sw('silver', T('Srebrna', 'Argjend', 'Silver'), '#b9bcbf'),
          sw('tortoise', T('Tamna kornjača', 'Breshkë e errët', 'Dark tortoise'), '#5a3a26', 20),
        ],
      },
      optRxLenses,
    ],
    specs: [
      spec(L.material, T('Karbonski polimer i titan', 'Polimer karboni dhe titan', 'Carbon polymer and titanium')),
      spec(L.shape, T('Pravougaoni', 'Drejtkëndore', 'Rectangle')),
      spec(L.size, '52-18-145'),
      spec(L.width, '138 mm'),
      spec(L.weight, '19 g'),
      spec(L.rx, yes),
      spec(L.fit, T('Okruglo, ovalno', 'E rrumbullakët, ovale', 'Round, oval')),
      spec(L.includes, inCase),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(),
    badges: ['bestseller'],
    featured: true,
    leadDays: 3,
    warrantyYears: 2,
    sold: 142,
    age: 96,
  },

  // ------------------------------------------------------------ SUNGLASSES
  {
    id: 'p-vortex-x1',
    slug: 'vortex-x1',
    sku: 'OM-VTX-X1',
    categoryId: 'cat-dielli',
    name: same('Vortex X1'),
    short: T(
      'Arhitektonski acetat, titanski detalji i polarizovana sočiva.',
      'Acetat arkitekturor, detaje titani dhe lente të polarizuara.',
      'Architectural acetate, titanium details and polarised lenses.',
    ),
    description: T(
      'Vortex X1 je kvadratni okvir od japanskog acetata sa dvostrukim titanskim mostom i zlatnim detaljima. Polarizovana CR-39 sočiva uklanjaju odsjaj sa puta i vode, a model izrađujemo i sa dioptrijom.',
      'Vortex X1 është kornizë katrore prej acetati japonez, me urë të dyfishtë titani dhe detaje ari. Lentet e polarizuara CR-39 heqin shkëlqimin verbues nga rruga dhe uji — modelin e punojmë edhe me dioptri.',
      'Vortex X1 is a square Japanese-acetate frame with a double titanium bridge and gold details. Polarised CR-39 lenses cut glare from road and water — and we can make it to your prescription.',
    ),
    price: 420,
    stock: 28,
    images: img('vortex-x1'),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('blackgold', T('Crno-zlatna / dim', 'E zezë me ar / tym', 'Black gold / smoke'), '#1d1c1a'),
          sw('chrome', T('Hrom crna / zelena', 'Krom i zi / jeshile', 'Chrome black / green'), '#3b4a40'),
          sw('graphite', T('Grafit / ogledalo', 'Grafit / pasqyrë', 'Graphite / mirror'), '#55585c', 15),
        ],
      },
      optSunLenses,
    ],
    specs: [
      spec(L.material, T('Japanski acetat i titan', 'Acetat japonez dhe titan', 'Japanese acetate and titanium')),
      spec(L.shape, T('Kvadratni', 'Katrore', 'Square')),
      spec(L.size, '51-20-145'),
      spec(L.width, '138 mm'),
      spec(L.lensType, T('Polarizovana CR-39', 'CR-39 të polarizuara', 'Polarised CR-39')),
      spec(L.uv, 'UV400'),
      spec(L.rx, yes),
      spec(L.includes, inCase),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(19),
    badges: ['bestseller', 'premium'],
    featured: true,
    leadDays: 2,
    warrantyYears: 2,
    sold: 121,
    age: 80,
  },
  {
    id: 'p-eclipse-e05',
    slug: 'eclipse-e05',
    sku: 'OM-ECL-E05',
    categoryId: 'cat-dielli',
    name: same('Eclipse E-05'),
    short: T(
      'Čist avijator sa polarizovanim sočivima u ogledalu.',
      'Aviator i pastër me lente pasqyrë të polarizuara.',
      'A clean aviator with polarised mirror lenses.',
    ),
    description: T(
      'Eclipse E-05 je avijator sa titanskim mostom i acetatnim obodom gore. Polarizovana sočiva sa slojem ogledala štite od jakog sunca na moru i putu, a sloj protiv ogrebotina ih čuva duže.',
      'Eclipse E-05 është aviator me urë titani dhe vijë acetati sipër. Lentet e polarizuara me shtresë pasqyre ju mbrojnë nga dielli i fortë në det dhe në rrugë, ndërsa shtresa kundër gërvishtjeve i ruan më gjatë.',
      'Eclipse E-05 is an aviator with a titanium bridge and an acetate brow line. Polarised mirror lenses handle strong sun at the coast and on the road, and a scratch-resistant coat keeps them looking new.',
    ),
    price: 480,
    salePrice: 440,
    stock: 21,
    images: img('eclipse-e05'),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('blackchrome', T('Crni hrom / zlatno ogledalo', 'Krom i zi / pasqyrë ari', 'Black chrome / gold mirror'), '#2b2a28'),
          sw('gunmetal', T('Gunmetal / dim', 'Gunmetal / tym', 'Gunmetal / smoke'), '#4e5256'),
          sw('champagne', T('Šampanj / zelena', 'Shampanjë / jeshile', 'Champagne / green'), '#cbb48a'),
        ],
      },
      optSunLenses,
    ],
    specs: [
      spec(L.material, T('Titan i acetat', 'Titan dhe acetat', 'Titanium and acetate')),
      spec(L.shape, T('Avijator', 'Aviator', 'Aviator')),
      spec(L.size, '54-18-145'),
      spec(L.width, '142 mm'),
      spec(L.lensType, T('Polarizovana, ogledalo', 'Të polarizuara, pasqyrë', 'Polarised, mirror')),
      spec(L.uv, 'UV400'),
      spec(L.rx, yes),
      spec(L.includes, inCase),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(19),
    badges: ['sale', 'premium'],
    featured: true,
    leadDays: 3,
    warrantyYears: 2,
    sold: 66,
    age: 62,
  },
  {
    id: 'p-solstice-s7',
    slug: 'solstice-s7',
    sku: 'OM-SOL-S7',
    categoryId: 'cat-dielli',
    name: same('Solstice S7'),
    short: T(
      'Panto okvir u ćilibar kornjači sa gradijent sočivima.',
      'Kornizë panto në ton qelibari, me lente gradient.',
      'Panto frame in amber tortoise with gradient lenses.',
    ),
    description: T(
      'Solstice S7 je ručno poliran acetat u toploj ćilibar kornjači. Gradijent sočiva u boji meda daju meko svetlo za grad i vožnju, a šarke sa pet zglobova i metalno jezgro u drškama čuvaju oblik godinama.',
      'Solstice S7 është acetat i lëmuar me dorë në ngjyrën e ngrohtë qelibar. Lentet gradient në ngjyrë mjalti japin dritë të butë për qytet dhe vozitje, ndërsa menteshat me pesë nyje dhe bërthama metalike në bishta e ruajnë formën për vite.',
      'Solstice S7 is hand-polished acetate in warm amber tortoise. Honey gradient lenses give soft light for the city and driving, while five-barrel hinges and metal-core temples keep the shape for years.',
    ),
    price: 245,
    stock: 18,
    images: img('solstice-s7'),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('amber', T('Ćilibar / med', 'Qelibar / mjaltë', 'Amber tortoise / honey'), '#8a5226'),
          sw('dark', T('Tamna kornjača / zelena', 'Breshkë e errët / jeshile', 'Dark tortoise / green'), '#4a2f1e'),
          sw('caramel', T('Karamel / braon', 'Karamel / kafe', 'Caramel / brown'), '#b0773f'),
        ],
      },
      optSunLenses,
    ],
    specs: [
      spec(L.material, T('Polirani acetat i čelik', 'Acetat i lëmuar dhe çelik inox', 'Polished acetate and stainless steel')),
      spec(L.shape, T('Panto', 'Panto', 'Panto')),
      spec(L.size, '49-21-145'),
      spec(L.width, '137 mm'),
      spec(L.weight, '27 g'),
      spec(L.lensType, T('Gradijent, kat. 2', 'Gradient, kategoria 2', 'Gradient, category 2')),
      spec(L.uv, 'UV400'),
      spec(L.rx, yes),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(19),
    badges: ['new'],
    featured: true,
    leadDays: 2,
    warrantyYears: 2,
    sold: 49,
    age: 11,
  },
  {
    id: 'p-riviera-r8',
    slug: 'riviera-r8',
    sku: 'OM-RIV-R8',
    categoryId: 'cat-dielli',
    name: same('Riviera R8'),
    short: T(
      'Lagani cat-eye u boji šampanjca sa braon gradijentom.',
      'Cat-eye e lehtë në ngjyrë shampanje, me lente kafe gradient.',
      'Light champagne cat-eye with brown gradient lenses.',
    ),
    description: T(
      'Riviera R8 ima tanak metalni obod, podesive jastučiće za nos i precizne šarke. Cat-eye linija podiže lice, a braon gradijent je savršen za letnje terase i duge vožnje uz more.',
      'Riviera R8 ka rreth të hollë metalik, jastëkë hunde të rregullueshëm dhe mentesha precize. Linja cat-eye e ngre fytyrën, ndërsa gradienti kafe është i përsosur për tarracat e verës dhe vozitjet e gjata buzë detit.',
      'Riviera R8 has a fine metal rim, adjustable nose pads and precise hinges. The cat-eye line lifts the face, and the brown gradient is perfect for summer terraces and long coastal drives.',
    ),
    price: 285,
    stock: 14,
    images: img('riviera-r8', 1),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('champagne', T('Šampanj / braon', 'Shampanjë / kafe', 'Champagne / brown'), '#d3b98e'),
          sw('rose', T('Roze zlato / dim', 'Ar rozë / tym', 'Rose gold / smoke'), '#c99a86'),
          sw('gold', T('Zlatna / zelena', 'Ar / jeshile', 'Gold / green'), '#c9a457'),
        ],
      },
      optSunLenses,
    ],
    specs: [
      spec(L.material, T('Titan i obloženi čelik', 'Titan dhe çelik i veshur', 'Titanium and coated steel')),
      spec(L.shape, 'Cat-eye'),
      spec(L.size, '53-17-142'),
      spec(L.width, '139 mm'),
      spec(L.weight, '22 g'),
      spec(L.lensType, T('Gradijent, kat. 2', 'Gradient, kategoria 2', 'Gradient, category 2')),
      spec(L.uv, 'UV400'),
      spec(L.rx, yes),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(19),
    badges: ['new'],
    featured: false,
    leadDays: 2,
    warrantyYears: 2,
    sold: 37,
    age: 11,
  },
  {
    id: 'p-meridian-m9',
    slug: 'meridian-m9',
    sku: 'OM-MER-M9',
    categoryId: 'cat-dielli',
    name: same('Meridian M9'),
    short: T(
      'Avijator od brušenog titana sa polarizovanim zelenim sočivima.',
      'Aviator prej titani të furçuar, me lente jeshile të polarizuara.',
      'Brushed-titanium aviator with polarised mineral-green lenses.',
    ),
    description: T(
      'Meridian M9 je klasični avijator sa dvostrukim mostom, izrađen od brušenog titana. Mineralno zelena polarizovana sočiva verno prikazuju boje i smanjuju zamor očiju tokom vožnje.',
      'Meridian M9 është aviatori klasik me urë të dyfishtë, i punuar në titan të furçuar. Lentet jeshile minerale të polarizuara i japin ngjyrat besnikërisht dhe e ulin lodhjen e syve gjatë vozitjes.',
      'Meridian M9 is the classic double-bridge aviator, made in brushed titanium. Mineral-green polarised lenses render colours faithfully and reduce eye strain on long drives.',
    ),
    price: 310,
    salePrice: 289,
    stock: 21,
    images: img('meridian-m9'),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('silver', T('Srebrna / mineral zelena', 'Argjend / jeshile minerale', 'Silver / mineral green'), '#c2c4c4'),
          sw('gunmetal', T('Gunmetal / dim', 'Gunmetal / tym', 'Gunmetal / smoke'), '#4e5256'),
          sw('gold', T('Zlatna / braon', 'Ar / kafe', 'Gold / brown'), '#c9a457'),
        ],
      },
      optSunLenses,
    ],
    specs: [
      spec(L.material, T('Brušeni titan', 'Titan i furçuar', 'Brushed titanium')),
      spec(L.shape, T('Avijator', 'Aviator', 'Aviator')),
      spec(L.size, '58-15-145'),
      spec(L.width, '143 mm'),
      spec(L.weight, '24 g'),
      spec(L.lensType, T('Polarizovana, kat. 3', 'Të polarizuara, kategoria 3', 'Polarised, category 3')),
      spec(L.uv, 'UV400'),
      spec(L.rx, yes),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(19),
    badges: ['sale', 'bestseller'],
    featured: true,
    leadDays: 2,
    warrantyYears: 2,
    sold: 98,
    age: 120,
  },
  {
    id: 'p-nera-n10',
    slug: 'nera-n10',
    sku: 'OM-NER-N10',
    categoryId: 'cat-dielli',
    name: same('Nera N10'),
    short: T(
      'Mat crni pravougaoni okvir sa neutralnim polarizovanim sočivima.',
      'Kornizë drejtkëndore matte black, me lente neutrale të polarizuara.',
      'Matte-black rectangle with neutral polarised lenses.',
    ),
    description: T(
      'Nera N10 je debeli acetat od 4 mm sa ugrađenim metalnim šarkama i ojačanim drškama. Neutralno siva polarizovana sočiva ne menjaju boje — idealno za svaki dan.',
      'Nera N10 është acetat i trashë 4 mm, me mentesha metalike të futura dhe bishta të përforcuar. Lentet gri neutrale të polarizuara nuk i ndryshojnë ngjyrat — ideale për çdo ditë.',
      'Nera N10 is thick 4 mm acetate with inset metal hinges and reinforced temples. Neutral grey polarised lenses keep colours true — an everyday essential.',
    ),
    price: 260,
    stock: 26,
    images: img('nera-n10'),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('matte', T('Mat crna / dim', 'E zezë mat / tym', 'Matte black / smoke'), '#1f1f1f'),
          sw('havana', T('Tamna havana / zelena', 'Havanë e errët / jeshile', 'Dark havana / green'), '#4b3022'),
          sw('forest', T('Šumsko crna / dim', 'E zezë pyjore / tym', 'Forest black / smoke'), '#26302a'),
        ],
      },
      optSunLenses,
    ],
    specs: [
      spec(L.material, T('Acetat 4 mm i čelik', 'Acetat 4 mm dhe çelik inox', '4 mm acetate and stainless steel')),
      spec(L.shape, T('Pravougaoni', 'Drejtkëndore', 'Rectangle')),
      spec(L.size, '52-19-145'),
      spec(L.width, '140 mm'),
      spec(L.weight, '30 g'),
      spec(L.lensType, T('Polarizovana, kat. 3', 'Të polarizuara, kategoria 3', 'Polarised, category 3')),
      spec(L.uv, 'UV400'),
      spec(L.rx, yes),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(19),
    badges: ['new'],
    featured: true,
    leadDays: 2,
    warrantyYears: 2,
    sold: 53,
    age: 14,
  },
  {
    id: 'p-lumen-l11',
    slug: 'lumen-l11',
    sku: 'OM-LUM-L11',
    categoryId: 'cat-dielli',
    name: same('Lumen L11'),
    short: T(
      'Providni karamel okvir sa adaptivnim ćilibar sočivima.',
      'Kornizë transparente caramel, me lente adaptive qelibar.',
      'Translucent caramel frame with adaptive amber lenses.',
    ),
    description: T(
      'Lumen L11 je geometrijski okvir od bio-acetata, topao i lagan. Fotohromatska ćilibar sočiva tamne na suncu i svetle u zatvorenom, pa jedan par prati ceo dan.',
      'Lumen L11 është kornizë gjeometrike prej bio-acetati, e ngrohtë dhe e lehtë. Lentet fotokromatike qelibar errësohen në diell dhe zbardhen brenda, kështu që një palë ju shoqëron gjithë ditën.',
      'Lumen L11 is a geometric bio-acetate frame, warm and light. Photochromic amber lenses darken in the sun and clear indoors, so one pair takes you through the day.',
    ),
    price: 270,
    stock: 16,
    images: img('lumen-l11', 1),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('caramel', T('Karamel / ćilibar', 'Karamel / qelibar', 'Caramel / amber'), '#c08a4e'),
          sw('crystal', T('Kristal / braon', 'Kristal / kafe', 'Crystal / brown'), '#d9d4c9'),
          sw('ruby', T('Rubin / ćilibar', 'Rubin / qelibar', 'Ruby / amber'), '#8c3b38', 15),
        ],
      },
      optSunLenses,
    ],
    specs: [
      spec(L.material, T('Bio-acetat, metalno jezgro', 'Bio-acetat, bërthamë metalike', 'Bio-acetate, metal core')),
      spec(L.shape, T('Geometrijski', 'Gjeometrike', 'Geometric')),
      spec(L.size, '50-20-143'),
      spec(L.width, '138 mm'),
      spec(L.weight, '26 g'),
      spec(L.lensType, T('Fotohromatska', 'Fotokromatike', 'Photochromic')),
      spec(L.uv, 'UV400'),
      spec(L.rx, yes),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(19),
    badges: ['premium'],
    featured: false,
    leadDays: 3,
    warrantyYears: 2,
    sold: 28,
    age: 30,
  },
  {
    id: 'p-arc-v3',
    slug: 'arc-v3',
    sku: 'OM-ARC-V3',
    categoryId: 'cat-dielli',
    name: same('Arc V3'),
    short: T(
      'Sportski štit od karbonskog polimera, polarizovan.',
      'Siluetë sportive prej polimeri karboni, e polarizuar.',
      'Carbon-polymer sport shield, polarised.',
    ),
    description: T(
      'Arc V3 je napravljen za bicikl, planinu i more: savitljive šarke, hidrofobni sloj koji odbija vodu i zakrivljeno sočivo koje štiti i sa strane. Lagan je i stabilan i pri brzom kretanju.',
      'Arc V3 është bërë për biçikletë, mal dhe det: mentesha fleksibile, shtresë hidrofobike që e largon ujin dhe lente e lakuar që mbron edhe anash. I lehtë dhe i qëndrueshëm edhe në lëvizje të shpejtë.',
      'Arc V3 is built for the bike, the mountains and the sea: flex hinges, a water-repelling hydrophobic coat and a curved shield that also protects from the side. Light and stable at speed.',
    ),
    price: 390,
    stock: 17,
    images: img('arc-v3'),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('graphite', T('Grafit / dim gradijent', 'Grafit / tym gradient', 'Graphite / gradient smoke'), '#3d3f42'),
          sw('cobalt', T('Srebrna / plavo ogledalo', 'Argjend / pasqyrë blu', 'Silver / blue mirror'), '#7f93ad'),
          sw('bronze', T('Mat crna / bronza', 'E zezë mat / bronz', 'Matte black / bronze'), '#6b4a2e'),
        ],
      },
    ],
    specs: [
      spec(L.material, T('Karbonski polimer', 'Polimer karboni', 'Carbon polymer')),
      spec(L.shape, T('Sportski štit', 'Sportive (wrap)', 'Sport wrap')),
      spec(L.size, '55-18-148'),
      spec(L.width, '144 mm'),
      spec(L.lensType, T('Polarizovana, hidrofobna', 'Të polarizuara, hidrofobike', 'Polarised, hydrophobic')),
      spec(L.uv, 'UV400'),
      spec(L.rx, no),
      spec(L.use, T('Bicikl, planina, more', 'Biçikletë, mal, det', 'Cycling, hiking, sea')),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(19),
    badges: ['premium'],
    featured: false,
    leadDays: 2,
    warrantyYears: 2,
    sold: 22,
    age: 70,
  },
  {
    id: 'p-atlas-a12',
    slug: 'atlas-a12',
    sku: 'OM-ATL-A12',
    categoryId: 'cat-dielli',
    name: same('Atlas A12'),
    short: T(
      'Lagani sportski okvir sa dubokim sivim polarizovanim sočivima.',
      'Kornizë sportive e lehtë, me lente gri të thella të polarizuara.',
      'Lightweight sport frame with deep-grey polarised lenses.',
    ),
    description: T(
      'Atlas A12 obuhvata pogled bez pritiska na slepoočnice. Fleks šarke, zakrivljena UV400 sočiva i hidrofobni sloj čine ga odličnim za vožnju, plažu i trening na otvorenom.',
      'Atlas A12 e mbulon shikimin pa shtypur tëmthat. Menteshat flex, lentet e lakuara UV400 dhe shtresa hidrofobike e bëjnë të shkëlqyer për vozitje, plazh dhe stërvitje në natyrë.',
      'Atlas A12 wraps your view without squeezing the temples. Flex hinges, curved UV400 lenses and a hydrophobic coat make it great for driving, the beach and outdoor training.',
    ),
    price: 295,
    stock: 19,
    images: img('atlas-a12', 1),
    options: [
      {
        id: 'color',
        name: L.color,
        type: 'swatch',
        values: [
          sw('graphite', T('Grafit / duboko siva', 'Grafit / gri e thellë', 'Graphite / deep grey'), '#4a4c4e'),
          sw('bronze', T('Mat crna / bronza', 'E zezë mat / bronz', 'Matte black / bronze'), '#6b4a2e'),
          sw('ice', T('Dim / srebrno ogledalo', 'Tym / pasqyrë argjendi', 'Smoke / silver mirror'), '#9aa0a6'),
        ],
      },
    ],
    specs: [
      spec(L.material, T('Karbonski polimer i čelik', 'Polimer karboni dhe çelik inox', 'Carbon polymer and stainless steel')),
      spec(L.shape, T('Sportski', 'Sportive', 'Sport')),
      spec(L.size, '60-17-130'),
      spec(L.width, '148 mm'),
      spec(L.weight, '29 g'),
      spec(L.lensType, T('Polarizovana, kat. 3', 'Të polarizuara, kategoria 3', 'Polarised, category 3')),
      spec(L.uv, 'UV400'),
      spec(L.rx, no),
      spec(L.warranty, years(2)),
    ],
    installation: carePlus(19),
    badges: ['new'],
    featured: false,
    leadDays: 2,
    warrantyYears: 2,
    sold: 31,
    age: 22,
  },

  // ------------------------------------------------------------ PRESCRIPTION LENSES (sold per pair)
  {
    id: 'p-lens-single',
    slug: 'lente-njevizore-antirefleks',
    sku: 'OM-LAB-SV',
    categoryId: 'cat-lente',
    name: T('Jednožižna sočiva + antirefleks', 'Lente njëvizore + antirefleks', 'Single-vision lenses + anti-reflective'),
    short: T(
      'Jasan vid na daljinu ili za čitanje, sa antirefleksnim slojem.',
      'Shikim i qartë për larg ose për lexim, me shtresë antirefleks.',
      'Clear distance or reading vision, with an anti-reflective coat.',
    ),
    description: T(
      'Najčešći izbor za korekciju kratkovidosti, dalekovidosti i astigmatizma. Sočiva brusimo i centriramo prema vašem receptu i PD meri, montiramo u izabrani okvir i proveravamo na fokometru pre predaje.',
      'Zgjedhja më e zakonshme për korrigjimin e miopisë, hipermetropisë dhe astigmatizmit. Lentet i punojmë dhe i centrojmë sipas recetës dhe PD-së suaj, i montojmë në kornizën e zgjedhur dhe i kontrollojmë në fokometër para dorëzimit.',
      'The everyday choice for short-sight, long-sight and astigmatism. We surface and centre the lenses to your prescription and PD, fit them to your chosen frame and verify them on the lensmeter before handover.',
    ),
    price: 80,
    unit: 'set',
    stock: 999,
    images: img('lens-single', 1),
    options: [
      {
        id: 'index',
        name: L.index,
        type: 'button',
        values: [
          { id: '150', label: same('1.50'), priceDelta: 0 },
          { id: '160', label: T('1.60 tanja', '1.60 më e hollë', '1.60 thinner'), priceDelta: 30 },
          { id: '167', label: T('1.67 ultra tanka', '1.67 ultra e hollë', '1.67 ultra-thin'), priceDelta: 70 },
        ],
      },
    ],
    specs: [
      spec(L.coating, T('Antirefleks, tvrdi sloj, UV', 'Antirefleks, shtresë e fortë, UV', 'Anti-reflective, hard coat, UV')),
      spec(L.use, T('Daljina ili čitanje', 'Për larg ose për lexim', 'Distance or reading')),
      spec(L.ready, T('2–4 radna dana', '2–4 ditë pune', '2–4 working days')),
      spec(L.warranty, years(1)),
    ],
    installation: null,
    badges: ['bestseller'],
    featured: false,
    leadDays: 4,
    warrantyYears: 1,
    sold: 88,
    age: 200,
  },
  {
    id: 'p-lens-progressive',
    slug: 'lente-progresive',
    sku: 'OM-LAB-PR',
    categoryId: 'cat-lente',
    name: T('Progresivna sočiva', 'Lente progresive', 'Progressive lenses'),
    short: T(
      'Blizu, ekran i daljina u jednom paru — bez vidljive linije.',
      'Afër, ekran dhe larg në një palë — pa vijë të dukshme.',
      'Near, screen and distance in one pair — no visible line.',
    ),
    description: T(
      'Progresivna sočiva povezuju zone za blizinu, srednju udaljenost i daljinu. Pre izrade merimo PD, visinu fitinga i ugao okvira, a posle predaje dobijate kontrolu prilagođavanja bez naknade.',
      'Lentet progresive lidhin zonat për afër, distancë të mesme dhe larg. Para punimit masim PD-në, lartësinë e montimit dhe këndin e kornizës, ndërsa pas dorëzimit keni kontroll përshtatjeje pa pagesë.',
      'Progressive lenses blend near, intermediate and distance zones. Before production we measure PD, fitting height and frame angle — and you get a free adaptation check after handover.',
    ),
    price: 210,
    unit: 'set',
    stock: 999,
    images: img('lens-progressive', 1),
    options: [
      {
        id: 'level',
        name: L.level,
        type: 'button',
        values: [
          { id: 'standard', label: T('Standard', 'Standard', 'Standard'), priceDelta: 0 },
          { id: 'premium', label: T('Premium — šire zone', 'Premium — zona më të gjera', 'Premium — wider zones'), priceDelta: 90 },
          { id: 'individual', label: T('Individualna izrada', 'Individuale', 'Individual design'), priceDelta: 180 },
        ],
      },
    ],
    specs: [
      spec(L.coating, T('Antirefleks, tvrdi sloj, UV', 'Antirefleks, shtresë e fortë, UV', 'Anti-reflective, hard coat, UV')),
      spec(L.use, T('Blizu, ekran, daljina', 'Afër, ekran, larg', 'Near, screen, distance')),
      spec(L.ready, T('4–6 radnih dana', '4–6 ditë pune', '4–6 working days')),
      spec(L.warranty, years(1)),
    ],
    installation: null,
    badges: ['premium'],
    featured: false,
    leadDays: 6,
    warrantyYears: 1,
    sold: 47,
    age: 200,
  },
  {
    id: 'p-lens-screen',
    slug: 'lente-per-ekran',
    sku: 'OM-LAB-BL',
    categoryId: 'cat-lente',
    name: T('Sočiva za ekran (plavo svetlo)', 'Lente për ekran (dritë blu)', 'Screen lenses (blue-light)'),
    short: T(
      'Manje odsjaja i plavog svetla za digitalne dane.',
      'Më pak reflektim dhe dritë blu për ditët digjitale.',
      'Less glare and blue light for digital days.',
    ),
    description: T(
      'Sloj koji filtrira deo plavog svetla i smanjuje odsjaj sa ekrana i rasvete. Pogodno za kancelariju, studente i sve koji dnevno provode više sati za računarom ili telefonom.',
      'Shtresë që filtron një pjesë të dritës blu dhe e ul reflektimin nga ekrani e ndriçimi. E përshtatshme për zyrë, studentë dhe këdo që kalon disa orë në ditë para kompjuterit ose telefonit.',
      'A coat that filters part of the blue light and cuts reflections from screens and lighting. Suits office work, students and anyone spending hours a day on a computer or phone.',
    ),
    price: 120,
    unit: 'set',
    stock: 999,
    images: img('lens-screen', 1),
    options: [
      {
        id: 'index',
        name: L.index,
        type: 'button',
        values: [
          { id: '150', label: same('1.50'), priceDelta: 0 },
          { id: '160', label: T('1.60 tanja', '1.60 më e hollë', '1.60 thinner'), priceDelta: 30 },
        ],
      },
    ],
    specs: [
      spec(L.coating, T('Filter plavog svetla, antirefleks', 'Filtër drite blu, antirefleks', 'Blue-light filter, anti-reflective')),
      spec(L.use, T('Ekran, kancelarija, učenje', 'Ekran, zyrë, studim', 'Screens, office, study')),
      spec(L.ready, T('2–4 radna dana', '2–4 ditë pune', '2–4 working days')),
      spec(L.warranty, years(1)),
    ],
    installation: null,
    badges: [],
    featured: false,
    leadDays: 4,
    warrantyYears: 1,
    sold: 61,
    age: 150,
  },
  {
    id: 'p-lens-photochromic',
    slug: 'lente-fotokromatike',
    sku: 'OM-LAB-PH',
    categoryId: 'cat-lente',
    name: T('Fotohromatska sočiva', 'Lente fotokromatike', 'Photochromic lenses'),
    short: T(
      'Tamne na suncu, svetle u zatvorenom.',
      'Errësohen në diell, zbardhen brenda.',
      'Darken in the sun, clear indoors.',
    ),
    description: T(
      'Jedan par za unutra i napolje: sočiva automatski tamne na UV svetlu i vraćaju se u providno za nekoliko minuta. Dostupna u sivoj i braon nijansi, sa antirefleksom.',
      'Një palë për brenda dhe jashtë: lentet errësohen automatikisht nën dritën UV dhe kthehen në të tejdukshme brenda pak minutash. Në ngjyrë gri ose kafe, me antirefleks.',
      'One pair for indoors and out: the lenses darken automatically under UV and return to clear within minutes. Grey or brown tint, with anti-reflective coat.',
    ),
    price: 189,
    unit: 'set',
    stock: 999,
    images: img('lens-photochromic', 1),
    options: [
      {
        id: 'tint',
        name: L.tint,
        type: 'swatch',
        values: [sw('grey', T('Siva', 'Gri', 'Grey'), '#5d6166'), sw('brown', T('Braon', 'Kafe', 'Brown'), '#7a5a3e')],
      },
    ],
    specs: [
      spec(L.coating, T('Fotohromatska, antirefleks, UV400', 'Fotokromatike, antirefleks, UV400', 'Photochromic, anti-reflective, UV400')),
      spec(L.use, T('Unutra i napolje', 'Brenda dhe jashtë', 'Indoors and outdoors')),
      spec(L.ready, T('3–5 radnih dana', '3–5 ditë pune', '3–5 working days')),
      spec(L.warranty, years(1)),
    ],
    installation: null,
    badges: [],
    featured: false,
    leadDays: 5,
    warrantyYears: 1,
    sold: 35,
    age: 150,
  },
  {
    id: 'p-lens-sun-rx',
    slug: 'lente-dielli-me-dioptri',
    sku: 'OM-LAB-SR',
    categoryId: 'cat-lente',
    name: T('Sunčana sočiva sa dioptrijom', 'Lente dielli me dioptri', 'Prescription sun lenses'),
    short: T(
      'Vaš recept u nijansi naočara za sunce, po želji polarizovan.',
      'Receta juaj në ngjyrën e syzeve të diellit, sipas dëshirës e polarizuar.',
      'Your prescription in a sun tint, polarised if you like.',
    ),
    description: T(
      'Za vozače i sve koji nose dioptriju i leti. Sočiva bojimo u sivu, braon ili zelenu nijansu kategorije 3, a polarizacija uklanja odsjaj sa puta i vode.',
      'Për shoferët dhe këdo që mban dioptri edhe në verë. Lentet i ngjyrosim në gri, kafe ose jeshile të kategorisë 3, ndërsa polarizimi e heq shkëlqimin nga rruga dhe uji.',
      'For drivers and anyone who needs their prescription in summer too. We tint the lenses grey, brown or green (category 3), and polarisation removes glare from road and water.',
    ),
    price: 180,
    unit: 'set',
    stock: 999,
    images: img('lens-sun-rx', 1),
    options: [
      {
        id: 'tint',
        name: L.tint,
        type: 'swatch',
        values: [
          sw('grey', T('Siva', 'Gri', 'Grey'), '#4d5156'),
          sw('brown', T('Braon', 'Kafe', 'Brown'), '#6e4f35'),
          sw('green', T('Zelena', 'Jeshile', 'Green'), '#3f5444'),
        ],
      },
      {
        id: 'polar',
        name: T('Polarizacija', 'Polarizimi', 'Polarisation'),
        type: 'button',
        values: [
          { id: 'no', label: T('Bez', 'Pa', 'No'), priceDelta: 0 },
          { id: 'yes', label: T('Polarizovana', 'E polarizuar', 'Polarised'), priceDelta: 45 },
        ],
      },
    ],
    specs: [
      spec(L.coating, T('Nijansa kat. 3, UV400', 'Ngjyrim kategoria 3, UV400', 'Category 3 tint, UV400')),
      spec(L.use, T('Vožnja, more, planina', 'Vozitje, det, mal', 'Driving, sea, mountains')),
      spec(L.ready, T('4–6 radnih dana', '4–6 ditë pune', '4–6 working days')),
      spec(L.warranty, years(1)),
    ],
    installation: null,
    badges: [],
    featured: false,
    leadDays: 6,
    warrantyYears: 1,
    sold: 26,
    age: 120,
  },
  {
    id: 'p-lens-thin',
    slug: 'lente-ultra-te-holla-174',
    sku: 'OM-LAB-174',
    categoryId: 'cat-lente',
    name: T('Ultra tanka sočiva 1.74', 'Lente ultra të holla 1.74', 'Ultra-thin 1.74 lenses'),
    short: T(
      'Najtanja sočiva za visoke dioptrije.',
      'Lentet më të holla për dioptri të larta.',
      'Our thinnest lenses for strong prescriptions.',
    ),
    description: T(
      'Sočiva visokog indeksa 1.74 do 40% su tanja od standardnih, pa okvir ostaje lagan i estetski čist i kod jake kratkovidosti. Uključen premium antirefleks i sloj protiv ogrebotina.',
      'Lentet me indeks të lartë 1.74 janë deri në 40% më të holla se ato standarde, kështu që korniza mbetet e lehtë dhe estetikisht e pastër edhe me miopi të fortë. Përfshihet antirefleks premium dhe shtresë kundër gërvishtjeve.',
      'High-index 1.74 lenses are up to 40% thinner than standard ones, so the frame stays light and clean-looking even with strong short-sight. Premium anti-reflective and scratch-resistant coats included.',
    ),
    price: 245,
    unit: 'set',
    stock: 999,
    images: img('lens-thin', 1),
    options: [],
    specs: [
      spec(L.index, '1.74'),
      spec(L.coating, T('Premium antirefleks, protiv ogrebotina', 'Antirefleks premium, kundër gërvishtjeve', 'Premium anti-reflective, scratch-resistant')),
      spec(L.use, T('Dioptrija iznad ±6', 'Dioptri mbi ±6', 'Prescriptions above ±6')),
      spec(L.ready, T('5–7 radnih dana', '5–7 ditë pune', '5–7 working days')),
      spec(L.warranty, years(1)),
    ],
    installation: null,
    badges: ['premium'],
    featured: false,
    leadDays: 7,
    warrantyYears: 1,
    sold: 12,
    age: 90,
  },

  // ------------------------------------------------------------ SMART GLASSES (on request — price & availability confirmed by the store)
  {
    id: 'p-rayban-meta-wayfarer',
    slug: 'ray-ban-meta-gen-3-wayfarer',
    sku: 'OM-SG-RBM-WF',
    categoryId: 'cat-smart',
    name: same('Ray-Ban Meta Wayfarer (Gen 3)'),
    short: T(
      'Klasični Wayfarer sa kamerom od 12 MP, 3K videom i Meta AI — za svaki dan.',
      'Wayfarer-i klasik me kamerë 12 MP, video 3K dhe Meta AI — për çdo ditë.',
      'The classic Wayfarer with a 12 MP camera, 3K video and Meta AI — for every day.',
    ),
    description: T(
      'Ray-Ban Meta (Gen 3) Wayfarer zadržava oblik koji svi znaju, a dodaje kameru od 12 MP za fotografije i 3K video bez ruku, otvorene zvučnike za muziku i pozive i šest mikrofona koji smanjuju pozadinsku buku. Baterija traje do oko 9 sati, u zavisnosti od korišćenja.\n\nProbajte ih u optici, povezaćemo ih sa vašim telefonom i — kada model to dozvoljava — izraditi dioptrijska sočiva u našoj laboratoriji. Cena, boje i dostupnost potvrđuju se na upit.',
      'Ray-Ban Meta (Gen 3) Wayfarer e ruan formën që e njeh të gjithë, por shton një kamerë 12 MP për foto dhe video 3K pa i përdorur duart, altoparlantë të hapur për muzikë e thirrje dhe gjashtë mikrofona që e ulin zhurmën e sfondit. Bateria zgjat deri në rreth 9 orë, varësisht nga përdorimi.\n\nProvojini në optikë: ua lidhim me telefonin dhe — kur modeli e lejon — ua punojmë lentet me dioptri në laboratorin tonë. Çmimi, ngjyrat dhe disponueshmëria konfirmohen sipas kërkesës.',
      'Ray-Ban Meta (Gen 3) Wayfarer keeps the shape everyone knows and adds a 12 MP camera for hands-free photos and 3K video, open-ear speakers for music and calls, and six microphones that cut background noise. The battery lasts up to about 9 hours, depending on use.\n\nTry them on in store: we pair them with your phone and — where the model allows — make prescription lenses in our own lab. Price, colours and availability are confirmed on request.',
    ),
    ...onRequest,
    images: sgImg('rb-wayfarer'),
    options: [
      sgColor(
        sw('shiny-black', T('Sjajna crna', 'E zezë me shkëlqim', 'Shiny black'), '#1d1c1a'),
        sw('matte-black', T('Mat crna', 'E zezë mat', 'Matte black'), '#3a3a3a'),
        sw('havana', T('Havana', 'Havana (breshkë)', 'Havana'), '#5a3a26'),
      ),
      optSmartLenses,
    ],
    specs: [
      spec(SG.style, 'Wayfarer'),
      ...sgGen3,
      sgPairs(
        'Mat crna: providna, siva ili Transitions Graphite Green. Sjajna crna: polarizovana zelena ili Transitions Grey. Havana: zelena G-15.',
        'E zezë mat: të qarta, gri ose Transitions Graphite Green. E zezë me shkëlqim: jeshile të polarizuara ose Transitions Grey. Havana: jeshile G-15.',
        'Matte black: clear, grey or Transitions Graphite Green. Shiny black: polarized green or Transitions Grey. Havana: G-15 green.',
      ),
      sgRx,
      sgLed,
      sgApp,
      sgAvail,
    ],
    badges: ['new'],
    featured: true,
    age: 19,
  },
  {
    id: 'p-rayban-meta-aviator',
    slug: 'ray-ban-meta-gen-3-aviator',
    sku: 'OM-SG-RBM-AV',
    categoryId: 'cat-smart',
    name: same('Ray-Ban Meta Aviator (Gen 3)'),
    short: T(
      'Avijator sa kamerom od 12 MP, otvorenim zvukom i glasovnim asistentom Meta AI.',
      'Aviatori me kamerë 12 MP, audio të hapur dhe asistentin zanor Meta AI.',
      'The aviator with a 12 MP camera, open-ear audio and the Meta AI voice assistant.',
    ),
    description: T(
      'Avijatorska silueta sa sočivima u obliku kapi, sada sa kamerom od 12 MP, 3K videom i šest mikrofona. Fotografišite i snimajte bez ruku, slušajte muziku bez zatvaranja ušiju i pitajte glasovnog asistenta — njegove funkcije i jezici zavise od zemlje. Baterija: do oko 9 sati.\n\nU optici podešavamo okvir prema vašem licu, povezujemo naočare sa telefonom i pokazujemo koja sočiva — sunčana, dioptrijska ili Transitions — odgovaraju modelu. Raspon dioptrije koji proizvođač navodi za Aviator je od −6.00 do +4.00, uži nego kod ostalih modela.',
      'Silueta aviator me lente në formë pike, tani me kamerë 12 MP, video 3K dhe gjashtë mikrofona. Bëni foto e video pa duar, dëgjoni muzikë pa i mbyllur veshët dhe pyetni asistentin zanor — funksionet dhe gjuhët e tij varen nga vendi. Bateria: deri në rreth 9 orë.\n\nNë optikë ua rregullojmë kornizën sipas fytyrës, i lidhim me telefonin dhe ju tregojmë cilat lente — dielli, me dioptri apo Transitions — përshtaten me modelin. Gama e dioptrisë që prodhuesi e jep për Aviator është nga −6.00 deri +4.00, më e ngushtë se te modelet e tjera.',
      'The teardrop aviator silhouette, now with a 12 MP camera, 3K video and six microphones. Take photos and video hands-free, listen to music without covering your ears and ask the voice assistant — its features and languages vary by country. Battery: up to about 9 hours.\n\nIn store we adjust the frame to your face, pair the glasses with your phone and show you which lenses — sun, prescription or Transitions — work with the model. The maker’s prescription range for the Aviator is −6.00 to +4.00, narrower than for the other styles.',
    ),
    ...onRequest,
    images: sgImg('rb-aviator'),
    options: [
      sgColor(
        sw('havana', T('Havana', 'Havana (breshkë)', 'Havana'), '#5a3a26'),
        sw('shiny-black', T('Sjajna crna', 'E zezë me shkëlqim', 'Shiny black'), '#1d1c1a'),
        sw('umber', T('Transparent Umber (providna braon)', 'Transparent Umber (kafe transparente)', 'Transparent Umber'), '#8a5a3c'),
      ),
      optSmartLenses,
    ],
    specs: [
      spec(SG.style, T('Avijator', 'Aviator', 'Aviator')),
      ...sgGen3,
      sgPairs(
        'Havana: tamno braon ili Transitions providna–braon. Sjajna crna: polarizovana zelena ili Transitions providna–zelena. Transparent Umber: Transitions providna–žad.',
        'Havana: kafe të errëta ose Transitions të qarta–kafe. E zezë me shkëlqim: jeshile të polarizuara ose Transitions të qarta–jeshile. Transparent Umber: Transitions të qarta–jade.',
        'Havana: dark brown or Clear/Brown Transitions. Shiny black: polarized green or Clear/Green Transitions. Transparent Umber: Clear/Jade Transitions.',
      ),
      sgRxAviator,
      sgLed,
      sgApp,
      sgAvail,
    ],
    badges: ['new'],
    featured: false,
    age: 19,
  },
  {
    id: 'p-rayban-meta-zena',
    slug: 'ray-ban-meta-gen-3-zena',
    sku: 'OM-SG-RBM-ZN',
    categoryId: 'cat-smart',
    name: same('Ray-Ban Meta Zena (Gen 3)'),
    short: T(
      'Elegantni cat-eye sa kamerom od 12 MP i 3K videom.',
      'Cat-eye elegante me kamerë 12 MP dhe video 3K.',
      'An elegant cat-eye with a 12 MP camera and 3K video.',
    ),
    description: T(
      'Zena je cat-eye silueta treće generacije Ray-Ban Meta: nežna na licu, sa kamerom od 12 MP, 3K videom, otvorenim zvučnicima i šest mikrofona za jasnije pozive. Baterija traje do oko 9 sati.\n\nO brojnim kombinacijama sočiva i boja — uključujući Transitions — pitajte u optici; ako nosite dioptriju, proverićemo da li možemo da izradimo dioptrijska sočiva za ovaj model.',
      'Zena është silueta cat-eye e gjeneratës së tretë Ray-Ban Meta: e butë në fytyrë, me kamerë 12 MP, video 3K, altoparlantë të hapur dhe gjashtë mikrofona për thirrje më të qarta. Bateria zgjat deri në rreth 9 orë.\n\nPër kombinimet e shumta të lenteve dhe ngjyrave — përfshirë Transitions — pyetni në optikë; nëse mbani dioptri, kontrollojmë nëse mund t’i punojmë lentet me recetë për këtë model.',
      'Zena is the cat-eye silhouette of the third Ray-Ban Meta generation: soft on the face, with a 12 MP camera, 3K video, open-ear speakers and six microphones for clearer calls. The battery lasts up to about 9 hours.\n\nAsk in store about the many lens and colour combinations — Transitions included; if you wear a prescription, we check whether we can make prescription lenses for this model.',
    ),
    ...onRequest,
    images: sgImg('rb-zena'),
    options: [
      sgColor(
        sw('shiny-black', T('Sjajna crna', 'E zezë me shkëlqim', 'Shiny black'), '#1d1c1a'),
        sw('havana', T('Havana', 'Havana (breshkë)', 'Havana'), '#5a3a26'),
        sw('grey-lilac', T('Milky Grey Lilac (mlečna sivo-lila)', 'Milky Grey Lilac (gri-lila qumështore)', 'Milky Grey Lilac'), '#b9afc0'),
      ),
      optSmartLenses,
    ],
    specs: [
      spec(SG.style, T('Zena (cat-eye)', 'Zena (cat-eye)', 'Zena (cat-eye)')),
      ...sgGen3,
      sgPairs(
        'Sjajna crna: providna, siva, polarizovana zelena ili Transitions Graphite Green. Havana: braon gradijent. Milky Grey Lilac: Transitions providna–bakarna.',
        'E zezë me shkëlqim: të qarta, gri, jeshile të polarizuara ose Transitions Graphite Green. Havana: kafe gradient. Milky Grey Lilac: Transitions të qarta–bakri.',
        'Shiny black: clear, grey, polarized green or Transitions Graphite Green. Havana: gradient brown. Milky Grey Lilac: Clear/Copper Transitions.',
      ),
      sgRx,
      sgLed,
      sgApp,
      sgAvail,
    ],
    badges: ['new'],
    featured: false,
    age: 19,
  },
  {
    id: 'p-meta-rayban-display',
    slug: 'meta-ray-ban-display',
    sku: 'OM-SG-MRD',
    categoryId: 'cat-smart',
    name: same('Meta Ray-Ban Display'),
    short: T(
      'Naočare sa malim ekranom u sočivu — navigacija, poruke i titlovi, uz narukvicu.',
      'Syze me ekran të vogël në lente — navigim, mesazhe dhe titra, me byzylyk.',
      'Glasses with a small in-lens display — navigation, messages and captions, with a wristband.',
    ),
    description: T(
      'Meta Ray-Ban Display dodaje mali ekran u sočivu: navigaciju, poruke, titlove uživo i pregled fotografija, bez vađenja telefona. Upravlja se narukvicom.\n\nSvaki par dolazi sa sočivima Transitions, providnim do sivih. Dioptrija je moguća samo ako se poruči od proizvođača zajedno sa naočarima (jednožižna, od −4.00 do +4.00); ne može se ugraditi ni promeniti naknadno.\n\nProdaju se u SAD, Velikoj Britaniji, Kanadi, Francuskoj, Nemačkoj i Italiji. Dostupnost za Kosovo i uslove potvrđujemo na upit — ostavite kontakt i javićemo vam.',
      'Meta Ray-Ban Display shton një ekran të vogël brenda lentes: udhëzime për navigim, mesazhe, titra të drejtpërdrejta dhe parapamje të fotove, pa e nxjerrë telefonin. Kontrollohen me një byzylyk në dorë.\n\nÇdo palë vjen me lente Transitions, nga të qarta në gri. Dioptria është e mundur vetëm kur porositet nga prodhuesi bashkë me syzet (njëvizore, nga −4.00 deri +4.00); nuk mund të vendoset as të ndërrohet më vonë.\n\nShiten në SHBA, Britani, Kanada, Francë, Gjermani dhe Itali. Disponueshmërinë për Kosovën dhe kushtet ua konfirmojmë sipas kërkesës — lini kontaktin dhe ju njoftojmë.',
      'Meta Ray-Ban Display adds a small display inside the lens: directions, messages, live captions and photo previews, without reaching for your phone. You control them with a wristband.\n\nEvery pair comes with Clear to Grey Transitions lenses. A prescription is possible only when it is ordered from the maker together with the glasses (single vision, −4.00 to +4.00); it cannot be fitted or changed afterwards.\n\nThey are sold in the US, UK, Canada, France, Germany and Italy. We confirm availability for Kosovo and terms on request — leave your details and we’ll let you know.',
    ),
    ...onRequest,
    images: sgImg('rb-display'),
    options: [
      sgColor(sw('black', T('Crna', 'E zezë', 'Black'), '#1d1c1a'), sw('sand', T('Peščana', 'Rërë', 'Sand'), '#cdbb9f')),
      optDisplayLenses,
    ],
    specs: [
      spec(SG.display, T('Mali ekran u sočivu (heads-up)', 'Ekran i vogël në lente (heads-up)', 'Small in-lens heads-up display')),
      spec(SG.features, T('Navigacija, poruke, titlovi uživo, pregled fotografija', 'Navigim, mesazhe, titra live, parapamje e fotove', 'Navigation, messages, live captions, photo preview')),
      spec(SG.control, T('Narukvica (wristband)', 'Me byzylyk (wristband)', 'Wristband')),
      spec(SG.camera, '12 MP'),
      spec(SG.battery, T('do 6 sati (+ do 24 sata iz kutije za punjenje)', 'deri në 6 orë (+ deri në 24 orë nga kutia e karikimit)', 'up to 6 h (+ up to 24 h from the charging case)')),
      spec(SG.markets, T('SAD, Velika Britanija, Kanada, Francuska, Nemačka i Italija', 'SHBA, Britania e Madhe, Kanadaja, Franca, Gjermania dhe Italia', 'US, UK, Canada, France, Germany and Italy')),
      spec(SG.assistant, T('Funkcije i jezici zavise od zemlje', 'Funksionet dhe gjuhët varen nga vendi', 'Features and languages vary by country')),
      sgRxDisplay,
      sgLed,
      sgApp,
      spec(SG.avail, T('Na upit — dostupnost za Kosovo se potvrđuje', 'Sipas kërkesës — disponueshmëria për Kosovën konfirmohet', 'On request — availability for Kosovo to be confirmed')),
    ],
    badges: ['new'],
    featured: false,
    age: 16,
  },
  {
    id: 'p-rayban-meta-audio',
    slug: 'ray-ban-meta-audio',
    sku: 'OM-SG-RBM-AU',
    categoryId: 'cat-smart',
    name: same('Ray-Ban Meta Audio'),
    short: T(
      'Bez kamere: muzika, podkasti i pozivi. Baterija: do oko 12 sati mešovitog korišćenja.',
      'Pa kamerë: muzikë, podkaste dhe thirrje. Bateria: deri në rreth 12 orë në përdorim të përzier.',
      'No camera: music, podcasts and calls. Battery: up to about 12 hours of mixed use.',
    ),
    description: T(
      'Za one koji žele zvuk i glasovnog asistenta, ali ne i kameru. Ray-Ban Meta Audio pušta muziku i podkaste i prima pozive preko otvorenih zvučnika, a baterija traje do oko 12 sati — uz kutiju za punjenje i duže. Postoji u dva stila, Burbank (pravougaoni) i Clubmaster; teži od oko 43 g, u zavisnosti od stila i veličine, i podržava dioptrijska sočiva.\n\nMiran izbor za kancelariju, školu ili mesta gde kamera nije dobrodošla. U optici izrađujemo sočiva po vašem receptu i povezujemo naočare sa telefonom.',
      'Për ata që duan audio dhe asistent zanor, por jo kamerë. Ray-Ban Meta Audio luan muzikë e podkaste dhe merr thirrje me altoparlantë të hapur, ndërsa bateria zgjat deri në rreth 12 orë — me kutinë e karikimit edhe më gjatë. Vjen në dy stile, Burbank (drejtkëndor) dhe Clubmaster; peshon nga rreth 43 g, varësisht nga stili dhe madhësia, dhe mbështet lente me recetë.\n\nZgjedhje e qetë për zyrë, shkollë apo vende ku kamera nuk është e mirëpritur. Në optikë ua punojmë lentet sipas recetës dhe ua lidhim syzet me telefonin.',
      'For anyone who wants audio and a voice assistant, but no camera. Ray-Ban Meta Audio plays music and podcasts and takes calls through open-ear speakers, with up to about 12 hours of battery — longer with the charging case. It comes in two styles, Burbank (rectangular) and Clubmaster (browline); it weighs from about 43 g, depending on style and size, and supports prescription lenses.\n\nA calm choice for the office, school or places where cameras aren’t welcome. In store we make lenses to your prescription and pair the glasses with your phone.',
    ),
    ...onRequest,
    images: sgImg('rb-audio'),
    options: [
      sgColor(
        sw('matte-black', T('Mat crna (Burbank)', 'E zezë mat (Burbank)', 'Matte black (Burbank)'), '#2f2f2f'),
        sw('havana', T('Havana', 'Havana (breshkë)', 'Havana'), '#5a3a26'),
        sw('grey', T('Providna siva (Clubmaster)', 'Gri transparente (Clubmaster)', 'Transparent Iron Grey (Clubmaster)'), '#b9b6b0'),
      ),
      optSmartLenses,
    ],
    specs: [
      spec(SG.style, T('Burbank (pravougaoni) ili Clubmaster', 'Burbank (drejtkëndor) ose Clubmaster', 'Burbank (rectangular) or Clubmaster (browline)')),
      spec(SG.camera, T('Ne — bez kamere', 'Jo — pa kamerë', 'No — no camera')),
      spec(SG.battery, T('do ~12 sati mešovitog korišćenja, ~6 sati neprekidnog zvuka (+ do 48 sati iz kutije za punjenje)', 'deri ~12 orë përdorim i përzier, ~6 orë audio pa ndërprerje (+ deri në 48 orë nga kutia e karikimit)', 'up to ~12 h of mixed use, ~6 h of non-stop audio (+ up to 48 h from the charging case)')),
      spec(L.weight, T('od ~43 g (zavisi od stila i veličine)', 'nga ~43 g (varet nga stili dhe madhësia)', 'from ~43 g (depends on style and size)')),
      spec(SG.audio, T('Muzika, podkasti i pozivi (open-ear)', 'Muzikë, podkaste dhe thirrje (open-ear)', 'Music, podcasts and calls (open-ear)')),
      spec(SG.assistant, T('Glasovni — funkcije i jezici zavise od zemlje', 'Zanor — funksionet dhe gjuhët varen nga vendi', 'Voice — features and languages vary by country')),
      sgPairs(
        'Mat crna postoji samo kao Burbank, providna siva (Transparent Iron Grey) samo kao Clubmaster, Havana u oba stila; sočiva zavise od para.',
        'E zeza mat ekziston vetëm si Burbank, gria transparente (Transparent Iron Grey) vetëm si Clubmaster, Havana në të dy stilet; lentet varen nga çifti.',
        'Matte black exists only as Burbank, Transparent Iron Grey only as Clubmaster, Havana in both styles; the lenses depend on the pair.',
      ),
      sgRx,
      sgApp,
      sgAvail,
    ],
    badges: ['new'],
    featured: false,
    age: 19,
  },
  {
    id: 'p-oakley-meta-hstn',
    slug: 'oakley-meta-hstn',
    sku: 'OM-SG-OKM-HS',
    categoryId: 'cat-smart',
    name: same('Oakley Meta HSTN'),
    short: T(
      'Oakley Meta sa kamerom, zvukom i glasovnim asistentom — lifestyle silueta HSTN.',
      'Oakley Meta me kamerë, audio dhe asistent zanor — silueta lifestyle HSTN.',
      'Oakley Meta with a camera, audio and a voice assistant — the HSTN lifestyle silhouette.',
    ),
    description: T(
      'HSTN je lifestyle model Oakley Meta: kamera, zvuk i glasovni asistent u okruglom Oakley okviru. Svaki HSTN ima istu tehnologiju: kameru od 12 MP, video do 3K, do 8 sati po punjenju i do 48 sati više iz kutije za punjenje, pet mikrofona, otvorene zvučnike, 32 GB memorije, 53 g i otpornost na prskanje IPX4. Verzije se razlikuju samo po boji okvira i sočivima.\n\nZa intenzivnije aktivnosti Oakley Meta ima i sportski model Vanguard; pitajte za dostupnost. U optici ih probajte, podesićemo ih i proveriti vaš recept prema rasponu proizvođača (od −12.00 do +6.00).',
      'HSTN është modeli lifestyle i Oakley Meta: kamerë, audio dhe asistent zanor në një kornizë të rrumbullakët Oakley. Çdo HSTN ka të njëjtën teknologji: kamerë 12 MP, video deri në 3K, deri në 8 orë me një karikim dhe deri në 48 orë më shumë nga kutia e karikimit, pesë mikrofona, altoparlantë të hapur, 32 GB memorie, 53 g dhe rezistencë ndaj spërkatjeve IPX4. Versionet ndryshojnë vetëm në ngjyrën e kornizës dhe në lente.\n\nPër aktivitete më intensive Oakley Meta ka edhe modelin sportiv Vanguard; pyetni për disponueshmërinë. Në optikë i provoni, ua rregullojmë dhe e kontrollojmë recetën tuaj sipas gamës së prodhuesit (nga −12.00 deri +6.00).',
      'HSTN is the lifestyle model from Oakley Meta: a camera, audio and a voice assistant in a round Oakley frame. Every HSTN has the same technology: a 12 MP camera, video up to 3K, up to 8 hours per charge and up to 48 hours more from the charging case, five microphones, open-ear speakers, 32 GB of storage, 53 g and IPX4 splash resistance. Versions differ only in frame colour and lenses.\n\nFor more intense activity Oakley Meta also makes the Vanguard sport wrap; ask us about availability. Try them on in store, let us adjust them and check your prescription against the maker’s range (−12.00 to +6.00).',
    ),
    ...onRequest,
    images: sgImg('oakley-hstn'),
    options: [
      sgColor(
        sw('black', T('Crna', 'E zezë', 'Black'), '#1d1c1a'),
        sw('brown', T('Brown Smoke (dimno braon)', 'Brown Smoke (kafe e tymtë)', 'Brown Smoke'), '#4b3022'),
        sw('clear', T('Providna', 'Transparente', 'Clear'), '#d9d4c9'),
      ),
      optSmartLenses,
    ],
    specs: [
      spec(SG.style, 'Lifestyle (HSTN)'),
      spec(SG.features, T('Kamera, zvuk i glasovni asistent', 'Kamerë, audio dhe asistent zanor', 'Camera, audio and voice assistant')),
      spec(SG.camera, '12 MP'),
      spec(SG.video, '3K'),
      spec(SG.battery, T('do 8 sati (+ do 48 sati iz kutije za punjenje)', 'deri në 8 orë (+ deri në 48 orë nga kutia e karikimit)', 'up to 8 h (+ up to 48 h from the charging case)')),
      spec(SG.mics, T('5 mikrofona', '5 mikrofona', '5 microphones')),
      sgOpenEar,
      spec(L.weight, '53 g'),
      spec(SG.water, T('IPX4 — prskanje, kiša i znoj', 'IPX4 — spërkatje, shi dhe djersë', 'IPX4 — splashes, rain and sweat')),
      spec(SG.assistant, T('Funkcije i jezici zavise od zemlje', 'Funksionet dhe gjuhët varen nga vendi', 'Features and languages vary by country')),
      sgPairs(
        'Crna: providna, Prizm Black Polarized, Prizm Dark Golf ili Transitions Amethyst. Brown Smoke: Prizm Deep Water Polarized. Providna: Transitions Grey.',
        'E zezë: të qarta, Prizm Black Polarized, Prizm Dark Golf ose Transitions Amethyst. Brown Smoke: Prizm Deep Water Polarized. Transparente: Transitions Grey.',
        'Black: clear, Prizm Black Polarized, Prizm Dark Golf or Transitions Amethyst. Brown Smoke: Prizm Deep Water Polarized. Clear: Transitions Grey.',
      ),
      sgRx,
      sgLed,
      sgApp,
      sgAvail,
    ],
    badges: [],
    featured: false,
    age: 70,
  },
];

/* ------------------------------------------------------------------ */
/* The shop's own frames — photographed in store (src/data/frames.ts)  */
/* ------------------------------------------------------------------ */
// The concept frames above came with the first demo; the real stock replaces them in the shop. They stay in the data as
// archived, so demo orders, stock moves and purchase orders that mention them still resolve.
const CONCEPT_FRAMES = new Set(['p-prism-m2', 'p-nova-n04', 'p-origin-o06', 'p-vortex-x1', 'p-eclipse-e05', 'p-solstice-s7', 'p-riviera-r8', 'p-meridian-m9', 'p-nera-n10', 'p-lumen-l11', 'p-arc-v3', 'p-atlas-a12']);

// [spec value, adjective in a name/sentence] per language; the spec's English value drives the shop's shape filter.
const SHAPE: Record<FrameShapeKey, { spec: L10n; name: L10n; sunName: L10n; adj: L10n }> = {
  rectangle: { spec: T('Pravougaoni', 'Drejtkëndore', 'Rectangle'), name: T('Pravougaoni', 'Drejtkëndore', 'Rectangle'), sunName: T('Pravougaone', 'Drejtkëndore', 'Rectangle'), adj: T('pravougaon', 'drejtkëndore', 'rectangular') },
  square: { spec: T('Kvadratni', 'Katrore', 'Square'), name: T('Kvadratni', 'Katrore', 'Square'), sunName: T('Kvadratne', 'Katrore', 'Square'), adj: T('kvadratn', 'katrore', 'square') },
  round: { spec: T('Okrugli', 'E rrumbullakët', 'Round'), name: T('Okrugli', 'Rrethore', 'Round'), sunName: T('Okrugle', 'Rrethore', 'Round'), adj: T('okrugl', 'rrethore', 'round') },
  oval: { spec: T('Ovalni', 'Ovale', 'Oval'), name: T('Ovalni', 'Ovale', 'Oval'), sunName: T('Ovalne', 'Ovale', 'Oval'), adj: T('ovaln', 'ovale', 'oval') },
  panto: { spec: same('Panto'), name: same('Panto'), sunName: same('Panto'), adj: T('panto', 'panto', 'panto') },
  aviator: { spec: T('Avijator', 'Aviator', 'Aviator'), name: T('Avijator', 'Aviator', 'Aviator'), sunName: T('Avijator', 'Aviator', 'Aviator'), adj: T('avijator', 'aviator', 'aviator') },
  'cat-eye': { spec: same('Cat-eye'), name: same('Cat-eye'), sunName: same('Cat-eye'), adj: T('cat-eye', 'cat-eye', 'cat-eye') },
  geometric: { spec: T('Geometrijski', 'Gjeometrike', 'Geometric'), name: T('Geometrijski', 'Gjeometrike', 'Geometric'), sunName: T('Geometrijske', 'Gjeometrike', 'Geometric'), adj: T('geometrijsk', 'gjeometrike', 'geometric') },
  browline: { spec: same('Browline'), name: same('Browline'), sunName: same('Browline'), adj: T('browline', 'browline', 'browline') },
  wrap: { spec: T('Sportski', 'Sportive', 'Sport'), name: T('Sportski', 'Sportive', 'Sport'), sunName: T('Sportske', 'Sportive', 'Sport'), adj: T('sportsk', 'sportive', 'sport') },
};
// Serbian adjectives above are stems: + "i" for a frame (okvir), + "e" for sunglasses (naočare); invariable words stay as they are.
const srAdj = (stem: string, sun: boolean) => (/[^aeiou]$/.test(stem) && !/^(panto|cat-eye|browline|avijator)$/.test(stem) ? stem + (sun ? 'e' : 'i') : stem);

const TITANIUM: Partial<Record<FrameRow['material'], { spec: L10n; of: L10n }>> = {
  metal: { spec: T('Titan', 'Titan', 'Titanium'), of: T('od titana', 'prej titani', 'in titanium') },
  mixed: { spec: T('Acetat i titan', 'Acetat dhe titan', 'Acetate and titanium'), of: T('od acetata i titana', 'prej acetati dhe titani', 'in acetate and titanium') },
};

const MATERIAL: Record<FrameRow['material'], { spec: L10n; of: L10n; tag: string }> = {
  acetate: { spec: T('Acetat', 'Acetat', 'Acetate'), of: T('od acetata', 'prej acetati', 'in acetate'), tag: 'acetat' },
  metal: { spec: T('Metal', 'Metal', 'Metal'), of: T('od metala', 'prej metali', 'in metal'), tag: 'metal' },
  mixed: { spec: T('Acetat i metal', 'Acetat dhe metal', 'Acetate and metal'), of: T('od acetata i metala', 'prej acetati dhe metali', 'in acetate and metal'), tag: 'acetat' },
};

const AUDIENCE: Record<FrameRow['audience'], { spec: L10n; tags: string[] }> = {
  men: { spec: T('Muškarci', 'Meshkuj', 'Men'), tags: ['meshkuj'] },
  women: { spec: T('Žene', 'Femra', 'Women'), tags: ['femra'] },
  unisex: { spec: T('Uniseks', 'Unisex', 'Unisex'), tags: ['meshkuj', 'femra', 'unisex'] },
  kids: { spec: T('Deca', 'Fëmijë', 'Kids'), tags: ['femije'] },
};

const F = {
  brand: T('Brend', 'Marka', 'Brand'),
  model: T('Model', 'Modeli', 'Model'),
  frameColour: T('Boja okvira', 'Ngjyra e kornizës', 'Frame colour'),
  forWhom: T('Za', 'Për', 'For'),
  clip: T('Klips za sunce', 'Klips dielli', 'Sun clip-on'),
  clipValue: T('Magnetni, u kompletu', 'Magnetik, i përfshirë', 'Magnetic, included'),
  sunRx: T('Prema modelu — pitajte u optici', 'Sipas modelit — pyetni në optikë', 'Depends on the model — ask in store'),
};
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const lowL = (v: L10n): L10n => ({ me: low(v.me), sq: low(v.sq), en: low(v.en) });
const DAY = 86400000;
// shown first in the shop's default order and in the try-on studio (the home page's "From our display" picks)
const FEATURED_FRAMES = new Set([
  'guess-gu50192-o215', 'ray-ban-rb4147-d009', 'max-co-mo5176-o227', 'harley-davidson-hd50134-o232',
  'ray-ban-rb3016-d100', 'timberland-tb50125-o214', 'vogue-eyewear-vo5313-o050', 'armani-exchange-aviator-d017',
]);

/** Names: "Brand model" when the model code is printed on the frame, else "Brand shape"; clashes get the colour, then a number. */
function frameNames(rows: FrameRow[]): L10n[] {
  const base = rows.map((r) => {
    const s = SHAPE[r.shape];
    const sun = r.kind === 'sun';
    const label = (k: keyof L10n) => (r.brand ? `${r.brand} ${r.model ?? (sun ? s.sunName : s.name)[k]}` : '');
    const generic: L10n = sun
      ? T(`${s.sunName.me} naočare za sunce`, `Syze dielli ${lowL(s.name).sq}`, `${s.name.en} sunglasses`)
      : T(`${s.name.me} okvir`, `Kornizë ${lowL(s.name).sq}`, `${s.name.en} frame`);
    const name: L10n = r.brand ? { me: label('me'), sq: label('sq'), en: label('en') } : generic;
    return r.clip ? T(`${name.me} + klips za sunce`, `${name.sq} + klips dielli`, `${name.en} + sun clip`) : name;
  });
  const uses = new Map<string, number>();
  for (const n of base) uses.set(n.en, (uses.get(n.en) ?? 0) + 1);
  const out = base.map((n, i) => {
    const clash = uses.get(n.en)! > 1;
    return clash ? T(`${n.me} · ${lowL(rows[i].colour).me}`, `${n.sq} · ${lowL(rows[i].colour).sq}`, `${n.en} · ${lowL(rows[i].colour).en}`) : n;
  });
  const seen = new Map<string, number>();
  return out.map((n) => {
    const k = (seen.get(n.en) ?? 0) + 1;
    seen.set(n.en, k);
    return k > 1 ? T(`${n.me} ${k}`, `${n.sq} ${k}`, `${n.en} ${k}`) : n;
  });
}

function frameDraft(r: FrameRow, name: L10n, now: number): Draft {
  const sun = r.kind === 'sun';
  const s = SHAPE[r.shape];
  const m = { ...MATERIAL[r.material], ...(r.titanium ? TITANIUM[r.material] : undefined) };
  const c = lowL(r.colour);
  const tint = r.lens && (r.polarised ? T(`${r.lens.me}, polarizovana`, `${r.lens.sq}, të polarizuara`, `${r.lens.en}, polarised`) : r.lens);
  const lens = tint && lowL(tint);
  const adjMe = srAdj(s.adj.me, sun);
  const short = sun
    ? T(
        `${adjMe.charAt(0).toUpperCase() + adjMe.slice(1)} naočare za sunce ${m.of.me}, boja ${c.me}, sočiva ${lens?.me}.`,
        `Syze dielli ${s.adj.sq} ${m.of.sq}, ngjyrë ${c.sq}, me lente ${lens?.sq}.`,
        `${s.adj.en.charAt(0).toUpperCase() + s.adj.en.slice(1)} sunglasses ${m.of.en}, ${c.en} with ${lens?.en} lenses.`,
      )
    : T(
        `${adjMe.charAt(0).toUpperCase() + adjMe.slice(1)} dioptrijski okvir ${m.of.me}, boja ${c.me}${r.clip ? ', sa magnetnim klipsom za sunce' : ''}.`,
        `Kornizë optike ${s.adj.sq} ${m.of.sq}, ngjyrë ${c.sq}${r.clip ? ', me klips magnetik dielli' : ''}.`,
        `${s.adj.en.charAt(0).toUpperCase() + s.adj.en.slice(1)} optical frame ${m.of.en}, ${c.en}${r.clip ? ', with a magnetic sun clip-on' : ''}.`,
      );
  const brandLine = r.brand
    ? T(`${r.brand}${r.model ? `, model ${r.model}` : ''}. `, `${r.brand}${r.model ? `, modeli ${r.model}` : ''}. `, `${r.brand}${r.model ? `, model ${r.model}` : ''}. `)
    : T('', '', '');
  const lab = sun
    ? T(
        'Većinu modela za sunce izrađujemo i sa dioptrijskim sočivima — pitajte u optici.',
        'Shumicën e modeleve të diellit i punojmë edhe me lente me dioptri — pyetni në optikë.',
        'Most sun styles can also be made with prescription lenses — ask in store.',
      )
    : T(
        'Dioptrijska sočiva — jednožižna, za ekran ili progresivna — izrađujemo u našoj laboratoriji.',
        'Lentet me dioptri — njëvizore, për ekran ose progresive — i punojmë në laboratorin tonë.',
        'We make the prescription lenses — single vision, screen or progressive — in our own lab.',
      );
  const kids = r.audience === 'kids' ? T(' Veličina za decu.', ' Masë për fëmijë.', ' A kids’ size.') : T('', '', '');
  const description = T(
    `${brandLine.me}${short.me} ${lab.me}${kids.me} Okvir je fotografisan u našoj optici; veličinu i prilagođavanje potvrđujemo na licu mesta.`,
    `${brandLine.sq}${short.sq} ${lab.sq}${kids.sq} Korniza është fotografuar në optikën tonë; masën dhe përshtatjen jua konfirmojmë në dyqan.`,
    `${brandLine.en}${short.en} ${lab.en}${kids.en} Photographed in our store; we confirm the size and fit in person.`,
  );
  const specs = [
    ...(r.brand ? [spec(F.brand, r.brand)] : []),
    ...(r.model ? [spec(F.model, r.model)] : []),
    spec(L.material, m.spec),
    spec(L.shape, s.spec),
    spec(F.frameColour, r.colour),
    ...(tint ? [spec(L.lensType, tint)] : []),
    ...(r.clip ? [spec(F.clip, F.clipValue)] : []),
    spec(L.rx, sun ? F.sunRx : yes),
    spec(F.forWhom, AUDIENCE[r.audience].spec),
    spec(L.warranty, years(2)),
  ];
  const age = Math.max(1, Math.round((now - Date.parse(r.shot)) / DAY));
  return {
    id: `p-${r.slug}`,
    slug: r.slug,
    sku: r.sku,
    categoryId: sun ? 'cat-dielli' : 'cat-optike',
    name,
    short,
    description,
    price: r.price,
    stock: 6,
    images: Array.from({ length: r.images }, (_, i) => `/images/p/${r.slug}-${i + 1}.webp`),
    options: [{ id: 'color', name: L.color, type: 'swatch', values: [sw('c1', r.colour, r.hex)] }, sun ? optSunLenses : optRxLenses],
    specs,
    featured: FEATURED_FRAMES.has(r.slug),
    installation: carePlus(r.price < 100 ? 15 : 25),
    badges: age <= 45 ? ['new'] : [],
    leadDays: sun ? 1 : 3,
    warrantyYears: 2,
    vendor: r.brand ?? undefined,
    tags: [
      sun ? 'dielli' : 'optike',
      m.tag,
      ...AUDIENCE[r.audience].tags,
      ...(r.clip ? ['klips'] : []),
      ...(r.polarised ? ['polarizuar'] : []),
      ...(r.titanium ? ['titan'] : []),
      ...(r.priceFromTag ? [] : ['cmimi-provizor']),
    ],
    age,
  };
}

function frameDrafts(now: number): Draft[] {
  const names = frameNames(FRAMES);
  return FRAMES.map((r, i) => frameDraft(r, names[i], now));
}

export function buildProducts(now = new Date()): Product[] {
  return [...DRAFTS, ...frameDrafts(now.getTime())].map(({ age, ...d }) => {
    const created = new Date(now.getTime() - age * 86400000);
    return {
      status: CONCEPT_FRAMES.has(d.id) ? 'archived' : 'active',
      featured: false,
      badges: [],
      sold: 0,
      options: [],
      specs: [],
      unit: 'kom',
      ...d,
      createdAt: created.toISOString(),
      updatedAt: created.toISOString(),
    } as Product;
  });
}
