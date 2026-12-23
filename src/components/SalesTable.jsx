import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { taka } from '../utils/format';

export default function SalesTable({ sales = [], className = '' }) {
  const categories = useLiveQuery(
    () => db.categories.toArray(),
    []
  ) ?? [];

  const categoryMap = useMemo(() => {
    return new Map(
      categories.map(category => [
        category.id,
        category.name
      ])
    );
  }, [categories]);

  if (!sales.length) {
    return (
      <div className="report-empty-table">
        No sales match the selected period.
      </div>
    );
  }

  return (
    <div className={`report-table-wrapper ${className}`}>
      <table className="report-data-table sales-transactions-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Category</th>
            <th>Quantity</th>
            <th>Sale Amount</th>
            <th>Date &amp; Time</th>
          </tr>
        </thead>

        <tbody>
          {sales.map(sale => (
            <tr key={sale.id}>
              <td>{sale.name || 'Unnamed Product'}</td>

              <td>
                {sale.categoryId == null
                  ? 'Uncategorised'
                  : categoryMap.get(sale.categoryId) ?? 'Uncategorised'}
              </td>

              <td>{Number(sale.n) || 0}</td>

              <td className="numeric-cell">
                {taka(sale.total)}
              </td>

              <td>
                {new Date(sale.at).toLocaleString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}