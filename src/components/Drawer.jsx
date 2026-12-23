





export default function Drawer({
  pages,
  page,
  open,
  onSelect,
  shopName = 'ShopKhata'
}) {
  return (
    <aside className={open ? 'drawer open' : 'drawer'}>
      <h2 className="drawer-shop-name">
        {shopName || 'ShopKhata'}
      </h2>

      {pages.map(name => (
        <button
          key={name}
          className={page === name ? 'active' : ''}
          onClick={() => onSelect(name)}
        >
          {name}
        </button>
      ))}
    </aside>
  );
}