import { useState } from 'react';
import SalesTable from '../components/SalesTable';
import { taka, sum } from '../utils/format';

const day = d => d.toLocaleDateString('en-CA');

export default function Reports({ sales, products }) {
  const [from, setFrom] = useState(day(new Date(new Date().setDate(1))));
  const [to, setTo] = useState(day(new Date()));
  const list = sales.filter(s => day(new Date(s.at)) >= from && day(new Date(s.at)) <= to);
  return (
    <>
      <form className="no-print">
        <label>From<input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
        <label>To<input type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
        <button type="button" className="primary" onClick={() => window.print()}>Print / Save PDF</button>
      </form>
      <h2>Sales report: {from} to {to}</h2>
      <div className="cards">
        <div>Revenue<strong>{taka(sum(list, s => s.total))}</strong></div>
        <div>Profit<strong>{taka(sum(list, s => s.profit))}</strong></div>
        <div>Items sold<strong>{sum(list, s => s.n)}</strong></div>
        <div>Current stock value<strong>{taka(sum(products, p => (p.cost || 0) * p.qty))}</strong></div>
      </div>
      <SalesTable sales={list} />
    </>
  );
}
