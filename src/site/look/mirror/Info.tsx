// /faqe/…: the pages of information open with a photo of what they are about (prescription: a frame being measured, delivery:
// the glasses handed over, privacy: two people nobody could recognise) and end with the other pages as pictures. The photos
// belong to the addresses the shop was delivered with; a page added in the CMS has none and opens with words alone.
import { Link } from '@/lib/router-links';
import { Img } from '@/components/ui/misc';
import type { CmsPage } from '@/lib/types';
import { useL } from '@/i18n';
import { cn } from '@/lib/utils';
import { EyePhoto } from '../EyePhoto';
import { useGround } from '../ground';
import { Crumbs, Words } from '../openings';
import { Title } from '../Title';
import type { PagePhoto } from '../photos';
import { INFO_PHOTOS, type InfoPhoto } from './info-photos';
import './mirror.css';

const photoOf = (slug: string) => (Object.hasOwn(INFO_PHOTOS, slug) ? INFO_PHOTOS[slug] : undefined);

function Picture({ of, eager }: { of: InfoPhoto; eager?: boolean }) {
  const photo: PagePhoto = { src: of.src, ratio: of.ratio, eyes: [{ x: of.eye[0], y: of.eye[1], w: 0.3 }] };
  return <EyePhoto photo={photo} at={of.at} atPhone={of.atPhone} zoom={of.zoom} zoomPhone={of.zoomPhone} eager={eager} className="absolute! inset-0 -z-20" />;
}

/** The opening of a page with a photo of its own */
function PhotoOpening({ title, photo }: { title: string; photo: InfoPhoto }) {
  useGround('dark');
  return (
    <section data-ground="dark" className="lk-ground lk-mirror-info on-dark">
      <Picture of={photo} eager />
      <div className="lk-wrap lk-mirror-info-in">
        <Title as="h1" text={title} max={148} />
        <Crumbs items={[{ label: title }]} ground="dark" />
      </div>
    </section>
  );
}

export function InfoOpening({ page }: { page: CmsPage }) {
  const title = useL()(page.title);
  const photo = photoOf(page.slug);
  return photo ? <PhotoOpening title={title} photo={photo} /> : <Words title={title} max={112} crumbs={[{ label: title }]} className="lk-mirror-page" />;
}

/** The other pages: pictures from edge to edge, black where a page has none */
export function InfoTiles({ pages, label }: { pages: CmsPage[]; label: string }) {
  const l = useL();
  return (
    <nav aria-label={label} className="on-dark">
      <ul className="lk-mirror-tiles">
        {pages.map((p) => {
          const photo = photoOf(p.slug);
          return (
            <li key={p.id} data-ground="dark">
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
