// The new words of the pages "deciding": /produkt/… (frames, sunglasses, lenses), /lentet, /te-preferuarat.
// (me = Serbian, ekavian, Latin letters. Every line in all three languages; words a page had before stay in its old dictionary.)
import { defineDict } from '@/i18n';

export const CHOOSE = defineDict({
  me: {
    // ---- a frame: the bill
    frame: 'Okvir',
    lensesFrom: 'Sa dioptrijom od +{price}',
    inBag: '−{pct}% u korpi',
    // ---- on your face
    tryTitle: 'Probajte ih na svom licu',
    tryText: 'Kamera pokazuje ovaj okvir na vama. Slika ostaje na vašem uređaju.',
    // ---- close up
    closeUp: 'Izbliza',
    closeUpAlt: '{name}, uvećan deo fotografije',
    // ---- folds, rows
    allDetails: 'Svi detalji',
    careFold: 'Garancija i nega',
    similar: 'Sličan oblik',
    all: 'Svi u kategoriji {name}',
  },
  sq: {
    frame: 'Korniza',
    lensesFrom: 'Me dioptri nga +{price}',
    inBag: '−{pct}% në shportë',
    tryTitle: 'Provojini në fytyrën tuaj',
    tryText: 'Kamera ju tregon me këtë kornizë. Fotografia mbetet në pajisjen tuaj.',
    closeUp: 'Nga afër',
    closeUpAlt: '{name}, pjesë e zmadhuar e fotos',
    allDetails: 'Të gjitha detajet',
    careFold: 'Garancia dhe kujdesi',
    similar: 'Forma të ngjashme',
    all: 'Të gjitha: {name}',
  },
  en: {
    frame: 'Frame',
    lensesFrom: 'With your prescription from +{price}',
    inBag: '−{pct}% in your bag',
    tryTitle: 'Try them on your own face',
    tryText: 'The camera shows this frame on you. The picture stays on your device.',
    closeUp: 'Up close',
    closeUpAlt: '{name}, an enlarged part of the photo',
    allDetails: 'Every detail',
    careFold: 'Warranty and care',
    similar: 'Similar shapes',
    all: 'All in {name}',
  },
});
