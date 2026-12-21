import ProductTable from '../components/ProductTable';

export default function LowStock({ low, onEdit }) {
  return <ProductTable products={low} onEdit={onEdit} />;
}
