import AsyncStorage from '@react-native-async-storage/async-storage';

// Available product units
export const units = [
  'Pcs',
  'Kg',
  'Bags',
  'Ltr',
  'Box',
  'Nos',
  'Grams',
  'Meter',
];

// Initial dummy inventory data
export const dummyItems = [
  {
    id: '1',
    name: 'Aqua Feed 25kg',
    sku: 'INV-001',
    category: 'Aqua Feed',
    unit: 'Bags',
    quantity: 24,
    purchasePrice: 1200,
    sellingPrice: 1450,
    minStock: 5,
    supplier: 'Demo Supplier',
    description: '25 kg feed bag',
  },
  {
    id: '2',
    name: 'Water Test Kit',
    sku: 'INV-002',
    category: 'Equipment',
    unit: 'Pcs',
    quantity: 3,
    purchasePrice: 600,
    sellingPrice: 950,
    minStock: 5,
    supplier: 'Demo Supplier',
    description: 'Water quality testing',
  },
  {
    id: '3',
    name: 'Mineral Mix',
    sku: 'INV-003',
    category: 'Supplements',
    unit: 'Kg',
    quantity: 0,
    purchasePrice: 300,
    sellingPrice: 450,
    minStock: 5,
    supplier: '',
    description: '',
  },
];

// Separate inventory storage for each user
const key = (userId) => `@ok5_inventory_v1:${userId}`;

// ==========================================
// LOAD INVENTORY
// ==========================================

export async function loadInventory(userId) {
  const raw = await AsyncStorage.getItem(key(userId));

  // First-time user: load dummy data
  if (raw === null) {
    const seed = dummyItems.map((item) => ({
      ...item,
    }));

    await saveInventory(userId, seed);

    return seed;
  }

  const data = JSON.parse(raw);

  if (!Array.isArray(data)) {
    throw new Error('Invalid inventory data');
  }

  return data;
}

// ==========================================
// SAVE INVENTORY
// ==========================================

export async function saveInventory(userId, items) {
  await AsyncStorage.setItem(
    key(userId),
    JSON.stringify(items)
  );
}

// ==========================================
// STOCK STATUS
// ==========================================

export function stockStatus(item) {
  if (item.quantity === 0) {
    return 'Out of stock';
  }

  if (item.quantity <= item.minStock) {
    return 'Low stock';
  }

  return 'In stock';
}

// ==========================================
// ADD / EDIT FORM INITIAL VALUES
// ==========================================

export function emptyForm(item) {
  return {
    name: item?.name ?? '',
    sku: item?.sku ?? '',
    category: item?.category ?? '',
    unit: item?.unit ?? 'Pcs',
    quantity: String(item?.quantity ?? ''),
    purchasePrice: String(item?.purchasePrice ?? ''),
    price: String(item?.price ?? ''),
    cess: String(item?.cess ?? ''),
    gstValue: String(item?.gstValue ?? ''),
    minStock: String(item?.minStock ?? 5),
    low_stock_threshold: item?.low_stock_threshold ?? '',
    description: item?.description ?? '',
  };
}

// ==========================================
// INVENTORY FORM VALIDATION
// ==========================================

export function validateInventory(
  form,
  items,
  editingId
) {
  const result = { ...form };

  // Remove unnecessary spaces
  for (const field of [
    'name',
    'sku',
    'category',
    'supplier',
    'description',
  ]) {
    result[field] = form[field].trim();
  }

  // Convert SKU to uppercase
  result.sku = result.sku.toUpperCase();

  // Required field validation
  if (
    !result.name ||
    !result.sku ||
    !result.category
  ) {
    throw new Error(
      'Enter product name, SKU and category.'
    );
  }

  // Prevent duplicate SKU
  const duplicateSku = items.some(
    (item) =>
      item.id !== editingId &&
      item.sku.toUpperCase() === result.sku
  );

  if (duplicateSku) {
    throw new Error(
      'This SKU already exists. Use a unique SKU.'
    );
  }

  // Validate numeric fields
  for (const field of [
    'quantity',
    'purchasePrice',
    'sellingPrice',
    'minStock',
  ]) {
    const value = form[field].trim();

    if (
      !/^\d+(\.\d{1,2})?$/.test(value) ||
      Number(value) > 999999999
    ) {
      throw new Error(
        'Enter valid non-negative numbers (up to 2 decimal places) for stock, prices and minimum stock.'
      );
    }

    result[field] = Number(value);
  }

  // Whole numbers required for count-based units
  if (
    ['Pcs', 'Bags', 'Box', 'Nos'].includes(form.unit) &&
    (
      !Number.isInteger(result.quantity) ||
      !Number.isInteger(result.minStock)
    )
  ) {
    throw new Error(
      'Stock and minimum stock must be whole numbers for this unit.'
    );
  }

  return result;
}