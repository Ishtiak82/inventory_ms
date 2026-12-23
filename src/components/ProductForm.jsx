import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  saveProduct,
  findOrCreateCategory
} from '../services/shopService';

export default function ProductForm({ product, onDone }) {
  const categories =
    useLiveQuery(() => db.categories.orderBy('name').toArray()) ?? [];

  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? ''
  );

  const [newCat, setNewCat] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setCategoryId(product?.categoryId ?? '');
    setNewCat('');
  }, [product?.id]);

  async function submit(e) {
    e.preventDefault();

    if (categoryId === '__new__' && !newCat.trim()) {
      window.alert('Please enter a category name.');
      return;
    }

    setBusy(true);

    try {
      const form = e.currentTarget;
      const d = Object.fromEntries(new FormData(form));

      let cid = categoryId;

      if (categoryId === '__new__') {
        const cat = await findOrCreateCategory(newCat.trim());
        cid = cat.id;
      }

      if (!cid) {
        window.alert('Please select a category.');
        return;
      }

      const lowStockLimit =
        d.lowStockLimit === '' ? null : Number(d.lowStockLimit);

      if (
        lowStockLimit !== null &&
        (!Number.isInteger(lowStockLimit) || lowStockLimit < 0)
      ) {
        window.alert('Low Stock Limit must be a whole number greater than or equal to 0.');
        return;
      }

      await saveProduct({
        name: d.name.trim(),
        sku: d.sku.trim(),
        cost: Number(d.cost),
        price: Number(d.price),
        qty: Number(d.qty),
        lowStockLimit,
        categoryId: Number(cid),
      }, product?.id);

      form.reset();
      setCategoryId('');
      setNewCat('');

      onDone();
    } catch (error) {
      console.error('Product save failed:', error);
      window.alert('Unable to save the product. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="product-form" onSubmit={submit}>
      <div className="product-form-grid">
        <label className="product-field">
          <span>Product name <b>*</b></span>
          <input
            name="name"
            type="text"
            placeholder="e.g. Wireless Mouse"
            defaultValue={product?.name ?? ''}
            required
          />
        </label>

        <label className="product-field">
          <span>SKU (Optional)</span>
          <input
            name="sku"
            type="text"
            placeholder="e.g. WM-001"
            defaultValue={product?.sku ?? ''}
          />
        </label>

        <label className="product-field">
          <span>Category <b>*</b></span>
          <select
            value={categoryId}
            onChange={e => setCategoryId(e.target.value)}
            required
          >
            <option value="">Select a category</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="__new__">＋ Create new category</option>
          </select>
        </label>

        {categoryId === '__new__' && (
          <label className="product-field product-new-category">
            <span>New category name <b>*</b></span>
            <input
              type="text"
              placeholder="Enter category name"
              value={newCat}
              onChange={e => setNewCat(e.target.value)}
              required
            />
          </label>
        )}

        <label className="product-field">
          <span>Buying price (৳) <b>*</b></span>
          <input
            name="cost"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            defaultValue={product?.cost ?? ''}
            required
          />
        </label>

        <label className="product-field">
          <span>Selling price (৳) <b>*</b></span>
          <input
            name="price"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            defaultValue={product?.price ?? ''}
            required
          />
        </label>

        <label className="product-field">
          <span>Available quantity <b>*</b></span>
          <input
            name="qty"
            type="number"
            min="0"
            step="1"
            placeholder="Enter quantity"
            defaultValue={product?.qty ?? ''}
            required
          />
        </label>

        <label className="product-field">
          <span>Low Stock Limit (Optional)</span>
          <input
            name="lowStockLimit"
            type="number"
            min="0"
            step="1"
            placeholder="Default: 5"
            defaultValue={product?.lowStockLimit ?? ''}
          />
        </label>
      </div>

      <div className="product-form-footer">
        <p><b>*</b> Required fields. Leave Low Stock Limit blank to use the default threshold of 5.</p>

        <div className="product-form-actions">
          {product && (
            <button
              type="button"
              className="product-cancel-btn"
              onClick={onDone}
              disabled={busy}
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            className="product-submit-btn"
            disabled={busy}
          >
            {busy
              ? 'Saving...'
              : product
                ? 'Save changes'
                : '＋ Add product'}
          </button>
        </div>
      </div>
    </form>
  );
}
