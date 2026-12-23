// src/App.jsx
import { useState, useEffect } from 'react';
import Drawer from './components/Drawer';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import LowStock from './pages/LowStock';
import Sales from './pages/Sales';
import Invoice from './pages/Invoice';
import Reports from './pages/Reports';
import Staff from './pages/Staff';
import AuditLog from './pages/AuditLog';
import Expenses from './pages/Expenses';
import { useShopData } from './hooks/useShopData';
import { getCurrentUser, setCurrentUser, logout } from './services/authService';
import './styles/App.css';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/db';
import ShopSettings from './pages/ShopSettings';

const OWNER = [
  'Dashboard',
  'Invoice',
  'Products',
  'Low stock',
  'Sales',
  'Expenses',
  'Reports',
  'Staff',
  'Audit log',
  'Shop Settings'
];

// const OWNER = ['Dashboard', 'Invoice', 'Products', 'Low stock', 'Sales', 'Expenses', 'Reports', 'Staff', 'Audit log'];
const STAFF = ['Invoice', 'Sales'];

export default function App() {
const shopSettings = useLiveQuery(
  () => db.shopSettings.get('profile'),
  []
);

const shopName = shopSettings?.shopName || 'ShopKhata';

  const [user, setUser] = useState(() => getCurrentUser());
  const [page, setPage] = useState(() => {
    const u = getCurrentUser();
    if (!u) return '';
    return u.role === 'owner' ? 'Dashboard' : 'Invoice';
  });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const data = useShopData();

  // Close the mobile drawer if the viewport grows past the mobile breakpoint
  useEffect(() => {
    const onResize = () => { if (window.innerWidth > 700) setOpen(false); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Fallback: if user exists but page somehow empty, set a default
  useEffect(() => {
    if (user && !page) setPage(user.role === 'owner' ? 'Dashboard' : 'Invoice');
  }, [user, page]);

  if (!user) {
    return (
      <Login onLogin={u => {
        setCurrentUser(u);
        setUser(u);
        setPage(u.role === 'owner' ? 'Dashboard' : 'Invoice');
      }} />
    );
  }

  function go(name) {
    setOpen(false);
    setEdit(null);
    if (name === 'Log out') { logout(); setUser(null); setPage(''); return; }
    setPage(name);
  }

  function onEdit(product) {
    setEdit(product);
    if (product) setPage('Products');
  }

  const pages = user.role === 'owner' ? OWNER : STAFF;
  return (
    <div className="app">
      <Drawer
  pages={[...pages, 'Log out']}
  page={page}
  open={open}
  onSelect={go}
  shopName={shopName}
/>
      {open && <div className="shade" onClick={() => setOpen(false)} />}
      <main>
        <header>
          <button
            className="menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >☰</button>
          <h1>{page}</h1>
        </header>
        {page === 'Shop Settings' && user.role === 'owner' && (
  <ShopSettings />
)}
      {page === 'Dashboard' && (
  <Dashboard
    {...data}
    onEdit={onEdit}
    onNavigate={go}
  />
)}
        {page === 'Invoice' && <Invoice {...data} user={user} />}
        {page === 'Products' && <Products {...data} edit={edit} onEdit={onEdit} />}
        {page === 'Low stock' && <LowStock {...data} onEdit={onEdit} />}
        {page === 'Sales' && <Sales {...data} />}
        {page === 'Expenses' && <Expenses />}
        {page === 'Reports' && <Reports {...data} />}
        {page === 'Staff' && <Staff />}
        {page === 'Audit log' && <AuditLog />}
      </main>
    </div>
  );
}