// The languages as words side by side: in the menu and the footer, where there is room for them.
import { LANGS, useDict, useLang } from '@/i18n';
import { useSettings } from '@/store/hooks';
import { useUi } from '@/store/ui';
import { LK } from '@/site/look/texts';
import { cn } from '@/lib/utils';

export function LangWords({ className }: { className?: string }) {
  const tk = useDict(LK);
  const lang = useLang();
  const setLang = useUi((s) => s.setLang);
  const on = useSettings().languages;
  const list = LANGS.filter((x) => on[x.code]);
  // one language: nothing to choose
  if (list.length < 2) return null;
  return (
    <span role="group" aria-label={tk('language')} className={cn('lk-langs', className)}>
      {list.map((x) => (
        <button key={x.code} type="button" lang={x.htmlLang} title={x.label} aria-label={x.label} aria-pressed={x.code === lang} onClick={() => setLang(x.code)}>
          {x.short}
        </button>
      ))}
    </span>
  );
}
