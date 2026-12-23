
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';

const PAGE_SIZE = 20;

const fmt = ts => new Date(ts).toLocaleString();

function Changes({ changed, after }) {
  if (changed && Object.keys(changed).length) {
    return Object.entries(changed).map(([k, v]) => (
      <div key={k}>
        <b>{k}</b>: {String(v.from ?? '∅')} → {String(v.to ?? '∅')}
      </div>
    ));
  }

  if (after) {
    return (
      <pre style={{ margin: 0, fontSize: 12 }}>
        {JSON.stringify(after)}
      </pre>
    );
  }

  return <span>—</span>;
}

export default function AuditLog() {
  const [entity, setEntity] = useState('');
  const [user, setUser] = useState('');
  const [page, setPage] = useState(0);

  const logs = useLiveQuery(
    () => db.auditLogs.orderBy('at').reverse().toArray(),
    []
  ) ?? [];

  // Reset to the first page whenever a filter changes.
  useEffect(() => {
    setPage(0);
  }, [entity, user]);

  const shown = logs.filter(l =>
    (!entity || l.entity === entity) &&
    (!user || l.userName === user)
  );

  const users = [...new Set(
    logs.map(l => l.userName).filter(Boolean)
  )];

  const totalPages = Math.ceil(shown.length / PAGE_SIZE);
  const startIndex = page * PAGE_SIZE;
  const paginatedLogs = shown.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const hasPrevious = page > 0;
  const hasNext = startIndex + PAGE_SIZE < shown.length;

  return (
    <div>
      <h2>Audit Log</h2>

      <select
        value={entity}
        onChange={e => setEntity(e.target.value)}
      >
        <option value="">All entities</option>
        <option value="product">Product</option>
        <option value="category">Category</option>
        <option value="sale">Sale</option>
        <option value="expense">Expense</option>
      </select>

      <select
        value={user}
        onChange={e => setUser(e.target.value)}
      >
        <option value="">All users</option>
        {users.map(u => (
          <option key={u} value={u}>{u}</option>
        ))}
      </select>

      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Role</th>
              <th>Entity</th>
              <th>Action</th>
              <th>Changes</th>
            </tr>
          </thead>

          <tbody>
            {paginatedLogs.map(l => (
              <tr key={l.id}>
                <td>{fmt(l.at)}</td>
                <td>{l.userName}</td>
                <td>{l.role}</td>
                <td>{l.entity}#{l.entityId}</td>
                <td>{l.action}</td>
                <td>
                  <Changes changed={l.changed} after={l.after} />
                </td>
              </tr>
            ))}

            {paginatedLogs.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center' }}>
                  No audit logs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginTop: 16,
          flexWrap: 'wrap'
        }}
      >
        <span>
          {shown.length === 0
            ? 'Showing 0 entries'
            : `Showing ${startIndex + 1}–${Math.min(
                startIndex + PAGE_SIZE,
                shown.length
              )} of ${shown.length} entries`}
        </span>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={!hasPrevious}
          >
            Previous 20
          </button>

          <span style={{ alignSelf: 'center' }}>
            Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
          </span>

          <button
            type="button"
            onClick={() => setPage(p => p + 1)}
            disabled={!hasNext}
          >
            Next 20
          </button>
        </div>
      </div>
    </div>
  );
}
