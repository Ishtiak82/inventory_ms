import { useState } from 'react';
import { createInvoice } from '../services/invoiceService';
import { taka, sum } from '../utils/format';

export default function Invoice({ products, user }) {
  const [lines, setLines] = useState([]);
  const [done, setDone] = useState(null);
  const [customer, setCustomer] = useState('');

  function add(e) {
    e.preventDefault();
    const d = new FormData(e.target);
    const p = products.find(x => x.id === Number(d.get('id')));
    const n = Number(d.get('n'));
    if (!p) return;
    const total = n + (lines.find(l => l.id === p.id)?.n ?? 0);
    if (total > p.qty) return window.alert(`Only ${p.qty} in stock`);
    setLines([...lines.filter(l => l.id !== p.id), { id: p.id, name: p.name, price: p.price, n: total }]);
  }

  async function save() {
    try {
      setDone(await createInvoice(customer.trim(), user.username, lines));
      setLines([]);
      setCustomer('');
    } catch (error) {
      window.alert(error.message);
    }
  }

  if (done) return (
    <>
      <h2>Invoice #{done.id}</h2>
      <p>Customer: {done.customer || 'Walk-in'}<br />Date: {new Date(done.at).toLocaleString()}<br />Sold by: {done.seller}</p>
      <table>
        <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
        <tbody>{done.items.map(i => <tr key={i.name}><td>{i.name}</td><td>{i.n}</td><td>{taka(i.price)}</td><td>{taka(i.total)}</td></tr>)}</tbody>
      </table>
      <h3>Total: {taka(done.total)}</h3>
      <div className="no-print">
        <button className="primary" onClick={() => window.print()}>Print / Save PDF</button>
        <button onClick={() => setDone(null)}>New invoice</button>
      </div>
    </>
  );

  return (
    <>
      <form onSubmit={add}>
        <label>Product<select name="id" required>
          <option value="">Choose</option>
          {products.filter(p => p.qty > 0).map(p => <option key={p.id} value={p.id}>{p.name} ({p.qty})</option>)}
        </select></label>
        <label>Quantity<input name="n" type="number" min="1" step="1" defaultValue="1" required /></label>
        <button>Add item</button>
      </form>
      <input placeholder="Customer name (optional)" value={customer} onChange={e => setCustomer(e.target.value)} />
      <table><tbody>
        {lines.map(l => <tr key={l.id}><td>{l.name}</td><td>{l.n}</td><td>{taka(l.n * l.price)}</td>
          <td><button onClick={() => setLines(lines.filter(x => x.id !== l.id))}>Remove</button></td></tr>)}
      </tbody></table>
      <h3>Total: {taka(sum(lines, l => l.n * l.price))}</h3>
      <button className="primary" disabled={!lines.length} onClick={save}>Save invoice</button>
    </>
  );
}
