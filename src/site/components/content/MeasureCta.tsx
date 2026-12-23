import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { openBooking } from '@/site/components/utility/Booking';
import { useExamPrice } from '@/site/components/booking/price';
import { useDict } from '@/i18n';
import { useSettings } from '@/store/hooks';
import { Band } from '@/site/look/Band';
import { More } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { C } from './dict';
import { telHref } from './posts';

/** After an article: book an eye exam (opens the booking), or call. */
export function MeasureCta() {
  const c = useDict(C);
  const exam = useExamPrice();
  const settings = useSettings();
  return (
    <Band ground="dark">
      <div className="grid gap-x-[6vw] gap-y-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-end">
        <Title text={c('cta_title')} />
        <div className="grid gap-6">
          <p className="max-w-[52ch] text-(--lk-quiet-dark)">{c('cta_text')}</p>
          <p className="font-bold text-white">
            {[exam('line'), c('cta_b2'), c('cta_b3')].map((b) => (
              <span key={b} className="block py-0.5">
                {b}
              </span>
            ))}
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <Button size="lg" onClick={() => openBooking('exam')} icon={<Eye className="h-4 w-4" />}>
              {c('cta_button')}
            </Button>
            <More href={telHref(settings.phone)} arrow={false}>
              {settings.phone}
            </More>
          </div>
        </div>
      </div>
    </Band>
  );
}
