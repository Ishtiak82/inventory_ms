import { db } from '../db/db';

async function hash(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 200000 }, key, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}

export async function createUser(username, password, role) {
  const salt = crypto.randomUUID();
  await db.users.add({ username: username.trim().toLowerCase(), role, salt, hash: await hash(password, salt) });
}

export async function login(username, password) {
  const user = await db.users.where('username').equals(username.trim().toLowerCase()).first();
  return user && user.hash === await hash(password, user.salt) ? user : null;
}
