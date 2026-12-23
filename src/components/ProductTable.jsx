
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { LOW, taka } from '../utils/format';
import {
  addProductStock,
  removeProduct
} from '../services/shopService';

export function isLowStock(product) {
  const threshold = product.lowStockLimit ?? LOW;
  return Number(product.qty) <= Number(threshold);
}

export default function ProductTable({ products, onEdit }) {
  const categories =
    useLiveQuery(() => db.categories.toArray()) ?? [];

  const catName = id =>
    categories.find(c => c.id === id)?.name ?? '—';

  async function handleAddStock(product) {
    const input = window.prompt(
      `How many units do you want to add to "${product.name}"?`,
      '10'
    );

    if (input === null) return;

    const quantity = Number(input);

    if (!Number.isInteger(quantity) || quantity < 1) {
      window.alert('Please enter a valid whole number greater than 0.');
      return;
    }

    try {
      const result = await addProductStock(product.id, quantity);

      if (result) {
        window.alert(
          `${quantity} units added successfully.\n` +
          `New stock: ${result.qty}.`
        );
      }
    } catch (error) {
      console.error('Stock adjustment failed:', error);
      window.alert(
        error.message || 'Unable to update product stock.'
      );
    }
  }

  async function handleDelete(product) {
    try {
      await removeProduct(product);
    } catch (error) {
      console.error('Product deletion failed:', error);
      window.alert('Unable to delete this product.');
    }
  }

  if (!products.length) {
    return (
      <div className="products-empty">
        <div className="products-empty-icon">▤</div>
        <h3>No products found</h3>
        <p>
          Try another search or add a new product to your inventory.
        </p>
      </div>
    );
  }

  return (
    <div className="products-table-scroll">
      <table className="products-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th>Category</th>
            <th>Buying price</th>
            <th>Selling price</th>
            <th>Stock status</th>
            <th>Quantity</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {products.map(p => {
            const lowStock = isLowStock(p);
            const outOfStock = Number(p.qty) <= 0;

            return (
              <tr key={p.id}>
                <td>
                  <div className="product-name-cell">
                    <div className="product-avatar">
                      {p.name?.charAt(0)?.toUpperCase() ?? '?'}
                    </div>
                    <strong>{p.name}</strong>
                  </div>
                </td>

                <td>{p.sku || '—'}</td>

                <td>
                  <span className="product-category">
                    {catName(p.categoryId)}
                  </span>
                </td>

                <td>{taka(p.cost)}</td>

                <td className="product-selling-price">
                  {taka(p.price)}
                </td>

                <td>
                  <span
                    className={`stock-badge ${
                      outOfStock
                        ? 'stock-out'
                        : lowStock
                          ? 'stock-low'
                          : 'stock-good'
                    }`}
                  >
                    {outOfStock
                      ? 'Out of stock'
                      : lowStock
                        ? 'Low stock'
                        : 'In stock'}
                  </span>
                </td>

                <td>
                  <strong
                    className={
                      lowStock ? 'product-low-quantity' : ''
                    }
                  >
                    {p.qty}
                  </strong>

                  {p.lowStockLimit != null && (
                    <small className="product-stock-threshold">
                      {' '} / limit {p.lowStockLimit}
                    </small>
                  )}
                </td>

                <td>
                  <div className="product-action-buttons">
                    <button
                      type="button"
                      className="product-action-stock"
                      onClick={() => handleAddStock(p)}
                    >
                      + Stock
                    </button>

                    <button
                      type="button"
                      className="product-action-edit"
                      onClick={() => onEdit(p)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="product-action-delete"
                      onClick={() => handleDelete(p)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
