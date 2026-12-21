import { saveProduct } from '../services/shopService';

export default function ProductForm({ product, onDone }) {
  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    const d = Object.fromEntries(new FormData(form));
    await saveProduct({ name: d.name.trim(), cost: +d.cost, price: +d.price, qty: +d.qty }, product?.id);
    form.reset();
    onDone();
  }

  return (
    <form onSubmit={submit}>
      <label>Name<input name="name" defaultValue={product?.name} required /></label>
      <label>Buying price<input name="cost" type="number" min="0" step="0.01" defaultValue={product?.cost} required /></label>
      <label>Selling price<input name="price" type="number" min="0" step="0.01" defaultValue={product?.price} required /></label>
      <label>Quantity<input name="qty" type="number" min="0" step="1" defaultValue={product?.qty} required /></label>
      <button className="primary">{product ? 'Save changes' : 'Add product'}</button>
      {product && <button type="button" onClick={onDone}>Cancel</button>}
    </form>
  );
}
