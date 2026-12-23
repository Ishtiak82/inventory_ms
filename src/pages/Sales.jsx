import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import SalesTable from '../components/SalesTable';
import { taka } from '../utils/format';
import '../styles/sales.css';

function localDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayRange() {
  const now = new Date();
  return { start: localDateInput(now), end: localDateInput(now) };
}

function getWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + mondayOffset);
  return { start: localDateInput(monday), end: localDateInput(now) };
}

function startOfLocalDay(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).getTime();
}

export default function Sales({ sales }) {
  const categories = useLiveQuery(() => db.categories.orderBy('name').toArray()) ?? [];
  const [categoryId, setCategoryId] = useState('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [preset, setPreset] = useState('all');

  function applyPreset(name) {
    if (name === 'today') setDateRange(getTodayRange());
    else if (name === 'week') setDateRange(getWeekRange());
    else setDateRange({ start: '', end: '' });
    setPreset(name);
  }

  function changeDate(field, value) {
    setDateRange(current => ({ ...current, [field]: value }));
    setPreset('custom');
  }

  const dateError = Boolean(dateRange.start && dateRange.end && dateRange.start > dateRange.end);

  const filteredSales = useMemo(() => {
    if (dateError) return [];
    const from = dateRange.start ? startOfLocalDay(dateRange.start) : null;
    const until = dateRange.end ? startOfLocalDay(dateRange.end) + 24 * 60 * 60 * 1000 : null;

    return sales.filter(sale => {
      const matchesCategory = categoryId === 'all' || String(sale.categoryId ?? '') === categoryId;
      const matchesStart = from === null || Number(sale.at) >= from;
      const matchesEnd = until === null || Number(sale.at) < until;
      return matchesCategory && matchesStart && matchesEnd;
    });
  }, [sales, categoryId, dateRange, dateError]);

  const filteredTotal = filteredSales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);

  return (
    <div className="sales-page">
      <div className="sales-header">
        <div>
          <h1>Sales Transactions</h1>
          <p>View and filter your recorded sales transactions.</p>
        </div>
        <div className="sales-count">
          <span>Matching transactions</span>
          <strong>{filteredSales.length}</strong>
        </div>
      </div>

      <section className="sales-table-panel">
        <div className="sales-panel-heading">
          <div>
            <h2>Transaction History</h2>
            <p>Filter sales by product category and transaction date.</p>
          </div>
        </div>

        <div className="sales-filters">
          <label className="sales-filter-field">
            <span>Category</span>
            <select value={categoryId} onChange={e => setCategoryId(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map(category => (
                <option key={category.id} value={String(category.id)}>{category.name}</option>
              ))}
            </select>
          </label>

          <div className="sales-filter-field sales-date-field">
            <span>Date range</span>
            <div className="sales-date-inputs">
              <label>
                <span className="sales-date-label">Start Date</span>
                <input type="date" value={dateRange.start} max={dateRange.end || undefined}
                  onChange={e => changeDate('start', e.target.value)} />
              </label>
              <label>
                <span className="sales-date-label">End Date</span>
                <input type="date" value={dateRange.end} min={dateRange.start || undefined}
                  onChange={e => changeDate('end', e.target.value)} />
              </label>
            </div>
          </div>

          <div className="sales-presets" aria-label="Quick date filters">
            <button type="button" className={preset === 'today' ? 'active' : ''} onClick={() => applyPreset('today')}>Today</button>
            <button type="button" className={preset === 'week' ? 'active' : ''} onClick={() => applyPreset('week')}>This Week</button>
            <button type="button" className={preset === 'all' ? 'active' : ''} onClick={() => applyPreset('all')}>All Time</button>
          </div>
        </div>

        {dateError && <p className="sales-filter-error" role="alert">Start Date cannot be later than End Date.</p>}

        <div className="sales-filter-summary">
          <span>Showing <strong>{filteredSales.length}</strong> of <strong>{sales.length}</strong> transactions</span>
          <span>Filtered sales total: <strong>{taka(filteredTotal)}</strong></span>
        </div>

        <SalesTable sales={filteredSales} />
        <p className="sales-legacy-note">Note: Sales recorded before category tracking was added may appear only under “All categories”.</p>
      </section>
    </div>
  );
}
