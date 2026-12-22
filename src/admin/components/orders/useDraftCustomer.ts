import { useCallback } from 'react';
import { useDb } from '@/store/db';
import { segmentIdsFor } from '@/lib/crm';
import { usedDiscountIds, type DiscountCustomer } from '@/lib/discounts';
import type { DraftOrder } from '@/lib/types';
import { buildCustomers, customerByContact, subjectOf } from '@/admin/components/customers/model';
import { useCustomerList } from '@/admin/components/customers/useCustomers';

/**
 * What the discount rules need to know about a draft's customer: the segments, as the Customers and Segments screens show
 * them, and the codes already used. The order made from the draft itself does not count, or a converted draft would
 * refuse the code it was made with.
 */
export function useDraftCustomer() {
  const { customers, data, now } = useCustomerList();
  const orders = useDb((s) => s.orders);
  const segments = useDb((s) => s.segments);
  const discounts = useDb((s) => s.discounts);
  return useCallback(
    (d: Pick<DraftOrder, 'id' | 'customer'>): DiscountCustomer => {
      let c = customerByContact(customers, d.customer);
      if (c?.orders.some((o) => o.draftId === d.id)) {
        const keys = [c.key, ...c.mergedKeys];
        const manual = data.manual.filter((m) => keys.includes(m.key));
        c = buildCustomers({ orders: c.orders.filter((o) => o.draftId !== d.id), inquiries: [], bookings: [], quotes: [], data: { ...data, manual } })[0];
      }
      // only a code can be taken off the order; the server's web orders go by the same rule
      const codes = new Set(discounts.filter((x) => x.method === 'code').map((x) => x.id));
      return {
        segmentIds: c ? segmentIdsFor(subjectOf(c, now), segments) : [],
        usedDiscountIds: usedDiscountIds(orders.filter((o) => o.draftId !== d.id), d.customer).filter((id) => codes.has(id)),
      };
    },
    [customers, data, now, orders, segments, discounts],
  );
}
