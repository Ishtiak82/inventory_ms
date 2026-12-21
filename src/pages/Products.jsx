
import { useState } from 'react';
import ProductForm from '../components/ProductForm';
import ProductTable from '../components/ProductTable';

import '../styles/products.css';

export default function Products({ products, edit, onEdit }) {
  const [search, setSearch] = useState('');

  const current = products.find(p => p.id === edit?.id);

  const shown = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase().trim())
  );

  return (
    <div className="products-page">

      {/* Page Header */}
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

      {/* Product Form */}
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
          {current && (
            <span className="product-edit-badge">Editing</span>
          )}
        </div>

        <ProductForm
          key={current?.id ?? 'new'}
          product={current}
          onDone={() => onEdit(null)}
        />
      </section>

      {/* Product List */}
      <section className="product-list-panel">
        <div className="products-list-header">
          <div>
            <h2>Product inventory</h2>
            <p>View and manage all your products.</p>
          </div>

          <div className="products-search">
            <span className="products-search-icon">⌕</span>
            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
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
