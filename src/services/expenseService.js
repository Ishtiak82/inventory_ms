// src/services/expenseService.js
import { db } from '../db/db';
import { logAudit } from './shopService';

export const EXPENSE_CATEGORIES = [
  'Electricity', 'Internet / WiFi', 'Rent', 'Logistics', 'Salary',
  'Packaging', 'Maintenance', 'Marketing', 'Other',
];

export const listExpenses = () =>
  db.expenses.orderBy('at').reverse().toArray();

export async function addExpense({ category, amount, note = '', at = Date.now() }) {
  const clean = { category: category.trim(), amount: +amount, note: note.trim(), at };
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