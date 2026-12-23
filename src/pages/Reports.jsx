import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';

import SalesTable from '../components/SalesTable';
import { taka, sum } from '../utils/format';

import '../styles/Reports.css';

const BUSINESS_NAME = 'Business Name';

const day = date => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const dateNumber = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${dateNumber}`;
};

function getDateOffset(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return day(date);
}

function formatDate(dateString) {
  if (!dateString) return '—';

  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function ReportTable({ headers, rows, className = '' }) {
  return (
    <div className={`report-table-wrapper ${className}`}>
      <table className="report-data-table">
        <thead>
          <tr>
            {headers.map((header, index) => (
              <th key={`${header}-${index}`}>{header}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row.key ?? rowIndex} className={row.className ?? ''}>
              {row.cells.map((cell, cellIndex) => (
                <td
                  key={`${rowIndex}-${cellIndex}`}
                  className={cellIndex === row.cells.length - 1 ? 'numeric-cell' : ''}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Reports({ sales = [], products = [] }) {
  const [from, setFrom] = useState(
    day(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  );

  const [to, setTo] = useState(day(new Date()));

  const validRange = Boolean(from && to && from <= to);

  const fromTs = from
    ? new Date(`${from}T00:00:00`).getTime()
    : 0;

  const toTs = to
    ? new Date(`${to}T23:59:59.999`).getTime()
    : 0;

  // Filter sales using the selected date range.
  const list = useMemo(() => {
    if (!validRange) return [];

    return sales
      .filter(sale => {
        const saleDate = day(new Date(sale.at));
        return saleDate >= from && saleDate <= to;
      })
      .sort((a, b) => b.at - a.at);
  }, [sales, from, to, validRange]);

  // Read expenses from Dexie.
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

  // Financial calculations.
  const revenue = sum(list, sale => sale.total);
  const grossProfit = sum(list, sale => sale.profit);
  const expensesTotal = sum(expenses, expense => expense.amount);
  const netProfit = grossProfit - expensesTotal;

  const itemsSold = sum(list, sale => sale.n);
  const stockValue = sum(
    products,
    product => (Number(product.cost) || 0) * (Number(product.qty) || 0)
  );

  const transactionCount = list.length;
  const averageSale = transactionCount ? revenue / transactionCount : 0;

  const profitMargin = revenue
    ? (grossProfit / revenue) * 100
    : 0;

  // Expense breakdown by category.
  const expenseCategories = useMemo(() => {
    const categoryMap = new Map();

    for (const expense of expenses) {
      const category = expense.category || 'Other';
      const amount = Number(expense.amount) || 0;

      categoryMap.set(
        category,
        (categoryMap.get(category) || 0) + amount
      );
    }

    return [...categoryMap.entries()]
      .map(([name, amount]) => ({
        name,
        amount,
        percentage: expensesTotal
          ? (amount / expensesTotal) * 100
          : 0
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses, expensesTotal]);

  // Quick date filters.
  const setToday = () => {
    const today = day(new Date());
    setFrom(today);
    setTo(today);
  };

  const setThisMonth = () => {
    const now = new Date();

    setFrom(day(new Date(now.getFullYear(), now.getMonth(), 1)));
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

  const handlePrint = () => {
    if (validRange) {
      window.print();
    }
  };

  const generatedAt = new Date();

  const financialRows = [
    {
      key: 'revenue',
      cells: ['Total Revenue', taka(revenue)]
    },
    {
      key: 'gross-profit',
      cells: ['Gross Profit', taka(grossProfit)]
    },
    {
      key: 'expenses',
      cells: ['Total Operational Expenses', taka(expensesTotal)]
    },
    {
      key: 'net-profit',
      className: 'report-highlight-row',
      cells: ['Net Profit', taka(netProfit)]
    }
  ];

  const performanceRows = [
    {
      key: 'transactions',
      cells: ['Total Transactions', transactionCount.toLocaleString()]
    },
    {
      key: 'items-sold',
      cells: ['Total Items Sold', itemsSold.toLocaleString()]
    },
    {
      key: 'average-sale',
      cells: ['Average Transaction Value', taka(averageSale)]
    },
    {
      key: 'profit-margin',
      cells: ['Gross Profit Margin', `${profitMargin.toFixed(1)}%`]
    },
    {
      key: 'inventory-value',
      cells: ['Current Inventory Value', taka(stockValue)]
    }
  ];

  const expenseRows = expenseCategories.map(category => ({
    key: category.name,
    cells: [
      category.name,
      `${category.percentage.toFixed(1)}%`,
      taka(category.amount)
    ]
  }));

  if (expenseRows.length) {
    expenseRows.push({
      key: 'expense-total',
      className: 'report-highlight-row',
      cells: [
        'Total Expenses',
        '100%',
        taka(expensesTotal)
      ]
    });
  }

  return (
    <main className="professional-reports">

      {/* Screen header and print action */}
      <header className="reports-header no-print">
        <div>
          <span className="reports-eyebrow">BUSINESS MANAGEMENT</span>
          <h1>Financial Reports</h1>
          <p>Review business performance and financial activity.</p>
        </div>

        <button
          type="button"
          className="reports-print-btn"
          onClick={handlePrint}
          disabled={!validRange}
        >
          <span aria-hidden="true">▤</span>
          Print / Save as PDF
        </button>
      </header>

      {/* Date filters - hidden when printing */}
      <section className="reports-filter no-print">
        <div className="reports-filter-heading">
          <div>
            <h3>Report Period</h3>
            <p>Select the date range for this financial statement.</p>
          </div>
        </div>

        <div className="reports-filter-content">
          <div className="report-date-input">
            <label htmlFor="report-from">From Date</label>
            <input
              id="report-from"
              type="date"
              value={from}
              max={to || undefined}
              onChange={event => setFrom(event.target.value)}
            />
          </div>

          <div className="report-date-input">
            <label htmlFor="report-to">To Date</label>
            <input
              id="report-to"
              type="date"
              value={to}
              min={from || undefined}
              onChange={event => setTo(event.target.value)}
            />
          </div>

          <div className="report-quick-filters">
            <button type="button" onClick={setToday}>Today</button>
            <button type="button" onClick={setLast7Days}>Last 7 days</button>
            <button type="button" onClick={setLast30Days}>Last 30 days</button>
            <button type="button" onClick={setThisMonth}>This month</button>
          </div>
        </div>

        {!validRange && (
          <p className="report-error">
            Please select a valid date range. The start date cannot be after the end date.
          </p>
        )}
      </section>

      {/* Printable report */}
      <article className="report-print-area">

        {/* 1. Business name and report title */}
        <header className="report-document-header">
          <div className="report-business-heading">
            <span className="report-document-label">BUSINESS FINANCIAL STATEMENT</span>
            <h1>{BUSINESS_NAME}</h1>
            <h2>Financial Report</h2>
          </div>

          <div className="report-document-meta">
            <div>
              <span>Report Period</span>
              <strong>
                {formatDate(from)} – {formatDate(to)}
              </strong>
            </div>

            <div>
              <span>Generated On</span>
              <strong>
                {generatedAt.toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })}
              </strong>
            </div>
          </div>
        </header>

        {!validRange ? (
          <div className="report-invalid-state">
            Please select a valid report period to view the statement.
          </div>
        ) : (
          <>
            {/* 2. Financial Summary */}
            <section className="report-section">
              <div className="report-section-heading">
                <div>
                  <span className="report-section-number">01</span>
                  <h2>Financial Summary</h2>
                </div>
                <p>Summary of income, profit and operating expenses.</p>
              </div>

              <ReportTable
                headers={['Description', 'Amount (BDT)']}
                rows={financialRows}
                className="financial-summary-table"
              />

              <p className="report-note">
                Net Profit = Gross Profit − Total Operational Expenses.
              </p>
            </section>

            {/* 3. Sales Performance */}
            <section className="report-section">
              <div className="report-section-heading">
                <div>
                  <span className="report-section-number">02</span>
                  <h2>Sales Performance</h2>
                </div>
                <p>Key sales and inventory performance indicators.</p>
              </div>

              <ReportTable
                headers={['Performance Indicator', 'Value']}
                rows={performanceRows}
                className="performance-table"
              />
            </section>

            {/* 4. Expense Breakdown */}
            <section className="report-section">
              <div className="report-section-heading">
                <div>
                  <span className="report-section-number">03</span>
                  <h2>Expense Breakdown</h2>
                </div>
                <p>Operational expenses grouped by category.</p>
              </div>

              {expenseRows.length ? (
                <ReportTable
                  headers={['Expense Category', 'Share', 'Amount (BDT)']}
                  rows={expenseRows}
                  className="expense-report-table"
                />
              ) : (
                <div className="report-empty-table">
                  No operational expenses were recorded during this period.
                </div>
              )}
            </section>

            {/* 5. Sales Transactions */}
            <section className="report-section report-transactions-section">
              <div className="report-section-heading">
                <div>
                  <span className="report-section-number">04</span>
                  <h2>Sales Transactions</h2>
                </div>
                <p>
                  Transaction details for the selected reporting period.
                </p>
              </div>

              <div className="report-transaction-summary">
                <span>Total transaction records</span>
                <strong>{transactionCount.toLocaleString()}</strong>
              </div>

              {list.length ? (
                <SalesTable sales={list} />
              ) : (
                <div className="report-empty-table">
                  No sales transactions were recorded during this period.
                </div>
              )}
            </section>
          </>
        )}

        {/* 6. Report footer */}
        <footer className="report-document-footer">
          <div>
            <strong>{BUSINESS_NAME}</strong>
            <span>Business Financial Report</span>
          </div>

          <div className="report-footer-right">
            <span>
              Reporting Period: {formatDate(from)} – {formatDate(to)}
            </span>
            <span>
              Generated: {generatedAt.toLocaleString('en-GB')}
            </span>
          </div>
        </footer>
      </article>
    </main>
  );
}