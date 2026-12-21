
import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';

import SalesTable from '../components/SalesTable';
import { taka, sum } from '../utils/format';

import '../styles/Reports.css';

const day = d => d.toLocaleDateString('en-CA');

function getDateOffset(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return day(d);
}

function MetricCard({ label, value, icon, color, subtitle }) {
  return (
    <div className="report-metric-card">
      <div className="report-metric-top">
        <span>{label}</span>

        <div className={`report-metric-icon ${color}`}>
          {icon}
        </div>
      </div>

      <h2 title={value}>{value}</h2>

      <span className="report-metric-subtitle">
        {subtitle}
      </span>
    </div>
  );
}

export default function Reports({ sales = [], products = [] }) {
  const [from, setFrom] = useState(
    day(new Date(new Date().setDate(1)))
  );

  const [to, setTo] = useState(day(new Date()));

  const fromTs = new Date(`${from}T00:00:00`).getTime();

  const toTs = new Date(`${to}T23:59:59.999`).getTime();

  const validRange = Boolean(from && to && from <= to);

  // Filter sales by selected date range
  const list = useMemo(() => {
    if (!validRange) return [];

    return sales
      .filter(s => {
        const k = day(new Date(s.at));
        return k >= from && k <= to;
      })
      .sort((a, b) => b.at - a.at);
  }, [sales, from, to, validRange]);

  // Fetch expenses from Dexie
  const expenses = useLiveQuery(
    () => {
      if (!validRange) return Promise.resolve([]);

      return db.expenses
        .where('at')
        .between(fromTs, toTs, true, true)
        .toArray();
    },
    [from, to, validRange]
  ) ?? [];

  // Financial calculations
  const revenue = sum(list, s => s.total);

  const grossProfit = sum(list, s => s.profit);

  const expensesTotal = sum(expenses, e => e.amount);

  const netProfit = grossProfit - expensesTotal;

  const itemsSold = sum(list, s => s.n);

  const stockValue = sum(
    products,
    p => (p.cost || 0) * p.qty
  );

  const transactionCount = list.length;

  const averageSale = transactionCount
    ? revenue / transactionCount
    : 0;

  // Expense category breakdown
  const expenseCategories = useMemo(() => {
    const map = new Map();

    for (const e of expenses) {
      const category = e.category || 'Other';

      map.set(
        category,
        (map.get(category) || 0) + (Number(e.amount) || 0)
      );
    }

    return [...map.entries()]
      .map(([name, amount]) => ({
        name,
        amount
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses]);

  const expenseColors = [
    '#2563eb',
    '#16a34a',
    '#f59e0b',
    '#8b5cf6',
    '#ef4444',
    '#06b6d4'
  ];

  // Quick date filters
  const setToday = () => {
    const today = day(new Date());
    setFrom(today);
    setTo(today);
  };

  const setThisMonth = () => {
    const now = new Date();

    setFrom(
      day(new Date(now.getFullYear(), now.getMonth(), 1))
    );

    setTo(day(now));
  };

  const setLast7Days = () => {
    setFrom(getDateOffset(-6));
    setTo(day(new Date()));
  };

  const setLast30Days = () => {
    setFrom(getDateOffset(-29));
    setTo(day(new Date()));
  };

  const resetDates = () => {
    setThisMonth();
  };

  const handlePrint = () => {
    if (validRange) {
      window.print();
    }
  };

  const metrics = [
    {
      label: 'Total Revenue',
      value: taka(revenue),
      icon: '↗',
      color: 'blue',
      subtitle: `${transactionCount} transactions`
    },
    {
      label: 'Gross Profit',
      value: taka(grossProfit),
      icon: '৳',
      color: 'green',
      subtitle: 'Before expenses'
    },
    {
      label: 'Total Expenses',
      value: taka(expensesTotal),
      icon: '↘',
      color: 'red',
      subtitle: `${expenses.length} expense records`
    },
    {
      label: 'Net Profit',
      value: taka(netProfit),
      icon: '◎',
      color: 'purple',
      subtitle: 'After operational expenses'
    },
    {
      label: 'Items Sold',
      value: itemsSold.toLocaleString(),
      icon: '▤',
      color: 'orange',
      subtitle: 'Total quantity sold'
    },
    {
      label: 'Inventory Value',
      value: taka(stockValue),
      icon: '▣',
      color: 'cyan',
      subtitle: `${products.length} products`
    }
  ];

  return (
    <div className="professional-reports">

      {/* Report Header */}
      <header className="reports-header">
        <div>
          <span className="reports-eyebrow">
            BUSINESS INTELLIGENCE
          </span>

          <h1>Financial Reports</h1>

          <p>
            Analyze your sales, expenses and business profitability.
          </p>
        </div>

        <button
          type="button"
          className="reports-print-btn no-print"
          onClick={handlePrint}
          disabled={!validRange}
        >
          <span>↗</span>
          Print / Save PDF
        </button>
      </header>

      {/* Date Filter */}
      <section className="reports-filter no-print">

        <div className="reports-filter-heading">
          <div>
            <h3>Report Period</h3>
            <p>Select a date range to generate your report.</p>
          </div>
        </div>

        <div className="reports-filter-content">

          <div className="report-date-input">
            <label htmlFor="report-from">From Date</label>

            <input
              id="report-from"
              type="date"
              value={from}
              onChange={e => setFrom(e.target.value)}
            />
          </div>

          <div className="report-date-input">
            <label htmlFor="report-to">To Date</label>

            <input
              id="report-to"
              type="date"
              value={to}
              onChange={e => setTo(e.target.value)}
            />
          </div>

          <div className="report-quick-filters">
            <button type="button" onClick={setToday}>
              Today
            </button>

            <button type="button" onClick={setLast7Days}>
              Last 7 days
            </button>

            <button type="button" onClick={setLast30Days}>
              Last 30 days
            </button>

            <button type="button" onClick={setThisMonth}>
              This month
            </button>
          </div>

        </div>

        {!validRange && (
          <p className="report-error">
            Please select a valid date range.
          </p>
        )}

      </section>

      {/* Printable Report Content */}
      <div className="report-print-area">

        {/* Report Title */}
        <div className="report-period-heading">
          <div>
            <span className="reports-eyebrow">
              GENERATED BUSINESS REPORT
            </span>

            <h2>Sales & Financial Summary</h2>

            <p>
              {from} <span>—</span> {to}
            </p>
          </div>

          <div className="report-status">
            <span className="report-status-dot" />
            Report generated
          </div>
        </div>

        {/* Financial Summary */}
        <div className="reports-section-title">
          <div>
            <h2>Financial Overview</h2>
            <p>Key business performance indicators.</p>
          </div>
        </div>

        <section className="report-metric-grid">
          {metrics.map(metric => (
            <MetricCard
              key={metric.label}
              {...metric}
            />
          ))}
        </section>

        {/* Additional Statistics */}
        <section className="report-extra-stats">

          <div>
            <span>Average Transaction Value</span>
            <strong>{taka(averageSale)}</strong>
          </div>

          <div>
            <span>Total Transactions</span>
            <strong>{transactionCount}</strong>
          </div>

          <div>
            <span>Profit Margin</span>
            <strong>
              {revenue
                ? `${((grossProfit / revenue) * 100).toFixed(1)}%`
                : '0.0%'}
            </strong>
          </div>

        </section>

        {/* Expense Breakdown */}
        <section className="reports-section-title">
          <div>
            <h2>Expense Breakdown</h2>
            <p>Operational expenses by category.</p>
          </div>
        </section>

        <section className="dashboard-panel report-expense-panel">

          {expenseCategories.length ? (
            <div className="expense-breakdown">

              {expenseCategories.map((expense, i) => {
                const percentage = expensesTotal
                  ? (expense.amount / expensesTotal) * 100
                  : 0;

                const color =
                  expenseColors[i % expenseColors.length];

                return (
                  <div
                    className="expense-category-row"
                    key={expense.name}
                  >

                    <div className="expense-category-top">
                      <div className="expense-category-name">
                        <span
                          className="expense-dot"
                          style={{ background: color }}
                        />

                        <strong>{expense.name}</strong>
                      </div>

                      <div className="expense-category-value">
                        <strong>{taka(expense.amount)}</strong>

                        <span>
                          {percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    <div className="expense-progress-track">
                      <div
                        className="expense-progress-fill"
                        style={{
                          width: `${percentage}%`,
                          background: color
                        }}
                      />
                    </div>

                  </div>
                );
              })}

              <div className="expense-total-row">
                <span>Total Operational Expenses</span>
                <strong>{taka(expensesTotal)}</strong>
              </div>

            </div>
          ) : (
            <div className="report-empty">
              <span>▤</span>
              <strong>No expenses recorded</strong>
              <p>No operational expenses found for this period.</p>
            </div>
          )}

        </section>

        {/* Sales Transactions */}
        <section className="dashboard-panel report-transactions">

          <div className="panel-heading">
            <div>
              <h3>Sales Transactions</h3>

              <p>
                Complete transaction history for the selected period.
              </p>
            </div>

            <span className="period-badge">
              {transactionCount} records
            </span>
          </div>

          {list.length ? (
            <div className="table-scroll">
              <SalesTable sales={list} />
            </div>
          ) : (
            <div className="report-empty">
              <span>▤</span>
              <strong>No sales found</strong>
              <p>
                No transactions were recorded during this period.
              </p>
            </div>
          )}

        </section>

        {/* Report Footer */}
        <footer className="report-footer">
          <span>Business Financial Report</span>

          <span>
            Generated on {new Date().toLocaleDateString('en-GB')}
          </span>
        </footer>

      </div>

    </div>
  );
}
