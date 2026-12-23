import { useEffect, useState, type ComponentType } from 'react';
import { toast } from 'sonner';
import { Check, Link2 } from 'lucide-react';
import { FacebookIcon, ViberIcon, WhatsAppIcon } from '@/components/brand/Social';
import { useDict } from '@/i18n';
import { cn } from '@/lib/utils';
import { C } from './dict';
import { copyText } from './posts';

type Net = { id: string; label: string; href: string; Icon: ComponentType<{ className?: string }> };

function networks(title: string, url: string): Net[] {
  const text = encodeURIComponent(`${title} — ${url}`);
  return [
    { id: 'wa', label: 'WhatsApp', href: `https://wa.me/?text=${text}`, Icon: WhatsAppIcon },
    { id: 'vb', label: 'Viber', href: `viber://forward?text=${text}`, Icon: ViberIcon },
    { id: 'fb', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, Icon: FacebookIcon },
  ];
}

function useCopyLink() {
  const c = useDict(C);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 2200);
    return () => clearTimeout(t);
  }, [done]);
  const copy = async () => {
    const ok = await copyText(window.location.href);
    if (ok) {
      setDone(true);
      toast.success(c('copied'), { description: c('copiedText') });
    } else toast.error(c('copyFailed'));
  };
  return { done, copy };
}

/** Share an article: copy its address, or send it with WhatsApp, Viber or Facebook. */
export function ShareButtons({ title, className }: { title: string; className?: string }) {
  const c = useDict(C);
  const { done, copy } = useCopyLink();
  const url = typeof window === 'undefined' ? '' : window.location.href;
  return (
    <div className={cn('flex flex-wrap items-center gap-2.5', className)}>
      <button type="button" onClick={copy} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-(--lk-ink) px-5 text-[16px] font-bold text-white transition-colors hover:bg-[#333]">
        {done ? <Check aria-hidden className="h-[18px] w-[18px]" /> : <Link2 aria-hidden className="h-[18px] w-[18px]" />}
        {done ? c('copied') : c('copyLink')}
      </button>
      {networks(title, url).map(({ id, label, href, Icon }) => (
        <a key={id} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label} className="grid h-12 w-12 place-items-center rounded-full text-(--lk-ink) shadow-[inset_0_0_0_2px_var(--lk-ink)] transition-colors hover:bg-(--lk-ink) hover:text-white">
          <Icon className="h-5 w-5" />
        </a>
      ))}
    </div>
  );
}
