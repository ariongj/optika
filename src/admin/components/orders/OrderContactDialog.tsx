import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Info } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Overlay';
import { resolveKey } from '@/admin/components/customers/model';
import { useCustomerStore } from '@/admin/components/customers/store';
import { defineDict, useDict } from '@/i18n';
import { common } from '@/i18n/common';
import { useDb } from '@/store/db';
import { useCan, useSettings } from '@/store/hooks';
import { customerKeyOf } from '@/lib/crm';
import { allCities } from '@/lib/pricing';
import type { Customer, Order } from '@/lib/types';
import { SelectInput, TextInput } from './ui';

const T = defineDict({
  me: {
    title: 'Podaci kupca · #{n}',
    description: 'Ispravite kontakt i adresu dok narudžba nije poslata. Izmena se upisuje u istoriju narudžbe.',
    firstName: 'Ime',
    lastName: 'Prezime',
    email: 'E-mail',
    phone: 'Telefon',
    address: 'Adresa',
    city: 'Grad',
    pickCity: 'Izaberite grad',
    company: 'Firma (opciono)',
    pib: 'NUI (opciono)',
    feeHint: 'Cena dostave i ukupan iznos narudžbe se ne menjaju, ni kada novi grad ima drugu cenu dostave. Za promenu stavki otkažite narudžbu i napravite nacrt.',
    errName: 'Unesite ime',
    errContact: 'Unesite e-mail ili telefon',
    errEmail: 'Neispravan e-mail',
    errAddress: 'Unesite adresu za dostavu',
    errCity: 'Izaberite grad za dostavu',
    changed: 'Izmenjeni podaci kupca — {list}',
    saved: 'Podaci kupca su sačuvani',
    none: 'prazno',
  },
  sq: {
    title: 'Të dhënat e klientit · #{n}',
    description: 'Korrigjoni kontaktin dhe adresën derisa porosia nuk është dërguar. Ndryshimi shënohet në historikun e porosisë.',
    firstName: 'Emri',
    lastName: 'Mbiemri',
    email: 'E-mail',
    phone: 'Telefoni',
    address: 'Adresa',
    city: 'Qyteti',
    pickCity: 'Zgjidhni qytetin',
    company: 'Kompania (opsionale)',
    pib: 'NUI (opsionale)',
    feeHint: 'Çmimi i dërgesës dhe totali i porosisë nuk ndryshojnë, as kur qyteti i ri ka çmim tjetër dërgese. Për të ndryshuar artikujt, anuloni porosinë dhe krijoni një draft.',
    errName: 'Shkruani emrin',
    errContact: 'Shkruani e-mailin ose telefonin',
    errEmail: 'E-mail i pavlefshëm',
    errAddress: 'Shkruani adresën për dërgesë',
    errCity: 'Zgjidhni qytetin për dërgesë',
    changed: 'U ndryshuan të dhënat e klientit — {list}',
    saved: 'Të dhënat e klientit u ruajtën',
    none: 'bosh',
  },
  en: {
    title: 'Customer details · #{n}',
    description: 'Correct the contact and address while the order has not been sent. The change is written to the order history.',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'E-mail',
    phone: 'Phone',
    address: 'Address',
    city: 'City',
    pickCity: 'Choose a city',
    company: 'Company (optional)',
    pib: 'Business no. (optional)',
    feeHint: 'The delivery price and the order total stay the same, even when the new city has another delivery price. To change the items, cancel the order and create a draft.',
    errName: 'Enter a first name',
    errContact: 'Enter an e-mail or a phone',
    errEmail: 'Invalid e-mail',
    errAddress: 'Enter the delivery address',
    errCity: 'Choose the delivery city',
    changed: 'Customer details changed — {list}',
    saved: 'Customer details saved',
    none: 'empty',
  },
});

const FIELDS = ['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'company', 'pib'] as const;
type Field = (typeof FIELDS)[number];
type Form = Record<Field, string>;

const formOf = (c: Customer): Form => Object.fromEntries(FIELDS.map((k) => [k, c[k] ?? ''])) as Form;

/** Corrects the contact and address stored on an order that has not left the shop. Prices stay as ordered. */
export function OrderContactDialog({ order, open, onClose }: { order: Order; open: boolean; onClose: () => void }) {
  const t = useDict(T, 'admin');
  const tc = useDict(common, 'admin');
  const can = useCan();
  const settings = useSettings();
  const updateOrder = useDb((s) => s.updateOrder);
  const logAudit = useDb((s) => s.logAudit);
  const [f, setF] = useState<Form>(() => formOf(order.customer));
  const [tried, setTried] = useState(false);
  const cities = useMemo(() => allCities(settings), [settings]);
  const pickup = order.delivery.method === 'pickup';

  useEffect(() => {
    if (!open) return;
    setF(formOf(order.customer));
    setTried(false);
  }, [open, order.customer]);

  const v = Object.fromEntries(FIELDS.map((k) => [k, f[k].trim()])) as Form;
  const errors: Partial<Record<Field, string | false>> = {
    firstName: !v.firstName && t('errName'),
    email: v.email ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) && t('errEmail') : !v.phone && t('errContact'),
    address: !pickup && !v.address && t('errAddress'),
    city: !pickup && !v.city && t('errCity'),
  };
  const field = (k: Field) => ({ label: t(k), value: f[k], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value })), error: (tried && errors[k]) || undefined });

  const save = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const before = formOf(order.customer);
    const changes = FIELDS.filter((k) => before[k].trim() !== v[k]);
    if (!changes.length) return onClose();
    const customer: Customer = { ...order.customer, ...v, company: v.company || undefined, pib: v.pib || undefined };
    const label = (k: Field) => t(k).replace(/ \(.+\)$/, '');
    const note = t('changed', { list: changes.map((k) => `${label(k)}: ${before[k] || t('none')} → ${v[k] || t('none')}`).join(' · ') });
    updateOrder(order.id, { customer, timeline: [...order.timeline, { at: new Date().toISOString(), status: 'note', note, by: 'admin' }] });
    logAudit({ action: 'update', object: 'order', objectId: order.id, detail: `${order.number}: ${changes.join(', ')}` });
    // the profile (tags, notes, consent) is kept by e-mail or phone: when this was the customer's only order, it moves along
    const crm = useCustomerStore.getState();
    const own = (key: string) => resolveKey(key, crm.merges); // an earlier e-mail or phone leads to the profile as well
    const from = own(customerKeyOf(order));
    const to = own(customerKeyOf({ customer }));
    const alone = !useDb.getState().orders.some((o) => o.id !== order.id && own(customerKeyOf(o)) === from) && !crm.manual.some((m) => own(m.key) === from);
    if (customerKeyOf(order) !== customerKeyOf({ customer }) && alone && can('customers', 'edit')) {
      // details corrected in the profile move along too, with what was changed here (same date: a newer order still counts more)
      const known = from !== to && crm.profiles[to]?.contact ? undefined : crm.profiles[from]?.contact;
      if (from !== to) crm.merge(to, from);
      if (known) crm.setContact(to, { ...known, ...Object.fromEntries(changes.map((k) => [k, customer[k]])) });
    }
    toast.success(t('saved'));
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={t('title', { n: order.number })}
      description={t('description')}
      footer={
        <>
          <Button variant="outline" size="sm" shape="rounded" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button size="sm" shape="rounded" onClick={save}>
            {tc('save')}
          </Button>
        </>
      }
    >
      <form
        className="grid gap-4 px-6 py-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <TextInput {...field('firstName')} />
        <TextInput {...field('lastName')} />
        <TextInput type="email" {...field('email')} />
        <TextInput type="tel" {...field('phone')} />
        <TextInput {...field('address')} />
        <div>
          <SelectInput label={t('city')} value={f.city} onChange={(e) => setF((x) => ({ ...x, city: e.target.value }))}>
            <option value="">{t('pickCity')}</option>
            {f.city && !cities.includes(f.city) && <option value={f.city}>{f.city}</option>}
            {cities.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </SelectInput>
          {tried && errors.city && <p className="mt-1 text-[12px] font-medium text-[#B42318]">{errors.city}</p>}
        </div>
        <TextInput {...field('company')} />
        <TextInput {...field('pib')} />
        <p className="flex items-start gap-2 text-[12.5px] leading-snug text-muted sm:col-span-2">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t('feeHint')}
        </p>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
