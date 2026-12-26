// stockBook.js
import { prices } from './stockOptions';
export const clean = x => String(x ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
export const dateKey = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
export const local = s => new Date(s + 'T12:00:00');
export const shift = days => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return dateKey(d);
};

export function range(period, from, to) {
  const now = new Date();
  if (period === 'Custom') return [from, to];
  const start =
    period === 'This week'
      ? shift(-((now.getDay() + 6) % 7))
      : period === 'This month'
      ? dateKey(new Date(now.getFullYear(), now.getMonth(), 1))
      : period === 'Last 3 months'
      ? dateKey(new Date(now.getFullYear(), now.getMonth() - 2, 1))
      : '0001-01-01';
  return [start, dateKey()];
}

export function check(ok, msg) {
  if (!ok) throw new Error(msg);
}

export function number(value, label, places = 3) {
  const s = String(value ?? '').trim();
  check(
    /^\d+(\.\d+)?$/.test(s) &&
      (s.split('.')[1] || '').length <= places &&
      +s <= 999999999,
    'Enter a valid ' + label + ' with up to ' + places + ' decimal places.'
  );
  return +s;
}

export function priceValue(k, v) {
  if (!String(v ?? '').trim() && !['mrp', 'price'].includes(k)) return null;
  const n = number(v, prices[k], 2);
  check(!['gst', 'cess'].includes(k) || n <= 100, 'Percentage cannot exceed 100.');
  return n;
}

export const round = n => Math.round(n * 1000) / 1000;

/* ------------------------------------------------------------------ */
/* API RESPONSE NORMALIZERS                                            */
/* ------------------------------------------------------------------ */

// Sequelize Item → UI product shape
export function normalizeItem(apiItem) {
  const quantity = Number(apiItem.quantity || 0);
  const threshold = Number(apiItem.low_stock_threshold || 5);

  return {
    id: apiItem.id,
    name: apiItem.itemName,
    sku: apiItem.sku || '',
    pack: apiItem.packagingSize || '',
    unit: apiItem.unitValue || 'Nos',
    category: apiItem.category || '',
    qty: quantity,
    low: threshold,
    priority: Number(apiItem.priorityNum || 500),
    cost: apiItem.purchase_price != null ? Number(apiItem.purchase_price) : null,
    price: apiItem.price != null ? Number(apiItem.price) : null,
    mrp: apiItem.mrp != null ? Number(apiItem.mrp) : null,
    gst: apiItem.gstValue != null ? Number(apiItem.gstValue) : null,
    cess: apiItem.cess != null ? Number(apiItem.cess) : null,
    description: apiItem.description || '',
    created: apiItem.createdAt ? dateKey(new Date(apiItem.createdAt)) : dateKey(),
    archived: apiItem.is_active === false,
    colorStripe: apiItem.color_stripe || 'green',
    stockStatus: apiItem.stock_status || 'in_stock',
    rows: [], // filled from ledger when opening details
  };
}

// StockLedger row → UI row shape
export function normalizeLedger(row) {
  return {
    id: row.id,
    date: dateKey(new Date(row.date || row.createdAt)),
    type: row.action,
    note: row.note || row.person_name || '',
    delta: Number(row.quantity_change || 0),
    balance: Number(row.balance_after || 0),
    unitPrice: null,
  };
}

// Calculate report summary from ledger rows (frontend copy of backend logic)
export function reportFromLedger(product, ledgerRows, kind = 'All movements') {
  const rows = ledgerRows.map(normalizeLedger).sort((a, b) => a.date.localeCompare(b.date));
  const opening = rows.length ? rows[0].balance - rows[0].delta : 0;
  const added = round(rows.reduce((s, r) => s + Math.max(0, r.delta), 0));
  const removed = round(rows.reduce((s, r) => s + Math.max(0, -r.delta), 0));
  const visible = rows.filter(
    r =>
      kind === 'All movements' ||
      r.type === kind.toUpperCase() ||
      (kind === 'Added' && r.delta > 0) ||
      (kind === 'Debited' && r.delta < 0)
  );

  return {
    opening,
    added,
    removed,
    closing: round(opening + added - removed),
    rows: visible,
    start: rows[0]?.date || dateKey(),
    end: rows[rows.length - 1]?.date || dateKey(),
    kind,
  };
}