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

export function status(product) {
  if (product.qty === 0) return 'Out of stock';
  return product.qty <= product.low ? 'Low stock' : 'In stock';
}
