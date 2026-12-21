import { db } from '../db/db';

export function createInvoice(customer, seller, lines) {
  return db.transaction('rw', db.products, db.sales, db.invoices, async () => {
    const at = Date.now();
    const items = [];
    for (const line of lines) {
      const p = await db.products.get(line.id);
      if (!p || line.n > p.qty) throw new Error(`Not enough stock for ${line.name}`);
      await db.products.update(p.id, { qty: p.qty - line.n });
      items.push({ name: p.name, n: line.n, price: p.price, total: line.n * p.price,
        profit: line.n * (p.price - (p.cost || 0)) });
    }
    const invoice = { customer, seller, items, at, total: items.reduce((t, i) => t + i.total, 0) };
    const id = await db.invoices.add(invoice);
    await db.sales.bulkAdd(items.map(({ name, n, total, profit }) => ({ name, n, total, profit, at })));
    return { ...invoice, id };
  });
}
