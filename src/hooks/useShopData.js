import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { LOW } from '../utils/format';

export function useShopData() {
  const products = useLiveQuery(() => db.products.toArray()) ?? [];
  const sales = useLiveQuery(() => db.sales.orderBy('at').reverse().toArray()) ?? [];
  const low = products.filter(p => p.qty <= LOW);
  return { products, sales, low };
}
