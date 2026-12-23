
import { db } from '../db/db';
import { logAudit } from './shopService';

const money = value =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export async function createInvoice(
  customer,
  seller,
  lines,
  discountAmount = 0
) {
  if (!lines.length) {
    throw new Error('No items in invoice.');
  }

  const discount = money(discountAmount);

  if (!Number.isFinite(discount) || discount < 0) {
    throw new Error('Invalid discount amount.');
  }

  return db.transaction(
    'rw',
    db.products,
    db.sales,
    db.invoices,
    db.auditLogs,
    db.categories,
    async () => {
      // 1. Validate products and stock
      const validatedProducts = [];

      for (const line of lines) {
        const product = await db.products.get(line.id);

        if (!product) {
          throw new Error(`Product #${line.id} not found.`);
        }

        const quantity = Number(line.n);
        const price = Number(product.price);
        const cost = Number(product.cost || 0);

        if (!Number.isInteger(quantity) || quantity <= 0) {
          throw new Error(`Invalid quantity for ${product.name}.`);
        }

        if (!Number.isFinite(price) || price < 0) {
          throw new Error(`Invalid price for ${product.name}.`);
        }

        if (quantity > Number(product.qty)) {
          throw new Error(
            `Only ${product.qty} of ${product.name} in stock.`
          );
        }

        if (!Number.isFinite(cost) || cost < 0) {
          throw new Error(`Invalid cost for ${product.name}.`);
        }

        validatedProducts.push({
          product,
          quantity,
          price,
          cost,
          grossTotal: money(quantity * price)
        });
      }

      // 2. Calculate subtotal and validate discount
      const subtotal = money(
        validatedProducts.reduce(
          (sum, item) => sum + item.grossTotal,
          0
        )
      );

      if (discount > subtotal) {
        throw new Error('Discount cannot exceed invoice subtotal.');
      }

      const total = money(subtotal - discount);

      // 3. Allocate discount proportionally across items.
      // Work in paisa to avoid floating-point rounding errors.
      const subtotalPaisa = Math.round(subtotal * 100);
      const discountPaisa = Math.round(discount * 100);

      let allocatedDiscount = 0;

      const items = [];

      for (let index = 0; index < validatedProducts.length; index++) {
        const entry = validatedProducts[index];
        const { product, quantity, price, cost, grossTotal } = entry;

        const grossPaisa = Math.round(grossTotal * 100);

        let itemDiscountPaisa;

        if (index === validatedProducts.length - 1) {
          itemDiscountPaisa =
            discountPaisa - allocatedDiscount;
        } else {
          itemDiscountPaisa = subtotalPaisa > 0
            ? Math.round(
                discountPaisa * grossPaisa / subtotalPaisa
              )
            : 0;

          allocatedDiscount += itemDiscountPaisa;
        }

        if (index === validatedProducts.length - 1) {
          allocatedDiscount += itemDiscountPaisa;
        }

        const itemDiscount = itemDiscountPaisa / 100;
        const netTotal = money(grossTotal - itemDiscount);
        const itemProfit = money(netTotal - quantity * cost);

        // 4. Update stock
        const before = { ...product };

        await db.products.update(product.id, {
          qty: Number(product.qty) - quantity
        });

        const after = await db.products.get(product.id);

        // 5. Retrieve category information
        const category = product.categoryId == null
          ? null
          : await db.categories.get(product.categoryId);

        // 6. Create discounted sales record
        const saleId = await db.sales.add({
          name: product.name,
          categoryId: product.categoryId ?? null,
          categoryName: category?.name ?? null,
          n: quantity,

          // Net revenue after discount
          total: netTotal,

          // Original amount before discount
          grossTotal,

          // Allocated portion of invoice discount
          discount: itemDiscount,

          // Profit after discount
          profit: itemProfit,

          at: Date.now()
        });

        items.push({
          id: product.id,
          name: product.name,
          price,
          n: quantity,
          total: grossTotal,
          discount: itemDiscount,
          netTotal,
          saleId
        });

        // 7. Audit product stock change
        await logAudit({
          entity: 'product',
          entityId: product.id,
          action: 'update',
          before,
          after
        });
      }

      // 8. Create invoice
      const invoice = {
        customer: customer || 'Walk-in',
        seller,
        items: items.map(({ saleId, ...item }) => item),
        subtotal,
        discount,
        total,
        at: Date.now()
      };

      const invoiceId = await db.invoices.add(invoice);

      // 9. Invoice-level audit log
      await logAudit({
        entity: 'sale',
        entityId: invoiceId,
        action: 'create',
        after: {
          invoiceId,
          customer: invoice.customer,
          seller,
          items: invoice.items,
          subtotal,
          discount,
          total
        }
      });

      return {
        id: invoiceId,
        ...invoice
      };
    }
  );
}
