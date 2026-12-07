// Airtable field names vary from base to base, so look fields up by a list of
// likely names, ignoring case and spacing.
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

export function pick(fields = {}, names) {
  const map = {};
  for (const k of Object.keys(fields)) map[norm(k)] = fields[k];
  for (const n of names) {
    const v = map[norm(n)];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return undefined;
}

export const F = {
  name: ['Name', 'Title', 'Product', 'Product Name', 'Campaign', 'Campaign Name'],
  business: ['Business', 'Brand', 'Shop', 'Account'],
  amount: ['Amount', 'Total', 'Revenue', 'Sale Amount', 'Sales', 'Gross'],
  fees: ['Fees', 'Fee', 'Costs', 'Cost'],
  date: ['Date', 'Sale Date', 'Order Date', 'Created', 'Start', 'Start Date'],
  status: ['Status', 'Stage'],
  product: ['Product', 'Item', 'Product Name', 'Listing'],
  channel: ['Channel', 'Platform', 'Source'],
};

export function num(v) {
  if (Array.isArray(v)) v = v[0];
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const n = parseFloat(v.replace(/[$,]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export function text(v) {
  if (v === undefined || v === null) return '';
  if (Array.isArray(v)) return v.map(text).join(', ');
  if (typeof v === 'object') return v.name || v.email || v.url || v.filename || JSON.stringify(v);
  return String(v);
}

export const money = (n) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: n >= 1000 ? 0 : 2 });
