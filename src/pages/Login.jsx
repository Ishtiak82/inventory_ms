import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { createUser, login } from '../services/authService';

export default function Login({ onLogin }) {
  const count = useLiveQuery(() => db.users.count());
  const [error, setError] = useState('');
  if (count === undefined) return null;
  const first = count === 0;

  async function submit(e) {
    e.preventDefault();
    const { username, password } = Object.fromEntries(new FormData(e.target));
    if (first) await createUser(username, password, 'owner');
    const user = await login(username, password);
    if (user) onLogin(user);
    else setError('Wrong username or password');
  }

  return (
    <form className="login" onSubmit={submit}>
      <h2>{first ? 'Create owner account' : 'Log in to Shop Khata'}</h2>
      <label>Username<input name="username" required /></label>
      <label>Password<input name="password" type="password" minLength="6" required /></label>
      <button className="primary">{first ? 'Create account' : 'Log in'}</button>
      <p className="low">{error}</p>
    </form>
  );
}
