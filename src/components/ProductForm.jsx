// src/components/ProductForm.jsx
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { saveProduct, findOrCreateCategory } from '../services/shopService';

export default function ProductForm({ product, onDone }) {
  const categories = useLiveQuery(() => db.categories.orderBy('name').toArray()) ?? [];
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? '');
  const [newCat, setNewCat] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setCategoryId(product?.categoryId ?? '');
    setNewCat('');
  }, [product?.id]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const d = Object.fromEntries(new FormData(e.target));
      let cid = categoryId;
      if (categoryId === '__new__') {
        const cat = await findOrCreateCategory(newCat);
        cid = cat.id;
      }
      if (!cid) { window.alert('Please pick a category'); return; }
      await saveProduct({
        name: d.name.trim(),
        cost: +d.cost, price: +d.price, qty: +d.qty,
        categoryId: +cid,
      }, product?.id);
      e.target.reset();
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label>Name<input name="name" defaultValue={product?.name} required /></label>

      <label>Category
        <select value={categoryId} onChange={e => setCategoryId(e.target.value)} required>
          <option value="">— Select category —</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          <option value="__new__">＋ New category…</option>
        </select>
      </label>
      {categoryId === '__new__' && (
        <label>New category name
          <input value={newCat} onChange={e => setNewCat(e.target.value)} required />
        </label>
      )}

      <label>Buying price<input name="cost" type="number" min="0" step="0.01" defaultValue={product?.cost} required /></label>
      <label>Selling price<input name="price" type="number" min="0" step="0.01" defaultValue={product?.price} required /></label>
      <label>Quantity<input name="qty" type="number" min="0" step="1" defaultValue={product?.qty} required /></label>
      <button className="primary" disabled={busy}>{product ? 'Save changes' : 'Add product'}</button>
      {product && <button type="button" onClick={onDone}>Cancel</button>}
    </form>
  );
}