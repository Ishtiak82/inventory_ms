import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { createUser } from '../services/authService';

export default function Staff() {
  const users = useLiveQuery(() => db.users.toArray()) ?? [];
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    const { username, password } = Object.fromEntries(new FormData(form));
    try {
      await createUser(username, password, 'staff');
      form.reset();
      setMessage('Staff account added');
    } catch {
      setMessage('Could not add. The username may already exist.');
    }
  }

  return (
    <>
      <form onSubmit={submit}>
        <label>Username<input name="username" required /></label>
        <label>Password<input name="password" type="password" minLength="6" required /></label>
        <button className="primary">Add staff</button>
      </form>
      <p>{message}</p>
      <table><tbody>
        {users.map(u => (
          <tr key={u.id}><td>{u.username}</td><td>{u.role}</td>
            <td>{u.role === 'staff' && <button onClick={() => window.confirm(`Remove ${u.username}?`) && db.users.delete(u.id)}>Remove</button>}</td></tr>
        ))}
      </tbody></table>
    </>
  );
}
