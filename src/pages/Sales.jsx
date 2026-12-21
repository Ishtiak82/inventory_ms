
import SalesTable from '../components/SalesTable';

export default function Sales({ sales }) {
  return (
    <div className="sales-page">
      <div className="sales-header">
        <div>
          <h1>Sales Transactions</h1>
          <p>View and manage your recorded sales transactions.</p>
        </div>

        <div className="sales-count">
          <span>Total transactions</span>
          <strong>{sales.length}</strong>
        </div>
      </div>

      <section className="sales-table-panel">
        <div className="sales-panel-heading">
          <div>
            <h2>Transaction History</h2>
            <p>A complete record of your sales.</p>
          </div>
        </div>

        <SalesTable sales={sales} />
      </section>
    </div>
  );
}
