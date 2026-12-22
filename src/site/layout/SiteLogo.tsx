import type { CSSProperties } from 'react';
import { Logo, LogoMark } from '@/components/brand/Logo';
import { readTheme } from '@/admin/components/store/theme';
import { useSettings } from '@/store/hooks';
import { cn } from '@/lib/utils';

/** The height set in the CMS (30 px as standard) as a factor for the sizes of the header and the phone menu. */
const HEADER = 'h-[calc(28px*var(--logo-k))] min-[360px]:h-[calc(30px*var(--logo-k))] lg:h-[calc(27px*var(--logo-k))] 2xl:h-[calc(30px*var(--logo-k))]';

/** The shop's logo as chosen in the CMS (Online Store → Theme): name and mark, or the mark alone. `header`: with its height. */
export function SiteLogo({ tone, header, className }: { tone?: 'dark' | 'light'; header?: boolean; className?: string }) {
  const theme = readTheme(useSettings());
  const cls = cn('max-w-full', header ? HEADER : className);
  const style = { '--logo-k': theme.logoSize / 30 } as CSSProperties;
  return (
    <span className="flex items-center" style={style}>
      {theme.logo === 'mark' ? <LogoMark tone={tone} className={cls} /> : <Logo tone={tone} className={cls} />}
    </span>
  );
}
