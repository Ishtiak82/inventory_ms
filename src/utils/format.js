export const LOW = 5;
export const taka = n => '৳' + Number(n || 0).toLocaleString('en-IN');
export const sum = (list, fn) => list.reduce((total, x) => total + fn(x), 0);
export const isToday = time => new Date(time).toDateString() === new Date().toDateString();
