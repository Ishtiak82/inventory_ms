import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { LOW } from '../utils/format';

function currentMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  return [start, end];
}

export function useShopData() {
  const products = useLiveQuery(() => db.products.toArray()) ?? [];
  const sales = useLiveQuery(() => db.sales.orderBy('at').reverse().toArray()) ?? [];

  // Products with a custom limit use it; older products without one
  // continue using the app's existing default threshold (LOW = 5).
  const low = products.filter(p =>
    Number(p.qty) <= Number(p.lowStockLimit ?? LOW)
  );

  const [start, end] = currentMonthRange();
  const monthExpenses = useLiveQuery(
    async () => {
      const rows = await db.expenses.where('at').between(start, end, true, false).toArray();
      return rows.reduce((s, e) => s + e.amount, 0);
    },
    [start, end]
  ) ?? 0;

  return { products, sales, low, monthExpenses };
}
