import { LOW, taka } from '../utils/format';
import { sellProduct, removeProduct } from '../services/shopService';

export default function ProductTable({ products, onEdit }) {
  if (!products.length) return <p>No products to show.</p>;
  return (
    <div className="scroll"><table>
      <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
      <tbody>
        {products.map(p => (
          <tr key={p.id}>
            <td>{p.name}</td>
            <td>{taka(p.price)}</td>
            <td className={p.qty <= LOW ? 'low' : ''}>{p.qty}</td>
            <td>
              <button onClick={() => sellProduct(p.id)}>Sell</button>
              <button onClick={() => onEdit(p)}>Edit</button>
              <button onClick={() => removeProduct(p)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}
