// The new words of the pages "coming to us": /sherbimet, /rezervo and the booking window, /kontakt, /klinika, /rreth-nesh.
// (me = Serbian, ekavian, Latin letters. Every line in all three languages; words a page had before stay in its old dictionary.)
import { defineDict } from '@/i18n';

export const VISIT = defineDict({
  me: {
    // /sherbimet
    colFree: 'Prvi slobodan',
    call: 'Pozovite',
    callUs: 'Pozovite nas',
    ownLab: 'U našoj laboratoriji',
    workDays: 'radni dani',
    opticians: 'optike',
    bookAt: 'Zakažite · {when}',
    // /rezervo
    bookTime: 'Zakažite {time}',
    otherService: 'Promenite',
    otherServiceAria: 'Promenite uslugu',
    pickTime: 'Izaberite termin',
    seeYou: 'Vidimo se {when}.',
    where: 'Gde',
    changeByPhone: 'Pomeranje ili otkazivanje: telefonom.',
  },
  sq: {
    colFree: 'I pari i lirë',
    call: 'Telefononi',
    callUs: 'Na telefononi',
    ownLab: 'Në laboratorin tonë',
    workDays: 'ditë pune',
    opticians: 'optika',
    bookAt: 'Rezervo · {when}',
    bookTime: 'Rezervo {time}',
    otherService: 'Ndrysho',
    otherServiceAria: 'Ndrysho shërbimin',
    pickTime: 'Zgjidhni orarin',
    seeYou: 'Shihemi {when}.',
    where: 'Ku',
    changeByPhone: 'Ndryshim ose anulim: me telefon.',
  },
  en: {
    colFree: 'First free',
    call: 'By phone',
    callUs: 'Call us',
    ownLab: 'In our own lab',
    workDays: 'work days',
    opticians: 'opticians',
    bookAt: 'Book · {when}',
    bookTime: 'Book {time}',
    otherService: 'Change',
    otherServiceAria: 'Change the service',
    pickTime: 'Choose a time',
    seeYou: 'See you {when}.',
    where: 'Where',
    changeByPhone: 'To move or cancel it: by phone.',
  },
});
