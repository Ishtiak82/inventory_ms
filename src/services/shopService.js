// src/services/shopService.js
import { db } from '../db/db';
import { getCurrentUser } from './authService';

/* ---------- audit ---------- */
function diff(before, after) {
  if (!before || !after) return null;
  const changed = {};
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) {
      changed[k] = { from: before[k], to: after[k] };
    }
  }
  return changed;
}

export async function logAudit({ entity, entityId, action, before = null, after = null }) {
  const u = getCurrentUser();
  await db.auditLogs.add({
    entity, entityId, action,
    before, after,
    changed: diff(before, after),
    userId: u?.id ?? null,
    userName: u?.username ?? 'unknown',
    role: u?.role ?? 'unknown',
    at: Date.now(),
  });
}

/* ---------- categories ---------- */
export const listCategories = () => db.categories.orderBy('name').toArray();

export async function findOrCreateCategory(name) {
  const clean = name.trim();
  if (!clean) throw new Error('Category name required');
  const existing = await db.categories.where('name').equalsIgnoreCase(clean).first();
  if (existing) return existing;
  const id = await db.categories.add({ name: clean, at: Date.now() });
  await logAudit({ entity: 'category', entityId: id, action: 'create', after: { name: clean } });
  return { id, name: clean };
}

/* ---------- products ---------- */
export async function saveProduct(item, id) {
  if (id) {
    const before = await db.products.get(id);
    await db.products.update(id, item);
    const after = await db.products.get(id);
    await logAudit({ entity: 'product', entityId: id, action: 'update', before, after });
    return id;
  }
  const newId = await db.products.add(item);
  const after = await db.products.get(newId);
  await logAudit({ entity: 'product', entityId: newId, action: 'create', after });
  return newId;
}

export async function removeProduct(p) {
  if (!window.confirm(`Delete ${p.name}?`)) return;
  await db.products.delete(p.id);
  await logAudit({ entity: 'product', entityId: p.id, action: 'delete', before: p });
}

// src/services/shopService.js
export async function sellProduct(id) {
  const n = Number(window.prompt('How many sold?', '1'));
  if (!Number.isInteger(n) || n < 1) return;
  await db.transaction('rw', db.products, db.sales, db.auditLogs, async () => {
    const p = await db.products.get(id);
    if (n > p.qty) { window.alert(`Only ${p.qty} in stock`); return; }
    const before = { ...p };
    await db.products.update(id, { qty: p.qty - n });
    const saleId = await db.sales.add({
      name: p.name, categoryId: p.categoryId ?? null, categoryName: p.categoryId == null ? null : (await db.categories.get(p.categoryId))?.name ?? null,
      n, total: n * p.price,
      profit: n * (p.price - (p.cost || 0)), at: Date.now(),
    });
    const after = await db.products.get(id);
    await logAudit({ entity: 'product', entityId: id, action: 'update', before, after });
    await logAudit({
      entity: 'sale', entityId: saleId, action: 'create',
      after: { name: p.name, n, total: n * p.price, profit: n * (p.price - (p.cost || 0)) },
    });
  });
}