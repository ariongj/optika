// What the numbers say: a photo as the camera would frame it, then five facts as large as the window allows.
import { Img } from '@/components/ui/misc';
import { useDict } from '@/i18n';
import { Band } from '@/site/look/Band';
import { Count } from '@/site/look/moving';
import { Title } from '@/site/look/Title';
import { SG } from './dict';

export function SmartSpecs() {
  const t = useDict(SG);
  const facts = [
    { n: '12', unit: 'MP', label: t('s_cam_label'), text: t('s_cam_text') },
    { n: '3K', unit: '', label: t('s_video_label'), text: t('s_video_text') },
    { n: '~9', unit: t('s_batt_unit'), label: t('s_batt_label'), text: t('s_batt_text') },
    { n: '6', unit: t('s_mic_unit'), label: t('s_mic_label'), text: t('s_mic_text') },
    { n: '~43', unit: 'g', label: t('s_g_label'), text: t('s_g_text') },
  ];
  return (
    <Band id="specs" wide className="sg-specs">
      <div className="sg-specs-photo">
        <Img src="/images/lookbook/riviera.webp" alt="" />
        <i aria-hidden />
      </div>
      <div className="lk-wrap">
        <div className="sg-specs-head">
          <Title text={t('specTitle')} />
          <p>{t('specText')}</p>
        </div>
        <ul>
          {facts.map((f) => (
            <li key={f.label}>
              <b>
                <Count value={f.n} />
                {f.unit && <small>{f.unit}</small>}
              </b>
              <div>
                <strong>{f.label}</strong>
                <p>{f.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Band>
  );
}
