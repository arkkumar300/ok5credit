// stockOptions.js
export const units = [
  'Bags', 'Kg', 'Grams', 'Litres', 'ml', 'Bottles',
  'Packets', 'Boxes', 'Pieces', 'Tons', 'Nos', 'Metres',
];

export const reasons = [
  'Damaged', 'Expired', 'Returned to supplier',
  'Lost stock', 'Stock correction', 'Other',
];

export const sorts = [
  'Priority ↑', 'Priority ↓', 'Name A–Z', 'Name Z–A',
];

export const periods = [
  'All dates', 'This week', 'This month', 'Last 3 months', 'Custom',
];

export const movementTypes = [
  'All movements', 'Added', 'Debited', 'Sale',
  'Damaged', 'Returned to supplier', 'Customer return',
];

export const prices = {
  cost: 'Purchase price (₹)',
  price: 'Selling price (₹) *',
  mrp: 'MRP (₹) *',
  gst: 'GST (%)',
  cess: 'Cess (%)',
};

// API field mapping (Sequelize Item model fields)
export const apiPriceMap = {
  cost: 'purchase_price',
  price: 'price',
  mrp: 'mrp',
  gst: 'gstValue',
  cess: 'cess',
};

// Map sort labels → API query param
export const sortParam = (label) => {
  switch (label) {
    case 'Priority ↑': return 'priority_low_high';
    case 'Priority ↓': return 'priority_high_low';
    case 'Name A–Z': return 'name_az';
    case 'Name Z–A': return 'name_za';
    default: return 'priority_high_low';
  }
};

// Map UI state filter → API filter
export const stateParam = (state) => {
  switch (state) {
    case 'In stock': return 'in_stock';
    case 'Low stock': return 'low_stock';
    case 'Out of stock': return 'out_of_stock';
    default: return 'all';
  }
};

// Map period → API timeRange
export const periodParam = (period) => {
  switch (period) {
    case 'This week': return 'this_week';
    case 'This month': return 'this_month';
    case 'Last 3 months': return '3_months';
    case 'Custom': return 'custom';
    default: return 'all';
  }
};

// Map movement type → API actionType
export const movementParam = (kind) => {
  switch (kind) {
    case 'Added': return 'added';
    case 'Debited': return 'debited';
    case 'Sale': return 'DEBITED';
    case 'Damaged': return 'DAMAGED';
    case 'Returned to supplier': return 'RETURNED';
    case 'Customer return': return 'ADDED';
    default: return 'all';
  }
};

export function status(product) {
  if (product.qty === 0) return 'Out of stock';
  return product.qty <= product.low ? 'Low stock' : 'In stock';
}