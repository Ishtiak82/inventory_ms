export default function Drawer({ pages, page, open, onSelect }) {
  return (
    <aside className={open ? 'drawer open' : 'drawer'}>
      <h2>Shop Khata</h2>
      {pages.map(name => (
        <button key={name} className={page === name ? 'active' : ''} onClick={() => onSelect(name)}>{name}</button>
      ))}
    </aside>
  );
}
