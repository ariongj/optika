// /faqe/…: the pages of information open with a photo of what they are about (prescription: a frame being measured, delivery:
// the glasses handed over, privacy: two people nobody could recognise) and end with the other pages as pictures. The photos
// belong to the addresses the shop was delivered with; a page added in the CMS has none and opens with words alone.
import { Link } from '@/lib/router-links';
import { Img } from '@/components/ui/misc';
import type { CmsPage } from '@/lib/types';
import { useL } from '@/i18n';
import { cn } from '@/lib/utils';
import { EyePhoto } from '../EyePhoto';
import { useGround, useWide } from '../ground';
import { Crumbs, Words } from '../openings';
import { Title } from '../Title';
import type { PagePhoto } from '../photos';
import { INFO_PHOTOS, type InfoPhoto } from './info-photos';
import './mirror.css';

const photoOf = (slug: string) => (Object.hasOwn(INFO_PHOTOS, slug) ? INFO_PHOTOS[slug] : undefined);

function Picture({ of, wide }: { of: InfoPhoto; wide: boolean }) {
  const photo: PagePhoto = { src: of.src, ratio: of.ratio, eyes: [{ x: of.eye[0], y: of.eye[1], w: 0.3 }] };
  // (beside the words: what matters in the middle, as large as it is; the same in scripts/openings/mirror.mjs)
  return <EyePhoto photo={photo} at={wide ? [0.5, 0.45] : of.at} atPhone={of.atPhone} zoom={wide ? 1.04 : of.zoom} zoomPhone={of.zoomPhone} eager className="lk-mirror-info-photo absolute! -z-20" />;
}

/** The opening of a page with a photo of its own: the name on it, from 1024 px beside it */
function PhotoOpening({ title, photo }: { title: string; photo: InfoPhoto }) {
  useGround('dark', { wide: 'light' });
  const wide = useWide();
  return (
    <section data-ground={wide ? 'white' : 'dark'} className={cn('lk-ground lk-mirror-info', !wide && 'on-dark')}>
      <Picture of={photo} wide={wide} />
      <div className="lk-wrap lk-mirror-info-in">
        <Title as="h1" text={title} max={148} />
        <Crumbs items={[{ label: title }]} ground={wide ? undefined : 'dark'} />
      </div>
    </section>
  );
}

export function InfoOpening({ page }: { page: CmsPage }) {
  const title = useL()(page.title);
  const photo = photoOf(page.slug);
  return photo ? <PhotoOpening title={title} photo={photo} /> : <Words title={title} max={112} crumbs={[{ label: title }]} className="lk-mirror-page" />;
}

/** The other pages: pictures from edge to edge with their names, black (on computers a plain ground) where a page has none */
export function InfoTiles({ pages, label }: { pages: CmsPage[]; label: string }) {
  const l = useL();
  const wide = useWide();
  return (
    <nav aria-label={label} className={cn(!wide && 'on-dark')}>
      <ul className="lk-mirror-tiles">
        {pages.map((p) => {
          const photo = photoOf(p.slug);
          return (
            <li key={p.id} data-ground={wide ? 'white' : 'dark'}>
              <Link to={`/faqe/${p.slug}`} className={cn('lk-mirror-tile', photo && 'has-photo')}>
                {photo && <Img src={photo.src} small={!photo.src.startsWith('data:')} alt="" style={{ objectPosition: `${photo.eye[0] * 100}% ${photo.eye[1] * 100}%` }} />}
                <span>{l(p.title)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
