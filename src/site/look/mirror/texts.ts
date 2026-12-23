// The new words of the pages "your face, and things to read": /gjej-kornizen, /provo-virtualisht, /matja-pd, /lookbook, /keshilla and its articles, /faqe/…, not found, error.
// (me = Serbian, ekavian, Latin letters. Every line in all three languages; words a page had before stay in its old dictionary.)
import { defineDict } from '@/i18n';

export const MIRROR = defineDict({
  me: {
    lens_move: 'Sočivo — pomera se strelicama',
    open_all: 'Otvori sve',
    close_all: 'Zatvori sve',
    duel_title: 'Bolje 1 ili 2?',
    duel_own: 'Radije pitanja',
    duel_keys: 'Ili tasterima 1 i 2',
    duel_result: 'To je taj.',
    style_minimal: 'Minimalno',
    material_warm: 'Kornjača',
    faces_wear: '{face} lice — {shape} okvir',
    calc_range: 'Računamo sa sočivom 38–64 mm i mostom 12–26 mm.',
    pd_title: 'Dve tačke.\nJedno rastojanje.',
  },
  sq: {
    lens_move: 'Lente — lëvizeni me shigjeta',
    open_all: 'Hapi të gjitha',
    close_all: 'Mbylli të gjitha',
    duel_title: 'Më mirë 1 apo 2?',
    duel_own: 'Dua t’i zgjedh vetë',
    duel_keys: 'Ose me tastet 1 dhe 2',
    duel_result: 'Kjo është.',
    style_minimal: 'Minimaliste',
    material_warm: 'Breshkë',
    faces_wear: 'Fytyrë: {face} — korniza: {shape}',
    calc_range: 'Llogaritja vlen për lente 38–64 mm dhe urë 12–26 mm.',
    pd_title: 'Dy pika.\nNjë distancë.',
  },
  en: {
    lens_move: 'Lens — move it with the arrow keys',
    open_all: 'Open all',
    close_all: 'Close all',
    duel_title: 'Better 1 or 2?',
    duel_own: 'Questions instead',
    duel_keys: 'Or press 1 and 2',
    duel_result: 'That’s the one.',
    style_minimal: 'Minimal',
    material_warm: 'Tortoise',
    faces_wear: 'Face: {face} — frame: {shape}',
    calc_range: 'This works for lenses of 38–64 mm and bridges of 12–26 mm.',
    pd_title: 'Two points.\nOne distance.',
  },
});
