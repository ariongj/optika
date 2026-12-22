// The shop's address has one source: the locations (Settings → Locations). The default one is the store's address on
// the site and on documents; every location with pickup on is offered at checkout.
import type { Order, Settings, StoreLocation } from './types';

/** "Mbretëresha Teutë 182, Mitrovicë" */
export const addressLine = (x: { address: string; city: string }) => [x.address, x.city].filter(Boolean).join(', ');

export const defaultLocation = (s: Settings): StoreLocation | undefined => s.locations?.find((x) => x.isDefault) ?? s.locations?.[0];

/** Locations with pickup on, the default one first. */
export const pickupLocations = (s: Settings): StoreLocation[] =>
  (s.locations ?? []).filter((x) => x.pickup).sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

const cache = new WeakMap<Settings, Settings>();
/** The settings with `address`, `city` and `pickupAddress` read from the locations (the stored copies are not used). */
export function withStoreAddress(s: Settings): Settings {
  const store = defaultLocation(s);
  if (!store) return s;
  let out = cache.get(s);
  if (!out) cache.set(s, (out = { ...s, address: store.address, city: store.city, pickupAddress: addressLine(pickupLocations(s)[0] ?? store) }));
  return out;
}

/** What an order keeps about the chosen pickup place, so a later change of the locations does not rewrite it. */
export function pickupSnapshot(s: Settings, id?: string): Order['delivery']['location'] {
  const list = pickupLocations(s);
  const x = list.find((l) => l.id === id) ?? list[0];
  return x && { id: x.id, name: x.name, address: addressLine(x) };
}

/** Where a pickup order is collected; orders saved before the place was kept show the shop's pickup address. */
export const pickupPlace = (o: Pick<Order, 'delivery'>, s: Settings) => {
  const x = o.delivery.location;
  return x ? [x.name, x.address].filter(Boolean).join(', ') : withStoreAddress(s).pickupAddress;
};
