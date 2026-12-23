// src/services/invoiceService.js
import { db } from '../db/db';
import { logAudit } from './shopService';

export async function createInvoice(customer, seller, lines) {
  if (!lines.length) throw new Error('No items');

  return db.transaction('rw', db.products, db.sales, db.invoices, db.auditLogs, async () => {
    // 1. Validate stock first
    for (const l of lines) {
      const p = await db.products.get(l.id);
      if (!p) throw new Error(`Product #${l.id} not found`);
      if (l.n > p.qty) throw new Error(`Only ${p.qty} of ${p.name} in stock`);
    }

    // 2. Decrement stock + create sale rows + audit each product change
    const items = [];
    for (const l of lines) {
      const p = await db.products.get(l.id);
      const before = { ...p };
      await db.products.update(l.id, { qty: p.qty - l.n });
      const after = await db.products.get(l.id);

      const saleId = await db.sales.add({
        name: p.name, categoryId: p.categoryId ?? null, categoryName: p.categoryId == null ? null : (await db.categories.get(p.categoryId))?.name ?? null,
        n: l.n, total: l.n * p.price,
        profit: l.n * (p.price - (p.cost || 0)), at: Date.now(),
      });

      items.push({ id: p.id, name: p.name, price: p.price, n: l.n, total: l.n * p.price, saleId });

      await logAudit({ entity: 'product', entityId: l.id, action: 'update', before, after });
    }

    // 3. Invoice row
    const total = items.reduce((s, i) => s + i.total, 0);
    const invoice = {
      customer: customer || 'Walk-in',
      seller,
      items: items.map(({ saleId, ...rest }) => rest),
      total,
      at: Date.now(),
    };
    const invoiceId = await db.invoices.add(invoice);

    // 4. One invoice-level audit entry covering the whole sale
    await logAudit({
      entity: 'sale',
      entityId: invoiceId,
      action: 'create',
      after: { invoiceId, customer: invoice.customer, seller, items: invoice.items, total },
    });

    return { id: invoiceId, ...invoice };
  });
}