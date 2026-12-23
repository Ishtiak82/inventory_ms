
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

    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form));

    const name = String(d.name ?? '').trim();
    const sku = String(d.sku ?? '').trim();
    const cost = Number(d.cost);
    const price = Number(d.price);
    const qty = Number(d.qty);

    if (!name) {
      window.alert('Please enter a product name.');
      return;
    }

    if (
      !Number.isFinite(cost) ||
      cost < 0 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      window.alert('Please enter valid buying and selling prices.');
      return;
    }

    if (!Number.isInteger(qty) || qty < 0) {
      window.alert('Quantity must be a whole number greater than or equal to 0.');
      return;
    }

    if (categoryId === '__new__' && !newCat.trim()) {
      window.alert('Please enter a category name.');
      return;
    }

    if (!categoryId) {
      window.alert('Please select a category.');
      return;
    }

    const lowStockLimit =
      d.lowStockLimit === '' ? null : Number(d.lowStockLimit);

    if (
      lowStockLimit !== null &&
      (!Number.isInteger(lowStockLimit) || lowStockLimit < 0)
    ) {
      window.alert(
        'Low Stock Limit must be a whole number greater than or equal to 0.'
      );
      return;
    }

    setBusy(true);

    try {
      let cid = categoryId;

      if (categoryId === '__new__') {
        const cat = await findOrCreateCategory(newCat.trim());
        cid = cat.id;
      }

      const result = await saveProduct(
        {
          name,
          sku,
          cost,
          price,
          qty,
          lowStockLimit,
          categoryId: Number(cid)
        },
        product?.id
      );

      if (result.merged) {
        window.alert(
          `"${result.productName}" already exists.\n\n` +
          `${result.addedQty} units have been added to its existing stock.\n` +
          `New total stock: ${result.totalQty}.`
        );
      } else if (!product) {
        window.alert('Product added successfully.');
      } else {
        window.alert('Product updated successfully.');
      }

      form.reset();
      setCategoryId('');
      setNewCat('');

      onDone?.();
    } catch (error) {
      console.error('Product save failed:', error);

      window.alert(
        error.message || 'Unable to save the product. Please try again.'
      );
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
            placeholder="e.g. Matador Pen"
            defaultValue={product?.name ?? ''}
            required
          />
        </label>

        <label className="product-field">
          <span>SKU (Optional)</span>
          <input
            name="sku"
            type="text"
            placeholder="e.g. PEN-001"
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
        <p>
          <b>*</b> Required fields. Leave Low Stock Limit blank to use
          the default threshold of 5.
        </p>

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
