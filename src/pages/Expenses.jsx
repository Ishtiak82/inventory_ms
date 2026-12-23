
// src/pages/Expenses.jsx
import { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  addExpense,
  addExpenseCategory,
  ensureExpenseCategories,
  removeExpense,
} from '../services/expenseService';
import { taka } from '../utils/format';

export default function Expenses() {
  // Initialise default categories separately from the live query.
  useEffect(() => {
    ensureExpenseCategories().catch((err) => {
      console.error('Unable to initialise expense categories:', err);
    });
  }, []);

  // These live queries only read from IndexedDB.
  const rows =
    useLiveQuery(
      () => db.expenses.orderBy('at').reverse().toArray(),
      []
    ) ?? [];

  const categories =
    useLiveQuery(
      () => db.expenseCategories.orderBy('name').toArray(),
      []
    ) ?? [];

  const [filter, setFilter] = useState('');
  const [category, setCategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  const shown = rows.filter(
    (r) => !filter || r.category === filter
  );

  const total = shown.reduce(
    (sum, r) => sum + Number(r.amount || 0),
    0
  );

  async function createCategory(e) {
    e.preventDefault();
    setCategoryError('');
    setSavingCategory(true);

    try {
      const created = await addExpenseCategory(newCategory);

      setCategory(created.name);
      setFilter('');
      setNewCategory('');
      setShowNewCategory(false);
    } catch (err) {
      setCategoryError(
        err.message || 'Unable to add category.'
      );
    } finally {
      setSavingCategory(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError('');

    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form));

    try {
      await addExpense({
        category: d.category,
        amount: d.amount,
        note: d.note,
      });

      form.reset();
      setCategory('');
    } catch (err) {
      setError(
        err.message || 'Unable to save expense.'
      );
    }
  }

  async function deleteExpense(expense) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this expense?'
    );

    if (!confirmed) return;

    try {
      await removeExpense(expense);
    } catch (err) {
      setError(
        err.message || 'Unable to delete expense.'
      );
    }
  }

  return (
    <>
      <h2>Operational expenses</h2>

      <form onSubmit={submit}>
        <label>
          Category
          <select
            name="category"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Choose</option>

            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => {
            setShowNewCategory((v) => !v);
            setCategoryError('');
          }}
        >
          {showNewCategory
            ? 'Cancel'
            : '+ Add New Category'}
        </button>

        <label>
          Amount
          <input
            name="amount"
            type="number"
            min="1"
            step="0.01"
            required
          />
        </label>

        <label>
          Note
          <input
            name="note"
            placeholder="e.g. August electricity bill"
          />
        </label>

        <button className="primary" type="submit">
          Add expense
        </button>

        {error && (
          <p className="low" role="alert">
            {error}
          </p>
        )}
      </form>

      {showNewCategory && (
        <form
          onSubmit={createCategory}
          className="expense-category-form"
        >
          <label>
            New expense category
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="e.g. Office Supplies"
              maxLength={40}
              required
              autoFocus
            />
          </label>

          <button
            className="primary"
            type="submit"
            disabled={savingCategory}
          >
            {savingCategory ? 'Saving...' : 'Save Category'}
          </button>

          {categoryError && (
            <p className="low" role="alert">
              {categoryError}
            </p>
          )}
        </form>
      )}

      <label className="expense-filter-label">
        Filter expenses
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All categories</option>

          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Note</th>
              <th>Amount</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>
                  {new Date(r.at).toLocaleDateString()}
                </td>
                <td>{r.category}</td>
                <td>{r.note || '—'}</td>
                <td>{taka(r.amount)}</td>
                <td>
                  <button
                    type="button"
                    onClick={() => deleteExpense(r)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}

            {!shown.length && (
              <tr>
                <td colSpan="5">No expenses yet.</td>
              </tr>
            )}
          </tbody>

          <tfoot>
            <tr>
              <th colSpan="3">Total</th>
              <th>{taka(total)}</th>
              <th></th>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
