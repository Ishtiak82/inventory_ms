// src/pages/Reports.jsx
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import SalesTable from '../components/SalesTable';
import { taka, sum } from '../utils/format';

const day = d => d.toLocaleDateString('en-CA');

export default function Reports({ sales, products }) {
  const [from, setFrom] = useState(day(new Date(new Date().setDate(1))));
  const [to, setTo] = useState(day(new Date()));

  const fromTs = new Date(from + 'T00:00:00').getTime();
  const toTs   = new Date(to   + 'T23:59:59.999').getTime();

  const list = sales.filter(s => {
    const k = day(new Date(s.at));
    return k >= from && k <= to;
  });

  const expenses = useLiveQuery(
    () => db.expenses.where('at').between(fromTs, toTs, true, true).toArray(),
    [from, to]
  ) ?? [];

  const revenue       = sum(list, s => s.total);
  const grossProfit   = sum(list, s => s.profit);
  const expensesTotal = expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit     = grossProfit - expensesTotal;

  return (
    <>
      <form className="no-print">
        <label>From<input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
        <label>To<input type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
        <button type="button" className="primary" onClick={() => window.print()}>Print / Save PDF</button>
      </form>
      <h2>Report: {from} to {to}</h2>
      <div className="cards">
        <div>Revenue<strong>{taka(revenue)}</strong></div>
        <div>Gross profit<strong>{taka(grossProfit)}</strong></div>
        <div>Operational expenses<strong>{taka(expensesTotal)}</strong></div>
        <div>Net profit<strong>{taka(netProfit)}</strong></div>
        <div>Items sold<strong>{sum(list, s => s.n)}</strong></div>
        <div>Stock value<strong>{taka(sum(products, p => (p.cost || 0) * p.qty))}</strong></div>
      </div>
      <SalesTable sales={list} />
    </>
  );
}