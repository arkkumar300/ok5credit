import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, ScrollView, Modal, KeyboardAvoidingView, Platform, StatusBar, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Package, Plus, Search, Pencil, Trash2, X, Eye, Home, Award, UserPlus, MoreHorizontal, AlertTriangle, ArrowLeft } from 'lucide-react-native';
import { AuthContext } from './components/AuthContext';
import { units, emptyForm, validateInventory } from '../lib/inventoryStorage';
import ApiService from './components/ApiServices';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

const C = { green: '#0A4D3C', green2: '#1B6B50', bg: '#F8FAFC', white: '#FFFFFF', text: '#0F172A', muted: '#64748B', border: '#E2E8F0', pale: '#EAF3EF', amber: '#B45309', red: '#B91C1C' };
const filters = ['All items', 'In stock', 'Low stock', 'Out of stock'];
const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const statusColors = { 'In stock': [C.green, '#E6F3EC'], 'Low stock': [C.amber, '#FFF4DD'], 'Out of stock': [C.red, '#FEECEC'] };

function stockStatus(item) {
  const quantity = Number(item?.quantity ?? 0);
  const threshold = Number(item?.minStock ?? item?.low_stock_threshold ?? 5);
  if (quantity <= 0) return 'Out of stock';
  if (quantity <= threshold) return 'Low stock';
  return 'In stock';
}

function mapItemFromApi(row) {
  console.log("row::",row)
  return {
    id: row.id,
    name: row.itemName ?? '',
    sku: row.sku ?? '',
    category: row.category ?? '',
    unit: row.unitValue ?? 'pcs',
    quantity: Number(row.quantity ?? 0),
    minStock: Number(row.low_stock_threshold ?? 5),
    purchasePrice: Number(row.purchase_price ?? 0),
    sellingPrice: Number(row.price ?? 0),
    cess: Number(row.cess ?? 0),
    gstValue: Number(row.gstValue ?? 0),
    description: row.description ?? '',
    isActive: row.is_active !== false,
  };
}

// Frontend form values -> payload for POST create
function buildCreatePayload(userId, values) {
  return {
    userId,
    itemName: values.name,
    sku: values.sku || undefined,
    category: values.category || undefined,
    quantity: Number(values.quantity) || 0,
    price: Number(values.sellingPrice) || 0,
    description: values.description || undefined,
    cess: values.cess !== undefined && values.cess !== '' ? Number(values.cess) : undefined,
    unitValue: values.unit || undefined,
    gstValue: values.gstValue !== undefined && values.gstValue !== '' ? Number(values.gstValue) : undefined,
    // Note: backend POST route ignores these two; we set them via PUT below.
    purchase_price: Number(values.purchasePrice) || 0,
    low_stock_threshold: Number(values.minStock) || 5,
  };
}

// Frontend form values -> payload for PUT update (quantity excluded by route)
function buildUpdatePayload(userId, values) {
  return {
    userId,
    itemName: values.name,
    sku: values.sku || undefined,
    category: values.category || undefined,
    price: Number(values.sellingPrice) || 0,
    purchase_price: Number(values.purchasePrice) || 0,
    low_stock_threshold: Number(values.minStock) || 5,
    description: values.description || undefined,
    cess: values.cess !== undefined && values.cess !== '' ? Number(values.cess) : undefined,
    unitValue: values.unit || undefined,
    gstValue: values.gstValue !== undefined && values.gstValue !== '' ? Number(values.gstValue) : undefined,
  };
}

async function fetchInventory(userId) {

  const data = await ApiService.get(`/item/${userId}`);
  return (data.data.items || []).map(mapItemFromApi);
}

async function createItem(userId, values) {
  const rrr = buildCreatePayload(userId, values);
  console.log("rrr::", rrr);
  // 1) Create (backend POST ignores purchase_price / low_stock_threshold)
  const created = await ApiService.post('/item',
    buildCreatePayload(userId, values),
  );
  let item = created.item;

  // 2) Patch the two fields the POST route doesn't accept, via PUT
  const needsPatch =
    Number(item.purchase_price ?? 0) !== Number(values.purchasePrice || 0) ||
    Number(item.low_stock_threshold ?? 5) !== Number(values.minStock || 5);

  if (needsPatch) {
    const patched = await ApiService.put(`/item/${item.id}`,
      {
        userId,
        purchase_price: Number(values.purchasePrice) || 0,
        low_stock_threshold: Number(values.minStock) || 5,
      },
    );
    item = patched.item || item;
  }
  return mapItemFromApi(item);
}

async function updateItem(userId, id, values, originalItem) {
  // 1) Update metadata + prices (PUT strips quantity)
  const updated = await ApiService.put(`/item/${id}`,
    buildUpdatePayload(userId, values),
  );
  let item = updated.item;

  // 2) Adjust stock delta via PATCH /:id/stock if quantity changed
  const oldQty = Number(originalItem?.quantity ?? 0);
  const newQty = Number(values.quantity ?? 0);
  const delta = newQty - oldQty;

  if (Number.isFinite(delta) && Math.abs(delta) > 1e-9) {
    const operation = delta > 0 ? 'add' : 'remove';
    const amount = Math.abs(delta);
    const stockRes = await ApiService.patch(`/item/${id}/stock`,
      { userId, quantity: amount, operation },
    );
    item = stockRes.item || item;
  }
  return mapItemFromApi(item);
}

async function deleteItem(userId, id) {
  await ApiService.delete(`/item/${id}/${userId}`);
}

/* ---------------- UI components ---------------- */

function Field({ label, value, onChangeText, placeholder, numeric, multiline, maxLength = 100 }) {
  return <View style={s.field}>
    <Text style={s.label}>{label}</Text>
    <TextInput style={[s.input, multiline && s.multiline]} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#94A3B8" keyboardType={numeric ? 'decimal-pad' : 'default'} multiline={multiline} maxLength={maxLength} />
  </View>;
}

function BottomNav({ user, isSubscribed }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabs = [{ label: 'Home', Icon: Home, path: 'dashboard' }, ...(user?.role !== 'employee' ? [{ label: isSubscribed ? 'Employees' : 'My Plan', Icon: isSubscribed ? UserPlus : Award, path: isSubscribed ? '/subscription-members' : '/my-plan' }] : []), { label: 'Inventory', Icon: Package, path: '/inventory' }, { label: 'More', Icon: MoreHorizontal, path: '/more' }];
  return <View style={[s.nav, { paddingBottom: Math.max(insets.bottom, 10) }]}>
    {tabs.map(({ label, Icon, path }) => <TouchableOpacity key={label} style={s.navItem} accessibilityRole="tab" accessibilityState={{ selected: label === 'Inventory' }} onPress={() => { if (label !== 'Inventory') router.navigate(path); }}>
      <View style={[s.navIcon, label === 'Inventory' && { backgroundColor: C.green }]}><Icon size={18} color={label === 'Inventory' ? C.white : C.muted} /></View>
      <Text style={[s.navText, label === 'Inventory' && { color: C.green, fontWeight: '700' }]}>{label}</Text>
    </TouchableOpacity>)}
  </View>;
}

export default function Inventory() {
  const { user, isSubscribed } = useContext(AuthContext);
  const router = useRouter();
  if (user?.id == null) return <SafeAreaView style={s.center}><Text style={s.muted}>Sign in to access inventory.</Text><TouchableOpacity style={s.primary} onPress={() => router.replace('/login')}><Text style={s.primaryText}>Go to login</Text></TouchableOpacity></SafeAreaView>;
  return <InventoryContent key={String(user.id)} user={user} isSubscribed={isSubscribed} />;
}

function InventoryContent({ user, isSubscribed }) {
  const { top: topInset } = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All items');
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true); setLoadError('');
    fetchInventory(user.id)
      .then((data) => { if (active) setItems(data); })
      .catch((err) => { if (active) setLoadError(err.message || 'Unable to load inventory. Please retry.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.id, retry]);

  const stats = useMemo(() => ({
    value: items.reduce((sum, item) => sum + item.quantity * item.purchasePrice, 0),
    low: items.filter((item) => stockStatus(item) === 'Low stock').length,
    out: items.filter((item) => stockStatus(item) === 'Out of stock').length,
  }), [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => (filter === 'All items' || stockStatus(item) === filter) && [item.name, item.sku, item.category].some((value) => String(value || '').toLowerCase().includes(q)));
  }, [items, search, filter]);

  const open = (type, item = null) => { setSelected(item); setError(''); setForm(emptyForm(item)); setModal(type); };
  const close = () => { if (!lock.current) { setModal(null); setError(''); } };
  const change = (field) => (value) => setForm((prev) => ({ ...prev, [field]: value }));

  async function commit(remove = false) {
    if (lock.current) return;
    lock.current = true; setSaving(true); setError('');
    try {
      if (remove) {
        await deleteItem(user.id, selected.id);
        setItems((prev) => prev.filter((item) => item.id !== selected.id));
      } else {
        const values = validateInventory(form, items, selected?.id);
        if (selected) {
          const updated = await updateItem(user.id, selected.id, values, selected);
          setItems((prev) => prev.map((item) => item.id === selected.id ? updated : item));
        } else {
          const created = await createItem(user.id, values);
          setItems((prev) => [created, ...prev]);
        }
        setSearch(''); setFilter('All items');
      }
      setModal(null); setSelected(null);
    } catch (err) {
      setError(err.message || 'Unable to save. Please try again.');
    } finally {
      lock.current = false; setSaving(false);
    }
  }

  const renderItem = ({ item }) => {
    const status = stockStatus(item);
    const [color, backgroundColor] = statusColors[status];
    return <View style={s.card}>
      <TouchableOpacity style={s.row} onPress={() => open('view', item)} accessibilityRole="button" accessibilityLabel={`View ${item.name}`}>
        <View style={s.productIcon}><Package size={23} color={C.green} /></View>
        <View style={s.flex}><Text style={s.productName} numberOfLines={2}>{item.name}</Text><Text style={s.muted} numberOfLines={1}>{item.sku} · {item.category}</Text></View>
        <View style={[s.badge, { backgroundColor }]}><Text style={{ color, fontSize: 10, fontWeight: '700' }}>{status}</Text></View>
      </TouchableOpacity>
      <View style={s.line} />
      <View style={s.row}>
        <View style={s.flex}><Text style={s.muted}>Available stock</Text><Text style={s.value}>{item.quantity} {item.unit}</Text></View>
        <View style={s.flex}><Text style={s.muted}>Selling price</Text><Text style={s.value}>{money(item.sellingPrice)}</Text></View>
        <TouchableOpacity style={s.iconButton} onPress={() => open('view', item)} accessibilityLabel={`View ${item.name}`}><Eye size={17} color={C.green} /></TouchableOpacity>
        <TouchableOpacity style={s.iconButton} onPress={() => open('edit', item)} accessibilityLabel={`Edit ${item.name}`}><Pencil size={17} color={C.green} /></TouchableOpacity>
        <TouchableOpacity style={[s.iconButton, { backgroundColor: '#FEECEC' }]} onPress={() => open('delete', item)} accessibilityLabel={`Delete ${item.name}`}><Trash2 size={17} color={C.red} /></TouchableOpacity>
      </View>
    </View>;
  };

  const header = <>
    <LinearGradient colors={[C.green, C.green2]} style={s.summary}>
      <Text style={s.lightText}>TOTAL STOCK VALUE</Text><Text style={s.total}>{money(stats.value)}</Text><Text style={s.lightText}>Based on purchase price</Text>
    </LinearGradient>
    <View style={s.stats}>
      {[['Products', items.length, Package, C.green], ['Low stock', stats.low, AlertTriangle, C.amber], ['Out of stock', stats.out, Package, C.red]].map(([label, count, Icon, color]) => <TouchableOpacity key={label} style={s.stat} onPress={() => setFilter(label === 'Products' ? 'All items' : label)}><Icon size={20} color={color} /><Text style={[s.statNumber, { color }]}>{count}</Text><Text style={s.muted}>{label}</Text></TouchableOpacity>)}
    </View>
    <View style={s.search}><Search size={19} color={C.muted} /><TextInput style={s.searchInput} value={search} onChangeText={setSearch} placeholder="Search products, SKU..." placeholderTextColor="#94A3B8" />{search !== '' && <TouchableOpacity onPress={() => setSearch('')} accessibilityLabel="Clear search"><X size={19} color={C.muted} /></TouchableOpacity>}</View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>{filters.map((label) => <TouchableOpacity key={label} style={[s.chip, filter === label && s.chipActive]} onPress={() => setFilter(label)}><Text style={[s.chipText, filter === label && s.primaryText]}>{label}</Text></TouchableOpacity>)}</ScrollView>
    <View style={[s.row, { marginVertical: 14 }]}><Text style={s.sectionTitle}>Products</Text><View style={s.flex} /><Text style={s.muted}>{filtered.length} items</Text></View>
  </>;

  return <SafeAreaView style={s.container} edges={['left', 'right']}>
    <StatusBar barStyle="light-content" backgroundColor={C.green} />
    <LinearGradient colors={[C.green, C.green2]} style={[s.header, { paddingTop: 16 + topInset }]}><View style={s.flex}><Text style={[s.title, { color: C.white }]}>Inventory</Text><Text style={s.lightText}>Manage your products and stock</Text></View><View style={[s.productIcon, { backgroundColor: C.green2 }]}><Package size={25} color={C.white} /></View></LinearGradient>
    {loading ? <View style={s.center}><ActivityIndicator color={C.green} size="large" /></View> : loadError ? <View style={s.center}><Text style={s.error}>{loadError}</Text><TouchableOpacity style={s.primary} onPress={() => setRetry((n) => n + 1)}><Text style={s.primaryText}>Retry</Text></TouchableOpacity></View> : <>
      <FlatList style={s.flex} data={filtered} renderItem={renderItem} keyExtractor={(item) => String(item.id)} ListHeaderComponent={header} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.list, { paddingTop: 12 }]} ListEmptyComponent={<View style={s.empty}><Package size={38} color={C.muted} /><Text style={s.sectionTitle}>No products found</Text><Text style={s.muted}>Add a product or change your filters.</Text></View>} />
      <View style={s.addArea}><TouchableOpacity style={s.primary} onPress={() => open('add')}><Plus size={21} color={C.white} /><Text style={s.primaryText}>Add Inventory</Text></TouchableOpacity></View>
    </>}
    <BottomNav user={user} isSubscribed={isSubscribed} />
    <Modal visible={modal !== null} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={s.container}>
        <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
        <View style={s.header}><TouchableOpacity style={s.iconButton} onPress={close} disabled={saving} accessibilityLabel="Close"><ArrowLeft size={21} color={C.green} /></TouchableOpacity><Text style={[s.sectionTitle, s.flex]}>{({ add: 'Add Inventory', edit: 'Edit Inventory', view: 'Product Details', delete: 'Delete Product' })[modal]}</Text></View>
        <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.list}>
            {(modal === 'add' || modal === 'edit') && <>
              <View style={s.card}><Text style={s.sectionTitle}>Product information</Text>
                <Field label="Product name *" value={form.name} onChangeText={change('name')} placeholder="Enter product name" />
                <Field label="SKU / Item code *" value={form.sku} onChangeText={change('sku')} placeholder="INV-004" />
                <Field label="Category *" value={form.category} onChangeText={change('category')} placeholder="Enter category" />
                <Text style={s.label}>Unit</Text><View style={s.unitWrap}>{units.map((unit) => <TouchableOpacity key={unit} style={[s.chip, form.unit === unit && s.chipActive]} onPress={() => change('unit')(unit)}><Text style={[s.chipText, form.unit === unit && s.primaryText]}>{unit}</Text></TouchableOpacity>)}</View>
              </View>
              <View style={s.card}><Text style={s.sectionTitle}>Stock and pricing</Text>
                <Field label="Stock quantity *" value={form.quantity} onChangeText={change('quantity')} placeholder="0" numeric />
                <Field label="Minimum stock *" value={form.minStock} onChangeText={change('minStock')} placeholder="5" numeric />
                <Field label="Purchase price (₹) *" value={form.purchasePrice} onChangeText={change('purchasePrice')} placeholder="0.00" numeric />
                <Field label="Selling price (₹) *" value={form.sellingPrice} onChangeText={change('sellingPrice')} placeholder="0.00" numeric />
                <Field label="cess (%) *" value={form.cess} onChangeText={change('cess')} placeholder="0 %" numeric />
                <Field label="gstValue (%) *" value={form.gstValue} onChangeText={change('gstValue')} placeholder="0 %" numeric />
                <Field label="Description" value={form.description} onChangeText={change('description')} placeholder="Optional notes" multiline maxLength={500} />
              </View>
            </>}
            {modal === 'view' && selected && <View style={s.card}>
              <View style={s.row}><View style={s.productIcon}><Package size={25} color={C.green} /></View><View style={s.flex}><Text style={s.title}>{selected.name}</Text><Text style={s.muted}>{stockStatus(selected)}</Text></View></View>
              {[['SKU', selected.sku], ['Category', selected.category], ['Stock', `${selected.quantity} ${selected.unit}`], ['Minimum stock', `${selected.minStock} ${selected.unit}`], ['Purchase price', money(selected.purchasePrice)], ['Selling price', money(selected.sellingPrice)], ['Stock value', money(selected.quantity * selected.purchasePrice)], ['CESS', selected.cess + " %"], ['GST', selected.gstValue + " %"], ['Description', selected.description || '—']].map(([label, value]) => <View key={label} style={s.detail}><Text style={[s.muted, s.flex]}>{label}</Text><Text style={[s.value, s.flex, { textAlign: 'right' }]}>{value}</Text></View>)}
              <TouchableOpacity style={s.primary} onPress={() => open('edit', selected)}><Pencil size={17} color={C.white} /><Text style={s.primaryText}>Edit Product</Text></TouchableOpacity>
              <TouchableOpacity style={s.secondary} onPress={() => open('delete', selected)}><Trash2 size={17} color={C.red} /><Text style={{ color: C.red, fontWeight: '700' }}>Delete Product</Text></TouchableOpacity>
            </View>}
            {modal === 'delete' && selected && <View style={s.card}><AlertTriangle size={38} color={C.red} /><Text style={s.sectionTitle}>Delete {selected.name}?</Text><Text style={s.muted}>This removes the product from your inventory. This action cannot be undone.</Text></View>}
            {error !== '' && <Text style={s.error}>{error}</Text>}
          </ScrollView>
          {(modal === 'add' || modal === 'edit' || modal === 'delete') && <View style={s.addArea}>
            <TouchableOpacity disabled={saving} style={[s.primary, modal === 'delete' && { backgroundColor: C.red }, saving && { opacity: 0.6 }]} onPress={() => commit(modal === 'delete')}>
              {saving ? <ActivityIndicator color={C.white} /> : <Text style={s.primaryText}>{modal === 'delete' ? 'Confirm Delete' : modal === 'edit' ? 'Update Product' : 'Save Product'}</Text>}
            </TouchableOpacity>
            <TouchableOpacity disabled={saving} style={s.secondary} onPress={close}><Text style={s.value}>Cancel</Text></TouchableOpacity>
          </View>}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg }, flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  title: { fontSize: 25, fontWeight: '800', color: C.green }, sectionTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  muted: { fontSize: 12, color: C.muted }, value: { fontSize: 14, color: C.text, fontWeight: '700', marginTop: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 16 },
  summary: { padding: 20, borderRadius: 20, gap: 8, marginBottom: 12 }, lightText: { color: '#D3E9DE', fontSize: 12, fontWeight: '500' }, total: { color: C.white, fontSize: 30, fontWeight: '800' },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 12 }, stat: { flex: 1, padding: 12, gap: 5, backgroundColor: C.white, borderWidth: 1, borderColor: C.border, borderRadius: 14 }, statNumber: { fontSize: 23, fontWeight: '800' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, backgroundColor: C.white, borderWidth: 1, borderColor: C.border, borderRadius: 12, marginBottom: 12 }, searchInput: { flex: 1, height: 46, color: C.text, fontSize: 14 },
  chips: { gap: 8, alignItems: 'center' }, chip: { borderRadius: 20, paddingHorizontal: 13, paddingVertical: 9, backgroundColor: C.white, borderWidth: 1, borderColor: C.border }, chipActive: { backgroundColor: C.green, borderColor: C.green }, chipText: { color: C.muted, fontSize: 12, fontWeight: '600' },
  card: { backgroundColor: C.white, borderRadius: 16, padding: 13, marginBottom: 12, borderWidth: 1, borderColor: C.border, gap: 10, elevation: 1, shadowColor: '#0A4D3C', shadowOpacity: 0.05, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 }, productIcon: { width: 43, height: 43, borderRadius: 12, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }, productName: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 3 }, badge: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 5 },
  line: { height: 1, backgroundColor: C.border }, iconButton: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' },
  empty: { padding: 30, alignItems: 'center', gap: 12 }, addArea: { padding: 12, paddingHorizontal: 16, backgroundColor: C.bg, gap: 8 }, primary: { backgroundColor: C.green, borderRadius: 13, padding: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }, primaryText: { color: C.white, fontWeight: '700', fontSize: 13 }, secondary: { padding: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, borderRadius: 12, borderColor: C.border, borderWidth: 1 },
  nav: { backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8, paddingHorizontal: 12, flexDirection: 'row' }, navItem: { flex: 1, alignItems: 'center', gap: 2 }, navIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }, navText: { fontSize: 10, color: C.muted, fontWeight: '500' },
  field: { gap: 6 }, label: { color: C.text, fontSize: 13, fontWeight: '600' }, input: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 12, minHeight: 46, fontSize: 14, color: C.text }, multiline: { minHeight: 90, textAlignVertical: 'top' }, unitWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, detail: { flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: C.border, paddingVertical: 10 }, error: { color: C.red, fontSize: 13, padding: 12, borderRadius: 10, backgroundColor: '#FEECEC' },
});