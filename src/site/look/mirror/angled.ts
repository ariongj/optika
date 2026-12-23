// First photos of frames that were taken from the side, or with something dark in the picture: in a small round window the
// frame cannot be compared there. "Better 1 or 2?" (duel.ts) takes the others first. Measured once from the photos (how alike
// the left and the right half are, and how much darkness lies above the glasses); photos added later simply count as good.
const NAMES = `
  adidas-rectangle-o235 arc-v3 armani-exchange-square-d102 atlas-a12 ben-x-cat-eye-d003 como-12120-o020 como-9792-o005
  como-aviator-o168 como-c2024-o025 como-c2221-o234 como-c7106-o021 como-cat-eye-o001 como-cat-eye-o006
  como-cat-eye-o007 como-cat-eye-o008 como-cat-eye-o190 como-cat-eye-o191 como-cat-eye-o192 como-cat-eye-o196
  como-cat-eye-o197 como-cat-eye-o199 como-cat-eye-o200 como-geometric-o169 como-mq5507a-o004 como-oval-d050
  como-oval-o194 como-qm66607-o150 como-rectangle-o003 como-rectangle-o019 como-rectangle-o023 como-rectangle-o151
  como-rectangle-o152 como-rectangle-o155 como-rectangle-o164 como-rectangle-o172 como-rectangle-o178
  como-rectangle-o179 como-rectangle-o182 como-rectangle-o186 como-rectangle-o187 como-rectangle-o188
  como-rectangle-o189 como-square-d024 como-square-d047 como-square-d058 como-square-o170 como-square-o171
  como-square-o175 como-square-o181 como-square-o185 como-square-o193 como-square-o195 como-tr2273-o022 eclipse-e05
  guess-geometric-o236 guess-gu50192-o215 harley-davidson-hd50131-o216 harley-davidson-hd50134-o232
  harley-davidson-hd50135-o233 lumen-l11 max-co-cat-eye-o224 max-co-cat-eye-o237 max-co-mo5176-o227 meridian-m9
  nera-n10 nova-n04 origin-o06 prism-m2 ray-ban-geometric-d011 ray-ban-geometric-d057 ray-ban-rb2299-d002
  ray-ban-rb4147-d008 ray-ban-rb4147-d009 ray-ban-rb4147-d010 ray-ban-rb4441d-d007 ray-ban-square-d053
  renk-aviator-o017 renk-aviator-o208 renk-cat-eye-o002 renk-cat-eye-o009 renk-cat-eye-o010 renk-cat-eye-o011
  renk-cat-eye-o013 renk-cat-eye-o146 renk-cat-eye-o198 renk-cat-eye-o206 renk-oval-o202 renk-rectangle-o014
  renk-rectangle-o015 renk-rectangle-o016 renk-rectangle-o148 renk-rectangle-o160 renk-rectangle-o173
  renk-rectangle-o174 renk-rectangle-o176 renk-rectangle-o177 renk-rectangle-o180 renk-rectangle-o203
  renk-rectangle-o205 renk-rectangle-o207 renk-rectangle-o210 renk-round-o204 renk-square-o018 renk-square-o183
  renk-square-o201 renk-square-o209 riviera-r8 smarteyes-rectangle-o156 solstice-s7 syze-dielli-cat-eye-d001
  syze-dielli-cat-eye-d004 syze-dielli-cat-eye-d005 syze-dielli-cat-eye-d006 syze-dielli-rectangle-d063
  timberland-tb50125-o214 tommy-hilfiger-th-1905-o184 vinaldi-2026-o012 vortex-x1
`;

let names: Set<string> | undefined;
export function isAngled(src: string | undefined) {
  names ??= new Set(NAMES.trim().split(/\s+/));
  return names.has(/\/([\w-]+)-1(?:-sm)?\.webp$/.exec(src ?? '')?.[1] ?? '');
}
