import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';

import '../styles/ShopSettings.css';

export default function ShopSettings() {
  const savedSettings = useLiveQuery(
    () => db.shopSettings.get('profile'),
    []
  );

  const [shopName, setShopName] = useState('ShopKhata');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (savedSettings?.shopName) {
      setShopName(savedSettings.shopName);
    }
  }, [savedSettings?.shopName]);

  async function handleSave(e) {
    e.preventDefault();

    const name = shopName.trim();

    if (!name) {
      setMessage('Please enter a shop name.');
      return;
    }

    try {
      setSaving(true);
      setMessage('');

      await db.shopSettings.put({
        key: 'profile',
        shopName: name,
        updatedAt: Date.now()
      });

      setMessage('Shop name saved successfully.');
    } catch (error) {
      console.error('Unable to save shop settings:', error);
      setMessage('Could not save shop settings. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="shop-settings-page">
      <div className="settings-heading">
        <span>BUSINESS CONFIGURATION</span>
        <h2>Shop Settings</h2>
        <p>Manage your shop identity and basic store information.</p>
      </div>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div>
            <h3>Store Profile</h3>
            <p>Your shop name appears in the navigation sidebar.</p>
          </div>
          <span className="settings-icon">🏪</span>
        </div>

        <form onSubmit={handleSave}>
          <label htmlFor="shopName">Shop Name</label>

          <input
            id="shopName"
            type="text"
            value={shopName}
            onChange={e => setShopName(e.target.value)}
            placeholder="Enter your shop name"
            maxLength={60}
          />

          <div className="settings-preview">
            <span>Sidebar preview</span>
            <strong>{shopName.trim() || 'ShopKhata'}</strong>
          </div>

          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Shop Name'}
          </button>

          {message && (
            <p className="settings-message" role="status">
              {message}
            </p>
          )}
        </form>
      </section>
    </div>
  );
}