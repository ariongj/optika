// The new words of the pages "how it is made, and glasses that think": /optical-lab, /syze-inteligjente, /produkt/… of smart glasses.
// (me = Serbian, ekavian, Latin letters. Every line in all three languages; words a page had before stay in its old dictionary.)
import { defineDict } from '@/i18n';

export const MACHINE = defineDict({
  me: {
    // /optical-lab
    hold: 'Držite pritisnuto',
    holdHint: 'Držite pritisnuto da vidite kako nastaje sočivo. Pritisak na Enter ide korak dalje, strelice menjaju korak.',
    nextStep: 'Sledeći korak',
    again: 'Još jednom',
    toTable: 'Sočiva i rokovi',
    // /syze-inteligjente
    wordSee: 'VIDE',
    wordHear: 'ČUJU',
    wordShow: 'POKAZUJU',
    pickPart: 'Izaberite deo i pogledajte gde se krije.',
  },
  sq: {
    hold: 'Mbani shtypur',
    holdHint: 'Mbani shtypur për të parë si bëhet një lente. Me Enter kaloni një hap përpara, me shigjeta ndryshoni hapin.',
    nextStep: 'Hapi tjetër',
    again: 'Edhe një herë',
    toTable: 'Lentet dhe afatet',
    wordSee: 'SHOHIN',
    wordHear: 'DËGJOJNË',
    wordShow: 'TREGOJNË',
    pickPart: 'Zgjidhni një pjesë dhe shihni ku fshihet.',
  },
  en: {
    hold: 'Press and hold',
    holdHint: 'Press and hold to see how a lens is made. Enter goes one step on, the arrow keys change the step.',
    nextStep: 'Next step',
    again: 'Once more',
    toTable: 'Lenses and lead times',
    wordSee: 'SEE',
    wordHear: 'HEAR',
    wordShow: 'SHOW',
    pickPart: 'Choose a part and see where it hides.',
  },
});
