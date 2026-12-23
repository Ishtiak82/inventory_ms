// src/pages/Dashboard.jsx
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';

import ProductTable from '../components/ProductTable';
import SalesTable from '../components/SalesTable';
import { BarChart, Donut } from '../components/Charts';
import { taka, sum, isToday } from '../utils/format';

import '../styles/Dashboard.css';

const dayKey = ts => new Date(ts).toLocaleDateString('en-CA');

function lastNDays(n) {
  const out = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(d.toLocaleDateString('en-CA'));
  }
  return out;
}

function monthRange() {
  const now = new Date();
  return [
    new Date(now.getFullYear(), now.getMonth(), 1).getTime(),
    new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime(),
  ];
}

function MetricCard({ label, value, icon, color, subtitle }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <div className={`metric-icon ${color}`}>{icon}</div>
      </div>
      <h2 title={value}>{value}</h2>
      <div className="metric-subtitle">{subtitle}</div>
    </div>
  );
}

export default function Dashboard({
  products = [],
  sales = [],
  low = [],
  monthExpenses = 0,
  onEdit,
  onNavigate,
}) {
  // --- hooks first (must be unconditional) ---
  const categories = useLiveQuery(() => db.categories.toArray(), []) ?? [];
  const expenses = useLiveQuery(
    () => db.expenses.orderBy('at').reverse().toArray(),
    []
  ) ?? [];

  // --- date ranges ---
  const [mStart, mEnd] = monthRange();
  const days = lastNDays(14);

  // --- last 14 days: sales / profit / expenses ---
  const daily = days.map(k => {
    const rows = sales.filter(s => dayKey(s.at) === k);
    return {
      label: k.slice(5),
      revenue: sum(rows, s => s.total),
      profit: sum(rows, s => s.profit),
    };
  });

  const revenueSeries = daily.map(d => ({ label: d.label, value: d.revenue }));
  const profitSeries  = daily.map(d => ({ label: d.label, value: d.profit }));

  const expenseSeries = days.map(k => {
    const amount = expenses
      .filter(e => dayKey(e.at) === k)
      .reduce((total, e) => total + Number(e.amount || 0), 0);
    return { label: k.slice(5), value: amount };
  });

  // --- this month ---
  const monthSales   = sales.filter(s => s.at >= mStart && s.at < mEnd);
  const monthRevenue = sum(monthSales, s => s.total);
  const monthGross   = sum(monthSales, s => s.profit);
  const monthNet     = monthGross - monthExpenses;

  // --- today ---
  const today = sales.filter(s => isToday(s.at));
  const todayRevenue = sum(today, s => s.total);
  const todayProfit  = sum(today, s => s.profit);

  // --- top products this month ---
  const topMap = new Map();
  for (const s of monthSales) {
    const cur = topMap.get(s.name) || { name: s.name, qty: 0, revenue: 0, profit: 0 };
    cur.qty += s.n;
    cur.revenue += s.total;
    cur.profit += s.profit;
    topMap.set(s.name, cur);
  }
  const topProducts = [...topMap.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // --- category distribution this month ---
  const catByProduct = new Map(products.map(p => [p.name, p.categoryId]));
  const catMap = new Map();
  for (const s of monthSales) {
    const categoryId = catByProduct.get(s.name);
    const categoryName =
      categories.find(c => c.id === categoryId)?.name ?? 'Uncategorized';
    catMap.set(categoryName, (catMap.get(categoryName) || 0) + s.total);
  }
  const catData = [...catMap.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  // --- stock value ---
  const stockValue = sum(products, p => (p.cost || 0) * p.qty);

  // --- KPI cards ---
  const kpis = [
    {
      label: 'Sales Today',
      value: taka(todayRevenue),
      icon: '↗',
      color: 'blue',
      subtitle: `${today.length} transactions`,
    },
    {
      label: 'Profit Today',
      value: taka(todayProfit),
      icon: '৳',
      color: 'green',
      subtitle: 'Today’s gross profit',
    },
    {
      label: 'Monthly Revenue',
      value: taka(monthRevenue),
      icon: '◫',
      color: 'purple',
      subtitle: 'Current month',
    },
    {
      label: 'Net Profit',
      value: taka(monthNet),
      icon: '◎',
      color: 'orange',
      subtitle: 'After expenses',
    },
  ];

  return (
    <div className="professional-dashboard">
      {/* Dashboard Header */}
      <header className="dashboard-header">
        <div>
          <span className="dashboard-eyebrow">BUSINESS OVERVIEW</span>
          <h1>Dashboard</h1>
          <p>Monitor your business performance at a glance.</p>
        </div>
        <div className="dashboard-date">
          <span>Reporting period</span>
          <strong>
            {new Date().toLocaleDateString('en-GB', {
              month: 'long',
              year: 'numeric',
            })}
          </strong>
        </div>
      </header>

      {/* Quick Actions */}
      <section className="quick-actions">
        <div className="quick-actions-heading">
          <h2>Quick Actions</h2>
          <p>Frequently used business operations.</p>
        </div>
        <div className="quick-actions-grid">
          <button onClick={() => onNavigate?.('Invoice')}>
            <span>＋</span>
            <strong>New Sale</strong>
            <small>Create an invoice</small>
          </button>
          <button onClick={() => onNavigate?.('Products')}>
            <span>▦</span>
            <strong>Products</strong>
            <small>Manage inventory</small>
          </button>
          <button onClick={() => onNavigate?.('Expenses')}>
            <span>৳</span>
            <strong>Add Expense</strong>
            <small>Record business costs</small>
          </button>
          <button onClick={() => onNavigate?.('Reports')}>
            <span>▤</span>
            <strong>Reports</strong>
            <small>View business reports</small>
          </button>
        </div>
      </section>

      {/* Main KPI Cards */}
      <section className="metric-grid">
        {kpis.map(k => (
          <MetricCard key={k.label} {...k} />
        ))}
      </section>

      {/* Secondary Statistics */}
      <section className="secondary-metrics">
        <div>
          <span>Monthly Expenses</span>
          <strong>{taka(monthExpenses)}</strong>
        </div>
        <div>
          <span>Inventory Value</span>
          <strong>{taka(stockValue)}</strong>
        </div>
        <div>
          <span>Low Stock Items</span>
          <strong className={low.length ? 'warning-text' : ''}>{low.length}</strong>
        </div>
        <div>
          <span>Total Products</span>
          <strong>{products.length}</strong>
        </div>
      </section>

      {/* Sales Analytics */}
      <div className="dashboard-section-heading">
        <div>
          <h2>Sales Analytics</h2>
          <p>Track your revenue and profit over time.</p>
        </div>
        <span className="period-badge">Last 14 days</span>
      </div>

      <section className="analytics-grid">
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>Revenue Overview</h3>
              <p>Daily sales performance</p>
            </div>
            <span className="chart-symbol blue-text">৳</span>
          </div>
          <BarChart data={revenueSeries} color="#2563eb" format={taka} />
        </div>

        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>Profit Overview</h3>
              <p>Daily profit performance</p>
            </div>
            <span className="chart-symbol green-text">↗</span>
          </div>
          <BarChart data={profitSeries} color="#16a34a" format={taka} />
        </div>
      </section>

      {/* Product Performance */}
      <div className="dashboard-section-heading">
        <div>
          <h2>Product Performance</h2>
          <p>Your best-performing products this month.</p>
        </div>
      </div>

      <section className="performance-grid">
        {/* Expense Overview */}
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>Expense Overview</h3>
              <p>Daily business expenses</p>
            </div>
            <span className="chart-symbol orange-text">৳</span>
          </div>
          <BarChart data={expenseSeries} color="#f59e0b" format={taka} />
        </div>

        {/* Top Products */}
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>Top Selling Products</h3>
              <p>Ranked by total revenue</p>
            </div>
          </div>

          {topProducts.length ? (
            <div className="table-scroll">
              <table className="professional-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Revenue</th>
                    <th>Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p, i) => (
                    <tr key={p.name}>
                      <td>
                        <span className="rank-number">{i + 1}</span>
                        <strong>{p.name}</strong>
                      </td>
                      <td>{p.qty}</td>
                      <td>{taka(p.revenue)}</td>
                      <td className="green-text">{taka(p.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">No sales this month yet.</p>
          )}
        </div>

        {/* Category Chart */}
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>Category Distribution</h3>
              <p>Revenue share by category</p>
            </div>
          </div>
          <Donut data={catData} format={taka} />
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="dashboard-panel dashboard-block">
        <div className="panel-heading">
          <div>
            <h3>Recent Transactions</h3>
            <p>Your latest sales activity</p>
          </div>
          <span className="period-badge">Latest 5</span>
        </div>
        <div className="table-scroll">
          <SalesTable sales={sales.slice(0, 5)} />
        </div>
      </section>

      {/* Inventory Alerts */}
      <section className="dashboard-panel dashboard-block">
        <div className="panel-heading">
          <div>
            <h3>Inventory Alerts</h3>
            <p>Products that need restocking</p>
          </div>
          <span className="alert-count">{low.length} items</span>
        </div>
        <div className="table-scroll">
          <ProductTable products={low} onEdit={onEdit} />
        </div>
      </section>
    </div>
  );
}