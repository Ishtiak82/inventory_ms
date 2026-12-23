


// src/db/db.js
import Dexie from 'dexie';

export const db = new Dexie('shopKhata');
db.version(1).stores({ products: '++id, name' });
db.version(2).stores({ products: '++id, name', sales: '++id, at' });
db.version(3).stores({ products: '++id, name', sales: '++id, at', users: '++id, &username', invoices: '++id, at' });


// src/db/db.js
db.version(4).stores({
  products: '++id, name, categoryId',
  sales: '++id, at',
  users: '++id, &username',
  invoices: '++id, at',
  categories: '++id, &name',
  auditLogs: '++id, at, entity, userId',
});

db.version(5).stores({
  products: '++id, name, categoryId',
  sales: '++id, at',
  users: '++id, &username',
  invoices: '++id, at',
  categories: '++id, &name',
  auditLogs: '++id, at, entity, userId',
  expenses: '++id, at, category',
});

// Version 6: persist user-created expense categories independently of expenses.
db.version(6).stores({
  products: '++id, name, categoryId',
  sales: '++id, at',
  users: '++id, &username',
  invoices: '++id, at',
  categories: '++id, &name',
  auditLogs: '++id, at, entity, userId',
  expenses: '++id, at, category',
  expenseCategories: '++id, &name',
});
// Version 7: store the shop profile.
db.version(7).stores({
  products: '++id, name, categoryId',
  sales: '++id, at',
  users: '++id, &username',
  invoices: '++id, at',
  categories: '++id, &name',
  auditLogs: '++id, at, entity, userId',
  expenses: '++id, at, category',
  expenseCategories: '++id, &name',
  shopSettings: '&key'
});