// The opening of /rreth-nesh. Mother and daughter laugh at each other; the photo parts between them and the years of the
// family stand there. Both halves are windows onto the same photo and move by a transform, once. The figure comes from the
// CMS (block "stats"); without one the photo stays whole. On phones the two halves lie one above the other.
import type { CSSProperties, ReactNode } from 'react';
import { useGround } from '@/site/look/ground';

const SRC = '/images/hero/family.webp';

export function Thirty({ value, label, children }: { value?: string; label?: string; children: ReactNode }) {
  useGround('light', { under: false });
  return (
    <section data-ground="white" className="lk-ground lk-visit-about">
      <div className="lk-visit-thirty" data-whole={value ? undefined : ''} style={{ '--c': Math.max(2, value?.length ?? 0) } as CSSProperties}>
        {value && (
          <p>
            <b>{value}</b>
            <span>{label}</span>
          </p>
        )}
        <div className="lk-visit-half">
          <img src={SRC} alt="" fetchPriority="high" decoding="async" />
        </div>
        <div className="lk-visit-half">
          <img src={SRC} alt="" decoding="async" />
        </div>
      </div>
      <div className="lk-wrap">{children}</div>
    </section>
  );
}
