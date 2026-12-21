import { db } from '../db/db';

export const saveProduct = (item, id) =>
  id ? db.products.update(id, item) : db.products.add(item);

export function removeProduct(p) {
  if (window.confirm(`Delete ${p.name}?`)) db.products.delete(p.id);
}

export async function sellProduct(id) {
  const n = Number(window.prompt('How many sold?', '1'));
  if (!Number.isInteger(n) || n < 1) return;
  await db.transaction('rw', db.products, db.sales, async () => {
    const p = await db.products.get(id);
    if (n > p.qty) return window.alert(`Only ${p.qty} in stock`);
    await db.products.update(id, { qty: p.qty - n });
    await db.sales.add({ name: p.name, n, total: n * p.price,
      profit: n * (p.price - (p.cost || 0)), at: Date.now() });
  });
}
