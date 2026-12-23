
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { createInvoice } from '../services/invoiceService';
import { taka, sum } from '../utils/format';
import '../styles/Invoice.css';

export default function Invoice({ products, user }) {
  const [lines, setLines] = useState([]);
  const [done, setDone] = useState(null);
  const [customer, setCustomer] = useState('');
  const [discount, setDiscount] = useState('');
  const [saving, setSaving] = useState(false);

  const settings = useLiveQuery(
    () => db.shopSettings.get('profile'),
    []
  );

  const shopName = settings?.shopName || 'ShopKhata';

  const subtotal = sum(lines, l => l.n * l.price);
  const discountAmount = Number(discount) || 0;
  const payable = Math.max(0, subtotal - discountAmount);

  function add(e) {
    e.preventDefault();

    const d = new FormData(e.target);
    const productId = Number(d.get('id'));
    const quantity = Number(d.get('n'));

    const product = products.find(p => p.id === productId);

    if (!product) return;

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return window.alert('Enter a valid quantity.');
    }

    const existingQuantity =
      lines.find(l => l.id === product.id)?.n ?? 0;

    const newQuantity = existingQuantity + quantity;

    if (newQuantity > product.qty) {
      return window.alert(`Only ${product.qty} in stock.`);
    }

    setLines([
      ...lines.filter(l => l.id !== product.id),
      {
        id: product.id,
        name: product.name,
        price: Number(product.price),
        n: newQuantity
      }
    ]);

    e.target.reset();
  }

  function removeItem(id) {
    setLines(current => current.filter(item => item.id !== id));
  }

  async function save() {
    if (!lines.length || saving) return;

    if (
      !Number.isFinite(discountAmount) ||
      discountAmount < 0 ||
      discountAmount > subtotal
    ) {
      return window.alert(
        'Discount must be between ৳0 and the invoice subtotal.'
      );
    }

    try {
      setSaving(true);

      const invoice = await createInvoice(
        customer.trim(),
        user.username,
        lines,
        discountAmount
      );

      setDone(invoice);
      setLines([]);
      setCustomer('');
      setDiscount('');
    } catch (error) {
      console.error('Invoice creation failed:', error);
      window.alert(error.message || 'Unable to save invoice.');
    } finally {
      setSaving(false);
    }
  }

  function newInvoice() {
    setDone(null);
    setLines([]);
    setCustomer('');
    setDiscount('');
  }

  // Print only the thermal receipt.
  function printReceipt() {
    const root = document.documentElement;

    const cleanup = () => {
      root.classList.remove('printing-receipt');
    };

    root.classList.add('printing-receipt');

    window.addEventListener('afterprint', cleanup, {
      once: true
    });

    window.print();
  }

  // FINAL THERMAL RECEIPT
  if (done) {
    const receiptSubtotal = done.subtotal ??
      sum(done.items, item => item.total);

    const receiptDiscount = done.discount ?? 0;

    const receiptTotal = done.total ??
      receiptSubtotal - receiptDiscount;

    return (
      <div className="invoice-page">

        <div className="receipt-actions no-print">
          <div>
            <h2>Invoice saved successfully</h2>
            <p>Invoice #{done.id} is ready.</p>
          </div>

          <div className="receipt-buttons">
            <button
              className="primary"
              onClick={printReceipt}
            >
              Print / Save PDF
            </button>

            <button onClick={newInvoice}>
              New Invoice
            </button>
          </div>
        </div>

        <div className="thermal-receipt">

          <header className="receipt-header">
            <h1>{shopName}</h1>
            <p>SALES RECEIPT</p>
            <div className="receipt-divider">
              =================================
            </div>
          </header>

          <section className="receipt-info">
            <div>
              <span>Invoice No:</span>
              <strong>#{done.id}</strong>
            </div>

            <div>
              <span>Date:</span>
              <strong>
                {new Date(done.at).toLocaleDateString()}
              </strong>
            </div>

            <div>
              <span>Time:</span>
              <strong>
                {new Date(done.at).toLocaleTimeString()}
              </strong>
            </div>

            <div>
              <span>Customer:</span>
              <strong>{done.customer || 'Walk-in'}</strong>
            </div>

            <div>
              <span>Cashier:</span>
              <strong>{done.seller}</strong>
            </div>
          </section>

          <div className="receipt-divider">
            ---------------------------------
          </div>

          <table className="receipt-items">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>

            <tbody>
              {done.items.map((item, index) => (
                <tr key={`${item.id}-${index}`}>
                  <td>{item.name}</td>
                  <td>{item.n}</td>
                  <td>{taka(item.price)}</td>
                  <td>{taka(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="receipt-divider">
            ---------------------------------
          </div>

          <section className="receipt-summary">
            <div>
              <span>Subtotal</span>
              <strong>{taka(receiptSubtotal)}</strong>
            </div>

            <div className="discount-row">
              <span>Discount</span>
              <strong>- {taka(receiptDiscount)}</strong>
            </div>

            <div className="receipt-grand-total">
              <span>GRAND TOTAL</span>
              <strong>{taka(receiptTotal)}</strong>
            </div>
          </section>

          <div className="receipt-divider">
            =================================
          </div>

          <footer className="receipt-footer">
            <h3>Thank You!</h3>
            <p>Thank you for shopping with us.</p>
            <p>Please visit again.</p>
            <small>Powered by ShopKhata</small>
          </footer>

        </div>
      </div>
    );
  }

  // INVOICE CREATION SCREEN
  return (
    <div className="invoice-page">

      <div className="invoice-heading">
        <div>
          <span>POINT OF SALE</span>
          <h2>Create Invoice</h2>
          <p>Create a new customer sales invoice.</p>
        </div>

        <div className="invoice-shop-label">
          {shopName}
        </div>
      </div>

      <div className="invoice-layout">

        <section className="invoice-main-card">

          <h3>Add Products</h3>

          <form className="invoice-add-form" onSubmit={add}>
            <label>
              Select Product

              <select name="id" required defaultValue="">
                <option value="" disabled>
                  Choose a product
                </option>

                {products
                  .filter(p => p.qty > 0)
                  .map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} — Stock: {p.qty}
                    </option>
                  ))}
              </select>
            </label>

            <label>
              Quantity

              <input
                name="n"
                type="number"
                min="1"
                step="1"
                defaultValue="1"
                required
              />
            </label>

            <button type="submit" className="primary">
              + Add Item
            </button>
          </form>

          <div className="invoice-items-heading">
            <h3>Invoice Items</h3>
            <span>{lines.length} products</span>
          </div>

          <div className="invoice-table-wrapper">
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Qty</th>
                  <th>Total</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="invoice-empty">
                      No products added yet.
                    </td>
                  </tr>
                ) : (
                  lines.map(item => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>{taka(item.price)}</td>
                      <td>{item.n}</td>
                      <td>
                        {taka(item.price * item.n)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="remove-item"
                          onClick={() => removeItem(item.id)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <label className="customer-field">
            Customer Name (Optional)

            <input
              type="text"
              placeholder="Enter customer name"
              value={customer}
              onChange={e => setCustomer(e.target.value)}
              maxLength="100"
            />
          </label>

        </section>

        <aside className="invoice-summary-card">

          <h3>Order Summary</h3>

          <div className="summary-line">
            <span>Subtotal</span>
            <strong>{taka(subtotal)}</strong>
          </div>

          <div className="discount-input-group">
            <label htmlFor="invoice-discount">
              Discount Amount (৳)
            </label>

            <input
              id="invoice-discount"
              type="number"
              min="0"
              max={subtotal}
              step="0.01"
              value={discount}
              placeholder="0.00"
              onChange={e => setDiscount(e.target.value)}
            />

            <small>
              Enter a fixed discount amount in Taka.
            </small>
          </div>

          <div className="summary-line discount-summary">
            <span>Discount</span>
            <strong>- {taka(discountAmount)}</strong>
          </div>

          <div className="summary-grand-total">
            <span>Payable Amount</span>
            <strong>{taka(payable)}</strong>
          </div>

          <button
            type="button"
            className="primary save-invoice-button"
            disabled={
              !lines.length ||
              saving ||
              !Number.isFinite(discountAmount) ||
              discountAmount < 0 ||
              discountAmount > subtotal
            }
            onClick={save}
          >
            {saving ? 'Saving Invoice...' : 'Save Invoice'}
          </button>

          <p className="invoice-security-note">
            Stock and sales records will update automatically.
          </p>

        </aside>

      </div>
    </div>
  );
}
