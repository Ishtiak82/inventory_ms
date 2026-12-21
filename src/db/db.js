import Dexie from 'dexie';

export const db = new Dexie('shopKhata');
db.version(1).stores({ products: '++id, name' });
db.version(2).stores({ products: '++id, name', sales: '++id, at' });
db.version(3).stores({ products: '++id, name', sales: '++id, at', users: '++id, &username', invoices: '++id, at' });
