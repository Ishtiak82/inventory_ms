import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import ProductForm from '../components/ProductForm';
import ProductTable from '../components/ProductTable';
import { db } from '../db/db';
import '../styles/products.css';

export default function Products({ products, edit, onEdit }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const categories = useLiveQuery(
    () => db.categories.orderBy('name').toArray()
  ) ?? [];

  const current = products.find(p => p.id === edit?.id);

  const shown = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter(product => {
      const matchesSearch =
        !query ||
        (product.name ?? '').toLowerCase().includes(query) ||
        (product.sku ?? '').toLowerCase().includes(query);

      const matchesCategory =
        categoryFilter === 'all' ||
        String(product.categoryId) === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  return (
    <div className="products-page">
      <div className="products-header">
        <div>
          <h1>Products</h1>
          <p>Manage your inventory, product prices and stock levels.</p>
        </div>

        <div className="products-header-stats">
          <div className="products-stat">
            <span>Total products</span>
            <strong>{products.length}</strong>
          </div>
          <div className="products-stat">
            <span>Search results</span>
            <strong>{shown.length}</strong>
          </div>
        </div>
      </div>

      <section className="product-form-panel">
        <div className="products-section-heading">
          <div>
            <h2>{current ? 'Edit product' : 'Add a new product'}</h2>
            <p>
              {current
                ? 'Update the product information below.'
                : 'Enter the details to add a product to your inventory.'}
            </p>
          </div>
          {current && <span className="product-edit-badge">Editing</span>}
        </div>

        <ProductForm
          key={current?.id ?? 'new'}
          product={current}
          onDone={() => onEdit(null)}
        />
      </section>

      <section className="product-list-panel">
        <div className="products-list-header">
          <div>
            <h2>Product inventory</h2>
            <p>View and manage all your products.</p>
          </div>

          <div className="products-filters">
            <label className="products-search">
              <span className="products-search-icon">⌕</span>
              <input
                type="search"
                placeholder="Search by name or SKU..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Search products by name or SKU"
              />
            </label>

            <select
              className="products-category-filter"
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              aria-label="Filter products by category"
            >
              <option value="all">All categories</option>
              {categories.map(category => (
                <option key={category.id} value={String(category.id)}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="products-table-info">
          Showing <strong>{shown.length}</strong> of{' '}
          <strong>{products.length}</strong> products
        </div>

        <ProductTable products={shown} onEdit={onEdit} />
      </section>
    </div>
  );
}
