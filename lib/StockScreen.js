// StockScreen.js
import React, { useContext, useState, useRef, useCallback } from 'react';
import {StatusBar, StyleSheet, View, Alert, TouchableOpacity, Text,ScrollView, KeyboardAvoidingView, Platform, BackHandler, ActivityIndicator} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {Package, Home, Award, UserPlus, MoreHorizontal,ArrowLeft, Archive} from 'lucide-react-native';
import { AuthContext } from '../app/components/AuthContext';
import ApiService from '../app/components/ApiServices';
import { C, T, row, card, money, Btn, Field, Choices, Day, Sheet } from './stockUI';
import {clean, dateKey, range, number, priceValue, check, round,normalizeItem, normalizeLedger, reportFromLedger} from './stockBook';
import {units, reasons, sorts, prices, periodParam, movementParam,sortParam, stateParam, apiPriceMap} from './stockOptions';
import { Dates } from './stockViews';
import { exportStock } from './stockReport';
import AsyncStorage from '@react-native-async-storage/async-storage';

const home = 'Stock Book';

const defaults = () => ({
  cat: 'All items',
  state: 'Products',
  q: '',
  sort: sorts[0],
  period: 'All dates',
  from: dateKey(),
  to: dateKey(),
  kind: 'All movements',
});

/* Alerts */
function message(text) {
  if (Platform.OS === 'web') { window.alert(text); return; }
  Alert.alert('Stock Book', text);
}
function ask(title, body, yes) {
  if (Platform.OS === 'web') {
    if (window.confirm(title + '\n' + body)) yes();
    return;
  }
  Alert.alert(title, body, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Confirm', onPress: yes },
  ]);
}

/* ---------------- Bottom Nav (unchanged) ---------------- */
function BottomNav({ user, isSubscribed }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabs = [
    { label: 'Home', Icon: Home, path: '/dashboard' },
    ...(user?.role !== 'employee'
      ? [{
          label: isSubscribed ? 'Employees' : 'My Plan',
          Icon: isSubscribed ? UserPlus : Award,
          path: isSubscribed ? '/subscription-members' : '/my-plan',
        }]
      : []),
    { label: 'Stock Book', Icon: Package, path: '/inventory' },
    { label: 'More', Icon: MoreHorizontal, path: '/more' },
  ];
  return (
    <View style={[styles.nav, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {tabs.map(({ label, Icon, path }) => {
        const selected = label === 'Inventory';
        return (
          <TouchableOpacity key={label} style={styles.navItem}
            onPress={() => { if (!selected) router.navigate(path); }}>
            <View style={[styles.navIcon, selected && { backgroundColor: C.green }]}>
              <Icon size={18} color={selected ? C.white : C.muted} />
            </View>
            <Text style={[styles.navText, selected && { color: C.green, fontWeight: '700' }]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/* ---------------- Header (unchanged) ---------------- */
function StockHeader({ page, subtitle, busy, back, onArchive }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const root = page === home;

  function goBack() {
    if (!root) { back(); return; }
    if (router.canGoBack()) router.back();
    else router.replace('/dashboard');
  }

  return (
    <LinearGradient colors={['#0A4D3C', '#1B6B50']}
      style={[styles.headerGradient, { paddingTop: Math.max(insets.top, 8) }]}>
      <StatusBar barStyle="light-content" backgroundColor="#0A4D3C" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={goBack} disabled={busy}>
          <ArrowLeft size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{page}</Text>
          <Text style={styles.headerSubtitle}>{subtitle} · Aqua Credit</Text>
        </View>
        <View style={styles.headerSlot}>
          {busy ? <ActivityIndicator color="#FFFFFF" /> : root ? (
            <TouchableOpacity style={styles.headerButton} onPress={onArchive}>
              <Archive size={20} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </LinearGradient>
  );
}

/* ---------------- Auth Wrapper ---------------- */
export default function StockScreen({ initialPage, productId, content }) {
  const { user, isSubscribed } = useContext(AuthContext);
  const router = useRouter();
  if (user?.id == null) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.muted}>Sign in to access inventory.</Text>
        <TouchableOpacity style={styles.primary} onPress={() => router.replace('/login')}>
          <Text style={styles.primaryText}>Go to login</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }
  return (
    <InventoryContent
      key={JSON.stringify([user.id, initialPage, productId])}
      initialPage={initialPage}
      productId={productId}
      content={content}
      user={user}
      isSubscribed={isSubscribed}
    />
  );
}

/* ---------------- MAIN ---------------- */
function InventoryContent({ user, isSubscribed, initialPage, productId, content: Content }) {
  const router = useRouter();

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [ledger, setLedger] = useState([]); // current product history
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(initialPage);
  const [filter, setFilter] = useState(defaults);
  const [form, setForm] = useState({ unit: units[0], priority: '500' });
  const [id, select] = useState(productId ?? null);
  const [sheet, setSheet] = useState('');
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const patch = (v) => setFilter((o) => ({ ...o, ...v }));
  const edit = (v) => setForm((o) => ({ ...o, ...v }));
  const update = (v) => setDraft((o) => ({ ...o, ...v }));

  const p = items.find((it) => it.id === id);

  /* ============================================================
     FETCH DASHBOARD + LIST (Screen 1)
     ============================================================ */
  const fetchList = useCallback(async () => {
    try {
      setError('');
      setLoading(true);

      const params = {
        userId: user.id,
        search: filter.q || '',
        filter: stateParam(filter.state),
        category: filter.cat === 'All items' ? '' : filter.cat,
        sortBy: sortParam(filter.sort),
        includeArchived: page === 'Archived products' ? 'true' : 'false',
        limit: 100,
      };

      const res = await ApiService.get('/item/dashboard', { params });
      const data = res.data || res;

      const mapped = (data.products || []).map(normalizeItem);
      setItems(mapped);
      setCategories(data.categories || []);
      setDashboard(data.dashboard || null);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [user.id, filter, page]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
  
      (async () => {
        try {
          await fetchList();
        } catch (e) {
          // handled inside fetchList
        }
      })();
  
      return () => {
        alive = false;
      };
    }, [fetchList])
  );
  /* ============================================================
     FETCH PRODUCT DETAILS + LEDGER (Screen 2)
     ============================================================ */
  const fetchDetails = useCallback(async (itemId) => {
    if (!itemId) return;
    try {
      const detailRes = await ApiService.get(`/item/single/${itemId}/${user.id}`);
      const apiItem = detailRes.data?.item || detailRes.item;
      const normalized = normalizeItem(apiItem);

      // Fetch ledger history with filters
      const histParams = {
        timeRange: periodParam(filter.period),
        actionType: movementParam(filter.kind),
        startDate: filter.from,
        endDate: filter.to,
      };
      const histRes = await ApiService.get(`/item/history/${itemId}/${user.id}`, { params: histParams });
      const histData = histRes.data || histRes;
      const ledgerRows = histData.ledgerHistory || [];

      setLedger(ledgerRows);
      setItems((prev) => {
        const exists = prev.some((x) => x.id === normalized.id);
        return exists
          ? prev.map((x) => (x.id === normalized.id ? { ...normalized, rows: ledgerRows } : x))
          : [...prev, { ...normalized, rows: ledgerRows }];
      });
    } catch (err) {
      message(err?.response?.data?.error || err.message || 'Failed to load details');
    }
  }, [user.id, filter.period, filter.kind, filter.from, filter.to]);

  // ============================================================
// CATEGORY MANAGEMENT (local list + persisted)
// ============================================================

const CAT_KEY = '@aqua_categories:' + user.id;

// Load stored custom categories on focus
useFocusEffect(
  useCallback(async () => {
    await AsyncStorage.getItem(CAT_KEY).then((raw) => {
      const stored = raw ? JSON.parse(raw) : [];
      // Merge stored + categories coming from API
      setCategories((prev) => {
        const merged = new Set([...(prev || []), ...stored]);
        return Array.from(merged).filter(Boolean);
      });
    });
  }, [CAT_KEY])
);

function saveCategoryList(list) {
  setCategories(list);
  AsyncStorage.setItem(CAT_KEY, JSON.stringify(list));
}

// Create or rename category
function category() {
  const name = (draft.v || '').trim();

  check(
    name && clean(name) !== 'all items',
    'Enter a category name.'
  );

  const existing = categories.some(
    (c) => clean(c) === clean(name) && c !== draft.old
  );
  check(!existing, 'Category already exists.');

  const next = draft.old
    ? categories.map((c) => (c === draft.old ? name : c))
    : [...categories, name];

  saveCategoryList(next);

  if (page === 'Add product') {
    edit({ category: name });
  }

  setSheet('');
  message('Category saved.');
}

// Remove category (only if unused)
function removeCategory(name) {
  const inUse = items.some((it) => it.category === name);
  check(!inUse, 'This category is in use.');

  ask('Remove category?', name, () => {
    saveCategoryList(categories.filter((c) => c !== name));
  });
}

  // When product detail page is open, fetch details + ledger
  useFocusEffect(useCallback(() => {
    if (page === 'Product details' && id) fetchDetails(id);
  }, [page, id, fetchDetails]));

  /* ============================================================
     NAVIGATION HELPERS
     ============================================================ */
  function returnToList() {
    if (router.canGoBack()) router.back();
    else router.replace('/inventory');
  }
  function go(next) {
    setSheet('');
    if (next === 'Add product') { router.push('/addProduct'); return; }
    if (next === home && initialPage !== home) { returnToList(); return; }
    setFilter(defaults());
    setPage(next);
  }
  function open(item) {
    setSheet('');
    select(item.id);
    setPage('Product details');
    router.push({ pathname: '/productDetails', params: { productId: item.id } });
  }
  function back() {
    if (lock.current) return;
    if (initialPage !== home) returnToList();
    else go(home);
  }

  /* Android back */
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (lock.current) return true;
      if (page === initialPage) return false;
      setSheet('');
      setFilter(defaults());
      setPage(home);
      return true;
    });
    return () => sub.remove();
  }, [page, initialPage]));

  /* ============================================================
     POPUPS
     ============================================================ */
  function show(title, item, fieldKey) {
    if (item) select(item.id);
    setDraft({
      ...filter,
      date: dateKey(),
      reason: reasons[0],
      k: fieldKey,
      v: fieldKey ? String(item?.[fieldKey] ?? '') : '',
      qty: '',
      note: '',
      personName: user?.name || 'Admin',
    });
    setSheet(title);
  }
  function close() { if (!lock.current) setSheet(''); }

  function attempt(fn) { try { fn(); } catch (err) { message(err.message); } }

  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try { await fn(); }
    catch (err) { message(err?.response?.data?.error || err.message || 'Action failed'); }
    finally { lock.current = false; setBusy(false); }
  }

  /* ============================================================
     CREATE PRODUCT (Screen 3) — POST /items
     ============================================================ */
  function create() {
    run(async () => {
      check(clean(form.name) && clean(form.sku) && form.unit, 'Enter product name, code and unit.');
      const priority = number(form.priority || 500, 'priority', 0);
      check(priority >= 1 && priority <= 1000, 'Priority must be 1 to 1000.');

      // Duplicate check via /items/suggest
      const sugRes = await ApiService.get('/item/suggest', {
        params: { query: form.sku || form.name, userId: user.id },
      });
      const suggestions = sugRes.data?.suggestions || sugRes.suggestions || [];
      const dup = suggestions.find(
        (s) => clean(s.sku) === clean(form.sku) || clean(s.itemName) === clean(form.name)
      );
      if (dup) {
        message('Duplicate product / item code already exists.');
        return;
      }

      const payload = {
        userId: user.id,
        itemName: form.name.trim(),
        sku: form.sku.trim(),
        packagingSize: (form.pack || '').trim(),
        category: form.category || '',
        unitValue: form.unit,
        quantity: number(form.qty, 'opening quantity'),
        low_stock_threshold: number(form.low || 0, 'alert'),
        purchase_price: priceValue('cost', form.cost),
        price: priceValue('price', form.price),
        mrp: priceValue('mrp', form.mrp),
        gstValue: priceValue('gst', form.gst),
        cess: priceValue('cess', form.cess),
        priorityNum: priority,
        personName: user?.name || 'Admin',
      };

      ask('Save product?', `${payload.itemName} · ${payload.sku}\nOpening stock ${payload.quantity} ${payload.unitValue}\nSelling price ${money(payload.price)}`, async () => {
        await run(async () => {
          await ApiService.post('/item', payload);
          message('Product saved.');
          setForm({ unit: units[0], priority: '500' });
          go(home);
          fetchList();
        });
      });
    });
  }

  /* ============================================================
     ARCHIVE PRODUCT — PATCH /items/:id/archive
     ============================================================ */
  function retire() {
    if (!p) return;
    ask(`Archive ${p.name}?`, 'History will be kept read-only.', async () => {
      await run(async () => {
        await ApiService.patch(`/item/${p.id}/archive`, {
          userId: user.id,
          personName: user?.name || 'Admin',
        });
        message('Product archived.');
        go(home);
        fetchList();
      });
    });
  }

  /* ============================================================
     ADD / REMOVE STOCK — PATCH /items/:id/stock
     ============================================================ */
  function adjust() {
    const quantity = number(draft.qty, 'quantity');
    const adding = sheet === 'Add stock';

    const action = adding
      ? 'ADDED'
      : draft.reason === 'Damaged'
      ? 'DAMAGED'
      : draft.reason === 'Returned to supplier'
      ? 'RETURNED'
      : 'REMOVED';

    ask(
      `Confirm ${p.name}`,
      `${draft.date} · ${adding ? 'Add' : draft.reason} ${quantity} ${p.unit}\n${p.qty} → ${
        adding ? round(p.qty + quantity) : round(p.qty - quantity)
      } ${p.unit}\n${draft.note}`,
      async () => {
        await run(async () => {
          await ApiService.patch(`/item/${p.id}/stock`, {
            userId: user.id,
            quantity,
            operation: adding ? 'add' : 'remove',
            action,
            personName: draft.personName || user?.name || 'Admin',
            note: draft.note?.trim() || '',
          });
          close();
          fetchDetails(p.id);
          fetchList();
        });
      }
    );
  }

  /* ============================================================
     UPDATE PRICE — PUT /items/:id
     ============================================================ */
  function updatePrice() {
    const fieldKey = draft.k;
    const apiField = apiPriceMap[fieldKey];
    const value = priceValue(fieldKey, draft.v);

    ask(`Update ${prices[fieldKey]}?`, `${p[fieldKey] ?? 'Empty'} → ${value ?? 'Empty'}`, async () => {
      await run(async () => {
        await ApiService.put(`/item/${p.id}`, {
          userId: user.id,
          [apiField]: value,
        });
        close();
        fetchDetails(p.id);
        fetchList();
      });
    });
  }

  /* ============================================================
     STOCK REPORT — uses ledger rows in memory (already fetched)
     ============================================================ */
  function download(format, saveFile) {
    run(async () => {
      const dates = range(filter.period, filter.from, filter.to);
      const reportData = reportFromLedger(p, ledger, filter.kind);
      const result = await exportStock(
        user.businessName || user.name || 'Aqua Credit',
        p,
        reportData,
        format,
        saveFile
      );
      if (result) message(result);
    });
  }

  /* ============================================================
     RENDER STATES
     ============================================================ */
  if (loading && items.length === 0) {
    return (
      <SafeAreaView style={styles.center}>
        {error ? (
          <>
            <T>{error}</T>
            <Btn title="Retry" onPress={fetchList} />
          </>
        ) : (
          <ActivityIndicator size="large" color={C.green} />
        )}
      </SafeAreaView>
    );
  }

  if (page === 'Product details' && !p) {
    return (
      <SafeAreaView style={styles.center}>
        <T>Product unavailable for this account.</T>
        <Btn title="Back to inventory" onPress={returnToList} />
      </SafeAreaView>
    );
  }

  /* ============================================================
     SHARED PROPS FOR CONTENT COMPONENT (StockBookView, etc.)
     ============================================================ */
  const screenProps = {
    db: { items, categories, dashboard },
    p: p ? { ...p, rows: ledger.map(normalizeLedger) } : undefined,
    page,
    go,
    show,
    open,
    filter,
    patch,
    form,
    edit,
    cart: null,
    change: null,
    retire: () => attempt(retire),
    fetchList,
    fetchDetails,
    ledger,
  };

  const submit = (title, fn) => (
    <Btn title={title} disabled={busy} onPress={() => attempt(fn)} />
  );

  /* ============================================================
     POPUPS (same as before, API integrated)
     ============================================================ */
  function popup() {
    switch (sheet) {
      case 'Filter products':
        return (
          <>
            <Choices label="Sort by" options={sorts} value={draft.sort} set={(sort) => update({ sort })} />
            {page !== 'Archived products' && (
              <Choices
                label="Stock"
                options={['Products', 'In stock', 'Low stock', 'Out of stock']}
                value={draft.state}
                set={(state) => update({ state })}
              />
            )}
            <Btn title="Apply filters" onPress={() => {
              patch({ sort: draft.sort, state: draft.state });
              close();
              fetchList();
            }} />
            <Btn light title="Reset filters" onPress={() => { setFilter(defaults()); close(); fetchList(); }} />
            {page === home && (
              <Btn light title="Archived products" onPress={() => go('Archived products')} />
            )}
          </>
        );

      case 'Product already exists':
        return (
          <>
            <T bold>{p.name} · {p.sku}</T>
            <T color={C.muted}>{p.pack}</T>
            <Btn title="View product" onPress={() => open(p)} />
            {!p.archived && (
              <Btn title="Add stock" light onPress={() => show('Add stock', p)} />
            )}
          </>
        );

      case 'Choose unit':
        return units.map((unit) => (
          <Btn key={unit} title={unit} light={unit !== form.unit}
            onPress={() => { edit({ unit }); close(); }} />
        ));

      case 'Choose category':
        return (
          <>
            <Btn title="+ New category" onPress={() => show('New category')} />
            {['', ...categories].map((categoryName) => (
              <Btn key={categoryName} title={categoryName || 'No category'}
                light={categoryName !== form.category}
                onPress={() => { edit({ category: categoryName }); close(); }} />
            ))}
          </>
        );

      case 'Update price':
        return (
          <>
            <T bold>{p.name}</T>
            <T color={C.muted}>Current value · {p[draft.k] ?? '—'}</T>
            <Field label={prices[draft.k]} num value={draft.v} onChangeText={(value) => update({ v: value })} />
            {submit('Update', updatePrice)}
          </>
        );

      case 'Add stock':
      case 'Remove stock':
        return (
          <>
            <T bold size={17}>{p.name}</T>
            <T color={C.green}>Current stock · {p.qty} {p.unit}</T>
            <Day label="Date" min={p.created} value={draft.date} set={(date) => update({ date })} />
            {sheet === 'Remove stock' && (
              <Choices label="Reason" options={reasons} value={draft.reason} set={(reason) => update({ reason })} />
            )}
            <Field label={'Quantity · ' + p.unit} num value={draft.qty} onChangeText={(qty) => update({ qty })} />
            <Field label="Remarks" value={draft.note} onChangeText={(note) => update({ note })} />
            {!!Number(draft.qty) && (
              <T bold size={16} color={C.green}>
                New balance · {round(p.qty + Number(draft.qty) * (sheet === 'Add stock' ? 1 : -1))} {p.unit}
              </T>
            )}
            {submit(sheet, adjust)}
          </>
        );
      // ======================================
      // NEW OR RENAME CATEGORY (with TextInput)
      // ======================================

      case 'New category':
      case 'Rename category':
        return (
          <>
            <Field
              label="Category name"
              value={draft.v || ''}
              placeholder="e.g. Shrimp Feed"
              onChangeText={(value) => update({ v: value })}
            />

            <Btn
              title="Save category"
              disabled={busy}
              onPress={() => attempt(category)}
            />
          </>
        );
      case 'Stock report': {
        const data = reportFromLedger(p, ledger, filter.kind);
        return (
          <>
            <T bold size={17}>{p.name} · {p.sku}</T>
            <Dates filter={filter} patch={(v) => { patch(v); fetchDetails(p.id); }} />
            {data ? (
              <View style={[card, { backgroundColor: C.green, borderWidth: 0 }]}>
                <T color="#C5E7DA">{data.start} → {data.end}</T>
                <View style={row}>
                  <View style={{ flex: 1 }}>
                    <T color="#C5E7DA" size={12}>Opening · {p.unit}</T>
                    <T color="#FFFFFF" bold size={22}>{data.opening}</T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T color="#C5E7DA" size={12}>Closing · {p.unit}</T>
                    <T color="#FFFFFF" bold size={22}>{data.closing}</T>
                  </View>
                </View>
                <T color="#FFFFFF">+{data.added} added · −{data.removed} deducted</T>
              </View>
            ) : (
              <T color={C.red}>Choose a valid date range ending today or earlier.</T>
            )}
            <Btn title={busy ? 'Preparing report…' : 'Download PDF'} disabled={busy} onPress={() => download('pdf', true)} />
            <Btn light title="Download CSV" disabled={busy} onPress={() => download('csv', true)} />
          </>
        );
      }

      default:
        return null;
    }
  }

  const root = page === home;
  const count = items.filter((i) => !i.archived).length;
  const subtitle = root ? `${count} ${count === 1 ? 'product' : 'products'}` : 'Aqua Credit';

  return (
    <SafeAreaView edges={root ? ['left', 'right'] : ['left', 'right', 'bottom']} style={styles.container}>
      <StockHeader page={page} subtitle={subtitle} busy={busy} back={back}
        onArchive={() => go('Archived products')} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView key={page} keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {page === 'Categories' ? (
            categories.map((name) => (
              <View key={name} style={[card, row]}>
                <T bold style={{ flex: 1 }}>{name}</T>
              </View>
            ))
          ) : (
            <Content {...screenProps} />
          )}
        </ScrollView>

        {['Stock Book', 'Add product', 'Categories', 'Select products'].includes(page) && (
          <View style={styles.bottomAction}>
            {root ? (
              <Btn title="+ Add product" onPress={() => go('Add product')} />
            ) : page === 'Add product' ? (
              submit('Save product', create)
            ) : null}
          </View>
        )}
      </KeyboardAvoidingView>

      {root && <BottomNav user={user} isSubscribed={isSubscribed} />}

      {!!sheet && (
        <Sheet title={sheet} close={close}>
          {popup()}
          <Btn light disabled={busy} title="Cancel" onPress={close} />
        </Sheet>
      )}
    </SafeAreaView>
  );
}

/* ---------------- Styles (unchanged) ---------------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  muted: { color: C.muted },
  primary: { padding: 14 },
  primaryText: { color: C.green, fontWeight: '700' },
  scrollContent: { gap: 13, paddingTop: 18, paddingHorizontal: 16, paddingBottom: 28 },
  headerGradient: {
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#0A4D3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 8,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  headerSlot: { width: 40, height: 40, justifyContent: 'center' },
  headerButton: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  headerCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', textAlign: 'center', letterSpacing: 0.5 },
  headerSubtitle: { fontSize: 11, color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginTop: 2 },
  bottomAction: { padding: 12, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.border },
  nav: { backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8, paddingHorizontal: 12, flexDirection: 'row' },
  navItem: { flex: 1, alignItems: 'center', gap: 2 },
  navIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  navText: { fontSize: 10, color: C.muted, fontWeight: '500' },
});