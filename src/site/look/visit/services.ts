// What the shop does, as the board on /sherbimet shows it: the services of the CMS block "services", joined to the bookable
// service of the same kind, and what belongs to each kind.
import type { L10n } from '@/lib/types';

const tri = (me: string, sq: string, en: string): L10n => ({ me, sq, en });

/** Service kinds the CMS rows are matched to (by title, so the client can reorder and rename freely). */
export type Kind = 'exam' | 'fitting' | 'contacts' | 'lab' | 'repair' | 'clinic' | 'b2b';

const MATCH: [Kind, RegExp][] = [
  ['b2b', /b2b|optical lab|partner/i],
  ['clinic', /klinik|clinic/i],
  ['contacts', /kontakt|contact/i],
  ['repair', /riparim|repair|popravk/i],
  ['fitting', /përshtat|fitting|prilago|\bPD\b/i],
  ['exam', /kontroll|exam|pregled/i],
  ['lab', /laborator|\blab\b|lente|lens|sočiv/i],
];
export const kindOf = (title: L10n): Kind | undefined => MATCH.find(([, re]) => re.test(`${title.sq} ${title.en}`))?.[0];

/** What's included per kind of service (the eye exam's price is added to its list). */
export const INCLUDED: Record<Kind, L10n[]> = {
  exam: [
    tri('Oštrina vida na daljinu i blizinu', 'Matje e mprehtësisë së shikimit për larg dhe afër', 'Visual acuity for distance and near'),
    tri('Određivanje dioptrije i provera starog recepta', 'Përcaktim i dioptrisë dhe verifikim i recetës së vjetër', 'Refraction and a check of your old prescription'),
    tri('Savet o sočivima prema poslu i načinu života', 'Këshillë për lentet sipas punës dhe stilit të jetës', 'Lens advice for your work and lifestyle'),
  ],
  fitting: [
    tri('Merenje pupilarne distance (PD) i visine centra', 'Matje e distancës pupilare (PD) dhe e lartësisë së qendrës', 'Pupillary distance (PD) and fitting-height measurement'),
    tri('Podešavanje drški i jastučića za nos', 'Përshtatje e krahëve dhe e mbështetëseve të hundës', 'Temple and nose-pad adjustment'),
    tri('Provera okvira nakon montaže sočiva', 'Kontroll i kornizës pas montimit të lenteve', 'Frame check after the lenses are mounted'),
    tri('Podešavanja besplatna 30 dana od preuzimanja, uz Negu+ cele godine', 'Rregullimet falas 30 ditë pas dorëzimit, me Kujdes+ gjatë gjithë vitit', 'Adjustments free for 30 days after collection, all year with Care+'),
  ],
  contacts: [
    tri('Procena oka i izbor vrste sočiva', 'Vlerësim i syrit dhe zgjedhje e llojit të lenteve', 'Eye assessment and choice of lens type'),
    tri('Probna sočiva i provera udobnosti', 'Lente prove dhe kontroll i komoditetit', 'Trial lenses and a comfort check'),
    tri('Uputstvo za stavljanje, skidanje i higijenu', 'Udhëzime për vendosjen, heqjen dhe higjienën', 'Guidance on insertion, removal and hygiene'),
    tri('Kontrolni pregled posle prvih nedelja', 'Kontroll pasues pas javëve të para', 'A follow-up check after the first weeks'),
  ],
  lab: [
    tri('Jednožižna, progresivna, za ekran i fotohromatska sočiva', 'Lente njëvizore, progresive, për ekran dhe fotokromatike', 'Single-vision, progressive, screen and photochromic lenses'),
    tri('Brušenje, centriranje i montaža u našoj laboratoriji', 'Prerje, centrim dhe montim në laboratorin tonë', 'Edging, centring and mounting in our own lab'),
    tri('Završna provera dioptrije pre preuzimanja', 'Kontroll përfundimtar i dioptrisë para dorëzimit', 'Final power check before handover'),
    tri('Gotovo za 2–7 radnih dana', 'Gati për 2–7 ditë pune', 'Ready in 2–7 working days'),
  ],
  repair: [
    tri('Zatezanje šrafova i zamena jastučića', 'Shtrëngim i vidave dhe ndërrim i mbështetëseve të hundës', 'Screw tightening and nose-pad replacement'),
    tri('Ispravljanje i podešavanje okvira', 'Drejtim dhe rregullim i kornizës', 'Frame straightening and re-alignment'),
    tri('Nova sočiva u vašem okviru', 'Lente të reja në kornizën tuaj', 'New lenses in your own frame'),
    tri('Sitna podešavanja obično odmah', 'Rregullimet e vogla zakonisht në vend', 'Small adjustments usually on the spot'),
  ],
  clinic: [
    tri('Specijalistička konsultacija o zdravlju oka', 'Konsultë specialistike për shëndetin e syve', 'Specialist eye-health consultation'),
    tri('Procena za lečenje i kontrolni pregledi', 'Vlerësim për trajtim dhe kontrolle pasuese', 'Assessment for treatment and follow-up visits'),
    tri('Direktna veza sa optikom i laboratorijom', 'Lidhje e drejtpërdrejtë me optikën dhe laboratorin', 'A direct link with our store and lab'),
    tri('Uslugu i termin potvrđuje naš tim', 'Shërbimin dhe orarin i konfirmon ekipi ynë', 'Service and time confirmed by our team'),
  ],
  b2b: [
    tri('Sočiva po receptu za optike na Kosovu i u EU', 'Lente me recetë për optika në Kosovë dhe në BE', 'Prescription lenses for opticians in Kosovo and the EU'),
    tri('Brušenje, montaža i provera porudžbina', 'Prerje, montim dhe kontroll i porosive', 'Edging, mounting and order verification'),
    tri('Direktna komunikacija sa laboratorijom', 'Komunikim i drejtpërdrejtë me laboratorin', 'Direct communication with the lab'),
    tri('Uslovi i rokovi se dogovaraju pojedinačno', 'Kushtet dhe afatet konfirmohen individualisht', 'Terms and lead times agreed individually'),
  ],
};

/** What stands in place of "30 min · 15 €" where there is no booking service. */
export const CHIP: Partial<Record<Kind, L10n>> = {
  lab: tri('2–7 radnih dana', '2–7 ditë pune', '2–7 working days'),
  b2b: tri('Ponuda po porudžbini', 'Ofertë sipas porosisë', 'Quoted per order'),
};

/** Shop categories next to each kind (by slug). */
export const RELATED: Partial<Record<Kind, string[]>> = {
  fitting: ['syze-optike'],
  lab: ['lente-me-recete', 'syze-optike'],
  exam: ['lente-me-recete'],
};

/** The booking service each kind leads to (own lenses begin with an exam). */
export const BOOK_SERVICE: Partial<Record<Kind, string>> = { exam: 'exam', fitting: 'fitting', contacts: 'contacts', repair: 'repair', clinic: 'clinic', lab: 'exam' };
