import { defineDict } from '@/i18n';

/** The few words the shared pieces say themselves; everything else comes from the page that uses them. */
export const PIECES = defineDict({
  me: {
    illustration: 'Ilustracija',
    moveLine: 'Pomerajte liniju levo ili desno',
    textSize: 'Veličina teksta',
    size_s: 'Manja',
    size_m: 'Srednja',
    size_l: 'Velika',
    scene_street: 'Gradska ulica, a na stolu ispred telefon i list sa tekstom',
    scene_drive: 'Put viđen sa vozačkog mesta',
    scene_desk: 'Radni sto sa ekranom, telefonom i listom sa tekstom',
  },
  sq: {
    illustration: 'Ilustrim',
    moveLine: 'Lëvizni vijën majtas ose djathtas',
    textSize: 'Madhësia e tekstit',
    size_s: 'E vogël',
    size_m: 'E mesme',
    size_l: 'E madhe',
    scene_street: 'Rrugë qyteti, dhe mbi tavolinën përpara një telefon e një fletë me tekst',
    scene_drive: 'Rruga e parë nga vendi i shoferit',
    scene_desk: 'Tavolinë pune me ekran, telefon dhe një fletë me tekst',
  },
  en: {
    illustration: 'Illustration',
    moveLine: 'Move the line left or right',
    textSize: 'Text size',
    size_s: 'Small',
    size_m: 'Medium',
    size_l: 'Large',
    scene_street: 'A city street, with a phone and a page of text on the table in front',
    scene_drive: 'The road seen from the driver’s seat',
    scene_desk: 'A desk with a screen, a phone and a page of text',
  },
});
