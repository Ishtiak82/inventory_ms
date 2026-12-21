// src/pages/Dashboard.jsx
import ProductTable from '../components/ProductTable';
import SalesTable from '../components/SalesTable';
import { taka, sum, isToday } from '../utils/format';

export default function Dashboard({ products, sales, low, monthExpenses = 0, onEdit }) {
  const today = sales.filter(s => isToday(s.at));
  const stats = [
    ['Sales today', taka(sum(today, s => s.total))],
    ['Profit today', taka(sum(today, s => s.profit))],
    ['Expenses this month', taka(monthExpenses)],
    ['Stock value', taka(sum(products, p => (p.cost || 0) * p.qty))],
    ['Low stock items', low.length],
  ];
  return (
    <>
      <div className="cards">
        {stats.map(([label, value]) => (
          <div key={label}>{label}<strong>{value}</strong></div>
        ))}
      </div>
      <h3>Recent sales</h3>
      <SalesTable sales={sales.slice(0, 5)} />
      <h3>Running low</h3>
      <ProductTable products={low} onEdit={onEdit} />
    </>
  );
}