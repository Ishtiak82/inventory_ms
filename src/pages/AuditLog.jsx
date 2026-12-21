// src/pages/AuditLog.jsx
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';

const fmt = ts => new Date(ts).toLocaleString();

function Changes({ changed, after }) {
  if (changed && Object.keys(changed).length) {
    return Object.entries(changed).map(([k, v]) => (
      <div key={k}><b>{k}</b>: {String(v.from ?? '∅')} → {String(v.to ?? '∅')}</div>
    ));
  }
  if (after) return <pre style={{ margin: 0, fontSize: 12 }}>{JSON.stringify(after)}</pre>;
  return <span>—</span>;
}

export default function AuditLog() {
  const [entity, setEntity] = useState('');
  const [user, setUser] = useState('');
  const logs = useLiveQuery(
    () => db.auditLogs.orderBy('at').reverse().toArray(), []
  ) ?? [];

  const shown = logs.filter(l =>
    (!entity || l.entity === entity) &&
    (!user || l.userName === user)
  );
  const users = [...new Set(logs.map(l => l.userName))];

  return (
    <div>
      <h2>Audit Log</h2>
      <select value={entity} onChange={e => setEntity(e.target.value)}>
        <option value="">All entities</option>
        <option value="product">Product</option>
        <option value="category">Category</option>
        <option value="sale">Sale</option>
        <option value="expense">Expense</option>
      </select>
      <select value={user} onChange={e => setUser(e.target.value)}>
        <option value="">All users</option>
        {users.map(u => <option key={u} value={u}>{u}</option>)}
      </select>
      <div className="scroll"><table>
        <thead>
          <tr>
            <th>Time</th><th>User</th><th>Role</th>
            <th>Entity</th><th>Action</th><th>Changes</th>
          </tr>
        </thead>
        <tbody>
          {shown.map(l => (
            <tr key={l.id}>
              <td>{fmt(l.at)}</td>
              <td>{l.userName}</td>
              <td>{l.role}</td>
              <td>{l.entity}#{l.entityId}</td>
              <td>{l.action}</td>
              <td><Changes changed={l.changed} after={l.after} /></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}