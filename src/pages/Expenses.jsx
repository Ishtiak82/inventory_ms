// src/pages/Expenses.jsx
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { EXPENSE_CATEGORIES, addExpense, removeExpense } from '../services/expenseService';
import { taka } from '../utils/format';

export default function Expenses() {
  const rows = useLiveQuery(() => db.expenses.orderBy('at').reverse().toArray(), []) ?? [];
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  const shown = rows.filter(r => !filter || r.category === filter);
  const total = shown.reduce((s, r) => s + r.amount, 0);

  async function submit(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    try {
      await addExpense({ category: d.category, amount: d.amount, note: d.note });
      e.target.reset();
      setError('');
    } catch (err) { setError(err.message); }
  }

  return (
    <>
      <h2>Operational expenses</h2>
      <form onSubmit={submit}>
        <label>Category
          <select name="category" required defaultValue="">
            <option value="" disabled>Choose</option>
            {EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Amount<input name="amount" type="number" min="1" step="0.01" required /></label>
        <label>Note<input name="note" placeholder="e.g. August electricity bill" /></label>
        <button className="primary">Add expense</button>
        {error && <p className="low">{error}</p>}
      </form>

      <select value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">All categories</option>
        {EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}
      </select>

      <div className="scroll"><table>
        <thead><tr><th>Date</th><th>Category</th><th>Note</th><th>Amount</th><th></th></tr></thead>
        <tbody>
          {shown.map(r => (
            <tr key={r.id}>
              <td>{new Date(r.at).toLocaleDateString()}</td>
              <td>{r.category}</td>
              <td>{r.note || '—'}</td>
              <td>{taka(r.amount)}</td>
              <td><button onClick={() => removeExpense(r)}>Delete</button></td>
            </tr>
          ))}
          {!shown.length && <tr><td colSpan="5">No expenses yet.</td></tr>}
        </tbody>
        <tfoot><tr><th colSpan="3">Total</th><th>{taka(total)}</th><th></th></tr></tfoot>
      </table></div>
    </>
  );
}