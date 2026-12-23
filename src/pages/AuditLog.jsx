
import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import '../styles/AuditLog.css';

const PAGE_SIZE = 20;

const money = value =>
  `৳${Number(value || 0).toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const formatDate = timestamp => {
  if (!timestamp) return 'Unknown date';

  return new Date(timestamp).toLocaleString('en-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

const titleCase = value =>
  String(value || '')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase());

const formatValue = value => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const actionInfo = action => {
  const actions = {
    create: { label: 'Created', icon: '＋', className: 'created' },
    update: { label: 'Updated', icon: '✎', className: 'updated' },
    delete: { label: 'Deleted', icon: '×', className: 'deleted' },
    stock_add: { label: 'Stock Added', icon: '＋', className: 'stock' },
    stock_remove: { label: 'Stock Removed', icon: '−', className: 'stock' }
  };

  return actions[action] || {
    label: titleCase(action),
    icon: '•',
    className: 'default'
  };
};

const entityLabel = entity => {
  const labels = {
    product: 'Product',
    category: 'Category',
    sale: 'Sale',
    expense: 'Expense',
    user: 'User'
  };

  return labels[entity] || titleCase(entity);
};

function ChangeList({ changed }) {
  if (!changed || !Object.keys(changed).length) return null;

  return (
    <div className="audit-changes">
      {Object.entries(changed).map(([key, value]) => (
        <div className="audit-change-row" key={key}>
          <span className="audit-change-label">{titleCase(key)}</span>
          <div className="audit-change-values">
            <span className="audit-old-value">
              {formatValue(value?.from)}
            </span>
            <span className="audit-change-arrow">→</span>
            <span className="audit-new-value">
              {formatValue(value?.to)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function RecordDetails({ log }) {
  const data = log.after;

  if (!data || typeof data !== 'object') {
    return (
      <div className="audit-empty-details">
        No additional record details available.
      </div>
    );
  }

  if (log.entity === 'sale') {
    return (
      <div className="audit-record-details">
        <div className="audit-detail-grid">
          <div>
            <span>Invoice number</span>
            <strong>#{data.invoiceId ?? log.entityId}</strong>
          </div>
          <div>
            <span>Customer</span>
            <strong>{data.customer || 'Walk-in'}</strong>
          </div>
          <div>
            <span>Seller</span>
            <strong>{data.seller || '—'}</strong>
          </div>
          <div>
            <span>Subtotal</span>
            <strong>{money(data.subtotal)}</strong>
          </div>
          <div>
            <span>Discount</span>
            <strong>{money(data.discount)}</strong>
          </div>
          <div>
            <span>Grand total</span>
            <strong className="audit-total">{money(data.total)}</strong>
          </div>
        </div>

        {Array.isArray(data.items) && data.items.length > 0 && (
          <div className="audit-items-wrapper">
            <h4>Items sold</h4>
            <div className="audit-items-scroll">
              <table className="audit-items-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Quantity</th>
                    <th>Discount</th>
                    <th>Net total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item, index) => (
                    <tr key={`${item.id ?? item.name}-${index}`}>
                      <td>{item.name || 'Unknown product'}</td>
                      <td>{money(item.price)}</td>
                      <td>{item.n ?? 0}</td>
                      <td>{money(item.discount)}</td>
                      <td>{money(item.netTotal ?? item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (log.entity === 'expense') {
    return (
      <div className="audit-detail-grid">
        <div>
          <span>Category</span>
          <strong>{data.category || '—'}</strong>
        </div>
        <div>
          <span>Amount</span>
          <strong className="audit-total">{money(data.amount)}</strong>
        </div>
        <div>
          <span>Note</span>
          <strong>{data.note || 'No note'}</strong>
        </div>
        {data.at && (
          <div>
            <span>Expense date</span>
            <strong>{formatDate(data.at)}</strong>
          </div>
        )}
      </div>
    );
  }

  const excluded = ['id', 'createdAt', 'updatedAt'];

  return (
    <div className="audit-detail-grid">
      {Object.entries(data)
        .filter(([key]) => !excluded.includes(key))
        .map(([key, value]) => (
          <div key={key}>
            <span>{titleCase(key)}</span>
            <strong>{formatValue(value)}</strong>
          </div>
        ))}
    </div>
  );
}

function ActivitySummary({ log }) {
  const action = log.action;
  const data = log.after || {};
  const changes = log.changed || {};

  if (action === 'create') {
    if (log.entity === 'sale') {
      return (
        <>
          <strong>Sale recorded</strong>
          <span>
            Invoice #{data.invoiceId ?? log.entityId} ·{' '}
            {data.customer || 'Walk-in'} · {money(data.total)}
          </span>
        </>
      );
    }

    if (log.entity === 'expense') {
      return (
        <>
          <strong>Expense recorded</strong>
          <span>
            {data.category || 'Expense'} · {money(data.amount)}
          </span>
        </>
      );
    }

    return (
      <>
        <strong>{entityLabel(log.entity)} created</strong>
        <span>{data.name || data.sku || `Record #${log.entityId}`}</span>
      </>
    );
  }

  if (action === 'update' || action === 'stock_add' || action === 'stock_remove') {
    const changeKeys = Object.keys(changes);

    return (
      <>
        <strong>{actionInfo(action).label}</strong>
        <span>
          {changeKeys.length
            ? changeKeys.map(titleCase).join(', ')
            : `${entityLabel(log.entity)} #${log.entityId}`}
        </span>
      </>
    );
  }

  if (action === 'delete') {
    return (
      <>
        <strong>{entityLabel(log.entity)} deleted</strong>
        <span>{data.name || `Record #${log.entityId}`}</span>
      </>
    );
  }

  return (
    <>
      <strong>{titleCase(action)}</strong>
      <span>{entityLabel(log.entity)} #{log.entityId}</span>
    </>
  );
}

export default function AuditLog() {
  const [entity, setEntity] = useState('');
  const [user, setUser] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);

  const logs = useLiveQuery(
    () => db.auditLogs.orderBy('at').reverse().toArray(),
    []
  ) ?? [];

  useEffect(() => {
    setPage(0);
  }, [entity, user, search]);

  const users = useMemo(
    () => [...new Set(logs.map(log => log.userName).filter(Boolean))],
    [logs]
  );

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();

    return logs.filter(log => {
      const matchesEntity = !entity || log.entity === entity;
      const matchesUser = !user || log.userName === user;

      const searchableText = [
        log.userName,
        log.role,
        log.entity,
        log.entityId,
        log.action,
        JSON.stringify(log.changed || {}),
        JSON.stringify(log.after || {})
      ].join(' ').toLowerCase();

      const matchesSearch = !term || searchableText.includes(term);

      return matchesEntity && matchesUser && matchesSearch;
    });
  }, [logs, entity, user, search]);

  const totalPages = Math.ceil(shown.length / PAGE_SIZE);
  const startIndex = page * PAGE_SIZE;

  const paginatedLogs = shown.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const hasPrevious = page > 0;
  const hasNext = page + 1 < totalPages;

  return (
    <section className="audit-page">
      <div className="audit-header">
        <div>
          <h2>Audit Log</h2>
          <p>Track activities and changes made across your store.</p>
        </div>

        <div className="audit-count-card">
          <span>Total activities</span>
          <strong>{logs.length}</strong>
        </div>
      </div>

      <div className="audit-toolbar">
        <div className="audit-search">
          <span className="audit-search-icon">⌕</span>
          <input
            type="search"
            placeholder="Search activities, products, users..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </div>

        <select
          value={entity}
          onChange={event => setEntity(event.target.value)}
          aria-label="Filter by entity"
        >
          <option value="">All entities</option>
          <option value="product">Products</option>
          <option value="category">Categories</option>
          <option value="sale">Sales</option>
          <option value="expense">Expenses</option>
          <option value="user">Users</option>
        </select>

        <select
          value={user}
          onChange={event => setUser(event.target.value)}
          aria-label="Filter by user"
        >
          <option value="">All users</option>
          {users.map(name => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>

        {(entity || user || search) && (
          <button
            type="button"
            className="audit-clear-btn"
            onClick={() => {
              setEntity('');
              setUser('');
              setSearch('');
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="audit-table-card">
        <div className="audit-table-heading">
          <div>
            <h3>Activity history</h3>
            <p>Detailed record of store operations</p>
          </div>
          <span className="audit-result-count">
            {shown.length} {shown.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        <div className="audit-table-scroll">
          <table className="audit-table">
            <thead>
              <tr>
                <th>Date & time</th>
                <th>User</th>
                <th>Entity</th>
                <th>Action</th>
                <th>Activity details</th>
                <th>More</th>
              </tr>
            </thead>

            <tbody>
              {paginatedLogs.map(log => {
                const action = actionInfo(log.action);

                return (
                  <tr key={log.id}>
                    <td>
                      <div className="audit-date">
                        <strong>
                          {formatDate(log.at).split(' at ')[0]}
                        </strong>
                        <span>
                          {new Date(log.at).toLocaleTimeString('en-BD', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          })}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div className="audit-user">
                        <div className="audit-avatar">
                          {(log.userName || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{log.userName || 'Unknown'}</strong>
                          <span>{titleCase(log.role || 'user')}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="audit-entity">
                        <strong>{entityLabel(log.entity)}</strong>
                        <span>#{log.entityId ?? '—'}</span>
                      </div>
                    </td>

                    <td>
                      <span className={`audit-action ${action.className}`}>
                        <span>{action.icon}</span>
                        {action.label}
                      </span>
                    </td>

                    <td>
                      <div className="audit-summary">
                        <ActivitySummary log={log} />
                      </div>
                    </td>

                    <td>
                      <details className="audit-expand">
                        <summary>View details</summary>

                        <div className="audit-expanded-content">
                          {log.changed && Object.keys(log.changed).length > 0 && (
                            <>
                              <h4>Changes made</h4>
                              <ChangeList changed={log.changed} />
                            </>
                          )}

                          {log.after && (
                            <>
                              <h4>Record information</h4>
                              <RecordDetails log={log} />
                            </>
                          )}

                          {!log.changed && !log.after && (
                            <p className="audit-empty-details">
                              No additional details recorded.
                            </p>
                          )}
                        </div>
                      </details>
                    </td>
                  </tr>
                );
              })}

              {paginatedLogs.length === 0 && (
                <tr>
                  <td colSpan="6">
                    <div className="audit-no-results">
                      <span>⌕</span>
                      <strong>No activities found</strong>
                      <p>Try changing your search or filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="audit-pagination">
          <span>
            {shown.length === 0
              ? 'Showing 0 records'
              : `Showing ${startIndex + 1}–${Math.min(
                  startIndex + PAGE_SIZE,
                  shown.length
                )} of ${shown.length} records`}
          </span>

          <div className="audit-pagination-controls">
            <button
              type="button"
              onClick={() => setPage(current => Math.max(0, current - 1))}
              disabled={!hasPrevious}
            >
              ← Previous
            </button>

            <span>
              Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setPage(current => current + 1)}
              disabled={!hasNext}
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
