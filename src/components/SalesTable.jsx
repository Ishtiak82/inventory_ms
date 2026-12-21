import { taka } from '../utils/format';

export default function SalesTable({ sales }) {
  if (!sales.length) return <p>No sales yet.</p>;
  return (
    <div className="scroll"><table>
      <thead><tr><th>Product</th><th>Qty</th><th>Total</th><th>Time</th></tr></thead>
      <tbody>
        {sales.map(s => (
          <tr key={s.id}><td>{s.name}</td><td>{s.n}</td><td>{taka(s.total)}</td>
            <td>{new Date(s.at).toLocaleString()}</td></tr>
        ))}
      </tbody>
    </table></div>
  );
}
