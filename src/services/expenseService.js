// src/services/expenseService.js
import { db } from '../db/db';
import { logAudit } from './shopService';

export const EXPENSE_CATEGORIES = [
  'Electricity', 'Internet / WiFi', 'Rent', 'Logistics', 'Salary',
  'Packaging', 'Maintenance', 'Marketing', 'Other',
];

/** Ensure built-in categories exist while retaining all user-created categories. */
export async function ensureExpenseCategories() {
  await db.transaction('rw', db.expenseCategories, async () => {
    const existing = await db.expenseCategories.toArray();
    const names = new Set(existing.map(c => c.name.trim().toLocaleLowerCase()));

    for (const name of EXPENSE_CATEGORIES) {
      const key = name.toLocaleLowerCase();
      if (!names.has(key)) {
        await db.expenseCategories.add({ name, createdAt: Date.now(), isDefault: true });
        names.add(key);
      }
    }
  });
}

export async function listExpenseCategories() {
  await ensureExpenseCategories();
  return db.expenseCategories.orderBy('name').toArray();
}

export async function addExpenseCategory(name) {
  const cleanName = String(name ?? '').trim().replace(/\s+/g, ' ');
  if (!cleanName) throw new Error('Enter a category name.');
  if (cleanName.length > 40) throw new Error('Category name must be 40 characters or fewer.');

  await ensureExpenseCategories();
  const existing = await db.expenseCategories.toArray();
  const duplicate = existing.find(c => c.name.trim().toLocaleLowerCase() === cleanName.toLocaleLowerCase());
  if (duplicate) throw new Error('This expense category already exists.');

  const id = await db.expenseCategories.add({
    name: cleanName,
    createdAt: Date.now(),
    isDefault: false,
  });
  await logAudit({ entity: 'expense_category', entityId: id, action: 'create', after: { name: cleanName } });
  return { id, name: cleanName };
}

export const listExpenses = () =>
  db.expenses.orderBy('at').reverse().toArray();

export async function addExpense({ category, amount, note = '', at = Date.now() }) {
  const clean = { category: String(category ?? '').trim(), amount: +amount, note: String(note ?? '').trim(), at };
  if (!clean.category) throw new Error('Category required');
  if (!(clean.amount > 0)) throw new Error('Amount must be positive');
  const id = await db.expenses.add(clean);
  await logAudit({ entity: 'expense', entityId: id, action: 'create', after: clean });
  return id;
}

export async function removeExpense(exp) {
  if (!window.confirm(`Delete expense "${exp.category}" (${exp.amount})?`)) return;
  await db.expenses.delete(exp.id);
  await logAudit({ entity: 'expense', entityId: exp.id, action: 'delete', before: exp });
}

/** Sum expenses whose `at` falls in the same calendar month as `ts`. */
export async function monthExpenseTotal(ts = Date.now()) {
  const d = new Date(ts);
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const end   = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
  const rows = await db.expenses.where('at').between(start, end, true, false).toArray();
  return rows.reduce((s, e) => s + e.amount, 0);
}
