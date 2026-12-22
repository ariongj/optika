// What a field of a content model holds, in words.
import type { useDict } from '@/i18n';
import type { md } from './dict';
import type { FieldX } from './model';

type T = ReturnType<typeof useDict<typeof md.me>>;

/** "Required · text in 3 languages · up to 80 characters" */
export function validationHint(f: FieldX, t: T, withRequired = true): string {
  const parts = withRequired ? [f.required ? t('v_required') : t('v_optional')] : [];
  switch (f.type) {
    case 'text':
      parts.push(f.translatable ? t('v_text3') : t('v_text1'));
      if (f.max) parts.push(t('v_maxLen', { n: f.max }));
      break;
    case 'number':
      parts.push(t('v_number'));
      if (f.min !== undefined && f.max !== undefined) parts.push(t('v_range', { min: f.min, max: f.max }));
      else if (f.min !== undefined) parts.push(t('v_min', { n: f.min }));
      else if (f.max !== undefined) parts.push(t('v_maxN', { n: f.max }));
      break;
    case 'choice':
      parts.push(t(f.multiple ? 'v_choiceMulti' : 'v_choice', { n: f.options?.length || '…' }));
      break;
    case 'image':
      parts.push(t('v_image'));
      break;
    case 'link':
      parts.push(t('v_link'));
      break;
    case 'date':
      parts.push(t('v_date'));
      break;
    case 'boolean':
      parts.push(t('v_boolean'));
      break;
    case 'reference':
      parts.push(t('v_ref', { target: f.ref ? t(`r_${f.ref}`) : '…' }));
      break;
  }
  return parts.join(' · ');
}
