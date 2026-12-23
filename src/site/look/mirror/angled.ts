// Two lists about the shop's own frame photos, for the places that show a frame large or beside another one.
// ANGLED: first photos of frames that were taken from the side, or with something dark in the picture: in a small round
// window the frame cannot be compared there. "Better 1 or 2?" (duel-steps.ts) takes the others first. Measured once from the
// photos (how alike the left and the right half are, and how much darkness lies above the glasses); photos added later simply
// count as good.
const ANGLED = `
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

// MARKED: photos with a price written on the demo lens, a sticker on it, or the sun clip in front of it. Looked at photo by
// photo (first photos: all; second photos: those of the frames whose first one is marked). Where the photo is large, the
// other photo of the frame is shown, or another frame that suits as well. Retouched or replaced? Take the name out here.
const MARKED = `
  adidas-rectangle-o220 adidas-rectangle-o221 adidas-square-o222 arezia-cat-eye-o141 avanglion-rectangle-o127
  ben-x-rectangle-o121 ben-x-rectangle-o135 como-25006-o122 como-25128-o166 como-25142-o147 como-2832-o052
  como-4115-o029 como-9792-o030 como-aviator-o149 como-aviator-o154 como-cat-eye-o041 como-cat-eye-o042
  como-cat-eye-o055 como-cat-eye-o058 como-cat-eye-o061 como-cat-eye-o063 como-cat-eye-o069 como-cat-eye-o089
  como-cat-eye-o119 como-cat-eye-o123 como-d3393-o039 como-d3620-o053 como-geometric-o078 como-hl-0127-o071
  como-jbo1137-o043 como-mg3874a-o035 como-mg3874a-o059 como-mg39086a-o031 como-mg6793a-o077 como-mq5507a-o004
  como-mq5521a-o049 como-mq5522a-o074 como-mq5523a-o037 como-mq5527a-o027 como-mq5556-o161 como-mq6540-o064
  como-mq6620a-o044 como-ms8394-o034 como-ms8414-o026 como-ms8414-o036 como-rectangle-o024 como-rectangle-o062
  como-rectangle-o065 como-rectangle-o066 como-rectangle-o158 como-rectangle-o159 como-rectangle-o162
  como-rectangle-o165 como-round-o047 como-square-o040 como-square-o054 como-square-o068 como-square-o073
  como-square-o085 como-square-o093 como-square-o103 como-square-o114 como-yy8010-o167 dior-cd3704-o046
  gant-square-o129 gjiovani-cat-eye-o038 gjiovani-cat-eye-o082 guess-cat-eye-o229 guess-cat-eye-o230
  guess-cat-eye-o231 guess-gu50192-o215 guess-gu50332-o218 guess-gu50367-o219 guess-square-o228
  harley-davidson-aviator-o211 harley-davidson-hd50131-o216 harley-davidson-hd50134-o232 harley-davidson-hd50135-o233
  harley-davidson-rectangle-o217 korniza-3085-o110 korniza-round-o097 kuno-qvist-rectangle-o051 matrix-jqm-1719-o094
  max-co-cat-eye-o224 max-co-mo5172-o223 max-co-mo5176-o227 max-co-square-o225 max-co-square-o226
  max-milano-rectangle-o132 max-milano-rectangle-o134 max-milano-square-o099 maxx-eyewear-8701-o163 orselli-oval-o116
  oscar-jacobson-panto-o107 oscar-jacobson-round-o088 prada-browline-o033 ray-ban-rb5283-o090 renk-1905-o056
  renk-19220-o117 renk-19290-o108 renk-cat-eye-o009 renk-cat-eye-o010 renk-cat-eye-o028 renk-cat-eye-o048
  renk-cat-eye-o060 renk-cat-eye-o081 renk-cat-eye-o083 renk-cat-eye-o100 renk-cat-eye-o102 renk-cat-eye-o106
  renk-cat-eye-o109 renk-cat-eye-o118 renk-cat-eye-o125 renk-cat-eye-o140 renk-ds2016-o145 renk-rectangle-o130
  renk-rectangle-o137 renk-rectangle-o138 renk-rectangle-o144 renk-rectangle-o148 renk-rectangle-o153 renk-square-o018
  renk-square-o091 renk-square-o098 renk-square-o183 renk-sy1052-o084 smarteyes-iy-2041-o124 smarteyes-rectangle-o113
  smarteyes-rectangle-o156 timberland-round-o213 timberland-tb50052-o212 tom-davies-cat-eye-o075 versace-3108-b-o112
  vogue-eyewear-vo5313-o050
`;
const MARKED_2 = `
  adidas-rectangle-o220 como-25142-o147 como-2832-o052 como-9792-o030 como-cat-eye-o061 como-cat-eye-o119
  como-hl-0127-o071 como-mg3874a-o035 como-mg3874a-o059 como-ms8394-o034 guess-cat-eye-o230 guess-gu50192-o215
  korniza-round-o097 max-co-mo5172-o223 max-milano-rectangle-o132 smarteyes-iy-2041-o124 smarteyes-rectangle-o156
  vogue-eyewear-vo5313-o050
`;

const set = (names: string) => new Set(names.trim().split(/\s+/));
let lists: { angled: Set<string>; marked: Record<string, Set<string>> } | undefined;
const look = (src: string | undefined) => {
  lists ??= { angled: set(ANGLED), marked: { 1: set(MARKED), 2: set(MARKED_2) } };
  const [, name = '', n = ''] = /\/([\w-]+)-([12])(?:-sm)?\.webp$/.exec(src ?? '') ?? [];
  // (second photos are taken from the side)
  return { angled: n === '2' || lists.angled.has(name), marked: !!lists.marked[n]?.has(name) };
};
export const isAngled = (src: string | undefined) => look(src).angled;
export const isMarked = (src: string | undefined) => look(src).marked;

/** From the front and with nothing written on it: fit to be shown in a round window or on a face. */
export const isPlain = (src: string | undefined) => {
  const x = look(src);
  return !!src && !x.angled && !x.marked;
};
/** The photo to show large: the first one, or the second where the first has something written on it and that one has not. */
export const cleanPhoto = (images: string[]) => (isMarked(images[0]) && images[1] && !isMarked(images[1]) ? images[1] : images[0]);
