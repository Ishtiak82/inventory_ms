import { useState } from 'react';
import ProductForm from '../components/ProductForm';
import ProductTable from '../components/ProductTable';

export default function Products({ products, edit, onEdit }) {
  const [search, setSearch] = useState('');
  const current = products.find(p => p.id === edit?.id);
  const shown = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <ProductForm key={current?.id ?? 'new'} product={current} onDone={() => onEdit(null)} />
      <input placeholder="Search products" value={search} onChange={e => setSearch(e.target.value)} />
      <ProductTable products={shown} onEdit={onEdit} />
    </>
  );
}
