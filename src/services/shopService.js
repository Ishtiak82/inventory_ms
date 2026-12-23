
import { db } from '../db/db';
import { getCurrentUser } from './authService';

/* ---------- audit ---------- */

function diff(before, after) {
  if (!before || !after) return null;

  const changed = {};

  for (const k of new Set([
    ...Object.keys(before),
    ...Object.keys(after)
  ])) {
    if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) {
      changed[k] = {
        from: before[k],
        to: after[k]
      };
    }
  }

  return changed;
}

export async function logAudit({
  entity,
  entityId,
  action,
  before = null,
  after = null
}) {
  const u = getCurrentUser();

  await db.auditLogs.add({
    entity,
    entityId,
    action,
    before,
    after,
    changed: diff(before, after),
    userId: u?.id ?? null,
    userName: u?.username ?? 'unknown',
    role: u?.role ?? 'unknown',
    at: Date.now()
  });
}

/* ---------- categories ---------- */

export const listCategories = () =>
  db.categories.orderBy('name').toArray();

export async function findOrCreateCategory(name) {
  const clean = name.trim();

  if (!clean) {
    throw new Error('Category name required.');
  }

  const existing = await db.categories
    .where('name')
    .equalsIgnoreCase(clean)
    .first();

  if (existing) return existing;

  const id = await db.categories.add({
    name: clean,
    at: Date.now()
  });

  await logAudit({
    entity: 'category',
    entityId: id,
    action: 'create',
    after: { name: clean }
  });

  return { id, name: clean };
}

/* ---------- product helpers ---------- */

function normalizeName(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function normalizeSku(value) {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

/* ---------- products ---------- */

/**
 * Create or update a product.
 *
 * For new products:
 * 1. Match by SKU if a SKU is provided.
 * 2. Otherwise match by normalized product name.
 * 3. If a match exists, increase its quantity.
 * 4. If no match exists, create a new product.
 *
 * Existing product information is not overwritten when stock
 * is merged. This protects its existing prices and category.
 */
export async function saveProduct(item, id) {
  const cleanItem = {
    ...item,
    name: String(item.name ?? '').trim(),
    sku: String(item.sku ?? '').trim(),
    cost: Number(item.cost),
    price: Number(item.price),
    qty: Number(item.qty),
    categoryId: Number(item.categoryId),
    lowStockLimit:
      item.lowStockLimit == null
        ? null
        : Number(item.lowStockLimit)
  };

  if (!cleanItem.name) {
    throw new Error('Product name is required.');
  }

  if (
    !Number.isFinite(cleanItem.cost) ||
    cleanItem.cost < 0 ||
    !Number.isFinite(cleanItem.price) ||
    cleanItem.price < 0
  ) {
    throw new Error('Invalid product price.');
  }

  if (!Number.isInteger(cleanItem.qty) || cleanItem.qty < 0) {
    throw new Error('Product quantity must be a whole number.');
  }

  if (!Number.isInteger(cleanItem.categoryId) || cleanItem.categoryId < 1) {
    throw new Error('Please select a valid category.');
  }

  if (
    cleanItem.lowStockLimit !== null &&
    (!Number.isInteger(cleanItem.lowStockLimit) ||
      cleanItem.lowStockLimit < 0)
  ) {
    throw new Error('Invalid low stock limit.');
  }

  return db.transaction(
    'rw',
    db.products,
    db.auditLogs,
    async () => {
      /* Editing an existing product */
      if (id) {
        const before = await db.products.get(id);

        if (!before) {
          throw new Error('Product not found.');
        }

        await db.products.update(id, cleanItem);

        const after = await db.products.get(id);

        await logAudit({
          entity: 'product',
          entityId: id,
          action: 'update',
          before,
          after
        });

        return {
          id,
          merged: false,
          productName: after.name,
          totalQty: after.qty
        };
      }

      /* Check for an existing product */
      const allProducts = await db.products.toArray();

      let existing = null;

      const sku = normalizeSku(cleanItem.sku);
      const name = normalizeName(cleanItem.name);

      if (sku) {
        existing = allProducts.find(
          p => normalizeSku(p.sku) === sku
        );
      } else {
        existing = allProducts.find(
          p => normalizeName(p.name) === name
        );
      }

      /* Existing product found: increase quantity only */
      if (existing) {
        const before = { ...existing };
        const newQty = Number(existing.qty || 0) + cleanItem.qty;

        await db.products.update(existing.id, {
          qty: newQty
        });

        const after = await db.products.get(existing.id);

        await logAudit({
          entity: 'product',
          entityId: existing.id,
          action: 'stock_add',
          before,
          after
        });

        return {
          id: existing.id,
          merged: true,
          productName: existing.name,
          addedQty: cleanItem.qty,
          totalQty: newQty
        };
      }

      /* No match: create a new product */
      const newId = await db.products.add(cleanItem);
      const after = await db.products.get(newId);

      await logAudit({
        entity: 'product',
        entityId: newId,
        action: 'create',
        after
      });

      return {
        id: newId,
        merged: false,
        productName: after.name,
        totalQty: after.qty
      };
    }
  );
}

/* ---------- add stock ---------- */

export async function addProductStock(id, quantity) {
  const amount = Number(quantity);

  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error('Stock quantity must be a whole number greater than 0.');
  }

  return db.transaction(
    'rw',
    db.products,
    db.auditLogs,
    async () => {
      const product = await db.products.get(id);

      if (!product) {
        throw new Error('Product not found.');
      }

      const before = { ...product };
      const newQty = Number(product.qty || 0) + amount;

      await db.products.update(id, {
        qty: newQty
      });

      const after = await db.products.get(id);

      await logAudit({
        entity: 'product',
        entityId: id,
        action: 'stock_add',
        before,
        after
      });

      return after;
    }
  );
}

/* ---------- delete product ---------- */

export async function removeProduct(product) {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${product.name}"?`
  );

  if (!confirmed) return false;

  return db.transaction(
    'rw',
    db.products,
    db.auditLogs,
    async () => {
      const before = await db.products.get(product.id);

      if (!before) {
        throw new Error('Product not found.');
      }

      await db.products.delete(product.id);

      await logAudit({
        entity: 'product',
        entityId: product.id,
        action: 'delete',
        before
      });

      return true;
    }
  );
}

/* ---------- legacy manual sale ---------- */

/*
 * Kept for compatibility with any other existing component
 * that may still import sellProduct.
 *
 * The Products table no longer uses this function.
 */
export async function sellProduct(id) {
  const input = window.prompt('How many sold?', '1');

  if (input === null) return;

  const quantity = Number(input);

  if (!Number.isInteger(quantity) || quantity < 1) {
    window.alert('Please enter a valid quantity.');
    return;
  }

  return db.transaction(
    'rw',
    db.products,
    db.sales,
    db.auditLogs,
    db.categories,
    async () => {
      const product = await db.products.get(id);

      if (!product) {
        throw new Error('Product not found.');
      }

      if (quantity > Number(product.qty)) {
        window.alert(`Only ${product.qty} in stock.`);
        return;
      }

      const before = { ...product };

      await db.products.update(id, {
        qty: Number(product.qty) - quantity
      });

      const category = product.categoryId == null
        ? null
        : await db.categories.get(product.categoryId);

      const total = quantity * Number(product.price);
      const profit =
        quantity * (
          Number(product.price) - Number(product.cost || 0)
        );

      const saleId = await db.sales.add({
        name: product.name,
        categoryId: product.categoryId ?? null,
        categoryName: category?.name ?? null,
        n: quantity,
        total,
        profit,
        at: Date.now()
      });

      const after = await db.products.get(id);

      await logAudit({
        entity: 'product',
        entityId: id,
        action: 'update',
        before,
        after
      });

      await logAudit({
        entity: 'sale',
        entityId: saleId,
        action: 'create',
        after: {
          name: product.name,
          n: quantity,
          total,
          profit
        }
      });
    }
  );
}
