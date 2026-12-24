// How a collection opens: with the photo the CMS gives it, and never with a word across a face or a pair of glasses.
//   a product photo, or a still life on one pale colour: the page takes on its ground, the words stand on it in black
//   a photo of people: on a computer it stands in its own light beside the words; on a phone the words stand below the face
//   any other photo (new in the CMS): the same on a computer; on a phone it stands above the words
import type { CSSProperties, ReactNode } from 'react';
import { cn, thumb } from '@/lib/utils';
import { Title } from '@/site/look/Title';
import { useGround } from '@/site/look/ground';
import { Cover, Crumbs, type Crumb } from '@/site/look/openings';
import { coverOf, type CoverPhoto } from './coverOf';
import { titleWidth } from './lensWords';
import { isNear } from './samePhoto';

export function CollectionCover({ src, title, lead, crumbs, children }: { src: string; title: string; lead?: string; crumbs: Crumb[]; children: ReactNode }) {
  const { kind, colour, night, ...photo } = coverOf(src);
  // "Fund sezoni — syze dielli": two lines say the same as the dash; and "i" never stands alone at the end of a line or on one
  const name = title.replace(/\s+[—–]\s+/, ' \n').replace(/ (\p{L}) (?=\p{L})/gu, ' $1\u00a0');
  const fit = { '--em': titleWidth(name.replace(/\u00a0/g, '-')) } as CSSProperties;
  if (kind === 'pair' || kind === 'bright') return <Plain photo={photo} colour={colour} name={name} lead={lead} crumbs={crumbs} fit={fit} children={children} />;
  return (
    <div style={fit}>
      <Cover {...photo} wide={night ? 'slim' : undefined} title={name} lead={lead} crumbs={crumbs} className={cn('lk-wall-cover', kind === 'other' && 'lk-wall-cover-above', isNear(src) && 'lk-wall-cover-near')}>
        {children}
      </Cover>
    </div>
  );
}

function Plain({ photo, colour, name, lead, crumbs, fit, children }: { photo: Omit<CoverPhoto, 'kind'>; colour?: string; name: string; lead?: string; crumbs: Crumb[]; fit: CSSProperties; children: ReactNode }) {
  useGround('light');
  const src = photo.photo;
  const small = thumb(src);
  return (
    <section data-ground="white" className="lk-ground lk-opening lk-wall-plain" style={{ ...fit, ...(colour ? { '--ground': colour } : { '--fx': photo.eye![0], '--fy': photo.eye![1] }) } as CSSProperties} data-bright={colour ? '' : undefined}>
      <div className="lk-wall-plain-photo">
        <img src={src} srcSet={small !== src ? `${small} 640w, ${src} 1536w` : undefined} sizes="(min-width: 1024px) 60vw, 100vw" alt="" fetchPriority="high" decoding="async" />
      </div>
      <div className="lk-opening-in lk-wrap">
        <div className="lk-opening-words">
          <Title as="h1" text={name} />
          {lead && <p className="lk-lead">{lead}</p>}
          {children}
        </div>
        <Crumbs items={crumbs} />
      </div>
    </section>
  );
}
