import { useState, type ChangeEvent, type ComponentProps } from 'react';
import { Input } from '@/components/ui/Field';
import { useLang } from '@/i18n';
import { parseNumber } from './products/csv';

/**
 * Props for a text field that holds an amount: reads "12,90", "12.90" and "1.249,50", shows the admin locale's separator
 * and keeps the typed text while the field is being edited (a type="number" field drops the comma in an English browser).
 * `grouped` false: "1.249" is a number with three decimals (an exchange rate), not 1249.
 */
export function useDecimal(value: number | null | undefined, onChange: (v: number | null) => void, grouped = true) {
  const lang = useLang('admin');
  const show = (v: number | null | undefined) => (v == null || Number.isNaN(v) ? '' : String(v).replace('.', lang === 'en' ? '.' : ','));
  const [text, setText] = useState(() => show(value));
  const [prev, setPrev] = useState(value);
  // follow a value changed from outside; an emptied field stays empty although it counts as 0
  if (!Object.is(value, prev)) {
    setPrev(value);
    if ((parseNumber(text, grouped) ?? 0) !== (value ?? 0)) setText(show(value));
  }
  return {
    type: 'text' as const,
    inputMode: 'decimal' as const,
    value: text,
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/[^\d.,]/g, '');
      setText(raw);
      const n = parseNumber(raw, grouped);
      if (n != null || !raw) onChange(n);
    },
    onBlur: () => setText(show(value)),
  };
}

export function DecimalInput({ value, onChange, grouped, ...rest }: Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> & { value: number | null | undefined; onChange: (v: number) => void; grouped?: boolean }) {
  return <Input {...rest} {...useDecimal(value, (v) => onChange(v ?? 0), grouped)} />;
}
