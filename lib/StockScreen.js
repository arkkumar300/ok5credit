import React, {
  useContext,
  useState,
  useRef,
  useCallback,
} from 'react';

import {
  StatusBar,
  StyleSheet,
  View,
  Alert,
  TouchableOpacity,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  BackHandler,
  ActivityIndicator,
} from 'react-native';

import {
  LinearGradient,
} from 'expo-linear-gradient';

import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  useRouter,
  useFocusEffect,
} from 'expo-router';

import {
  Package,
  Home,
  Award,
  UserPlus,
  MoreHorizontal,
  ArrowLeft,
  Archive,
} from 'lucide-react-native';

import AsyncStorage from
  '@react-native-async-storage/async-storage';

import {
  AuthContext,
} from '../app/components/AuthContext';

import {
  C,
  T,
  row,
  card,
  money,
  Btn,
  Field,
  Choices,
  Day,
  Sheet,
} from './stockUI';

import {
  seed,
  clean,
  product,
  duplicate,
  move,
  archive,
  number,
  priceValue,
  check,
  dateKey,
  range,
  report,
  round,
} from './stockBook';

import {
  units,
  reasons,
  sorts,
  prices,
} from './stockOptions';

import {
  Dates,
} from './stockViews';

import {
  exportStock,
} from './stockReport';

// ============================================
// DEFAULT VALUES
// ============================================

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

const fresh = () => ({
  type: 'Sale',
  mode: 'Credit',
  party: '',
  lines: Object.create(null),
});

// ============================================
// ALERT MESSAGE
// ============================================

function message(text) {
  if (Platform.OS === 'web') {
    window.alert(text);
    return;
  }

  Alert.alert(
    'Stock Book',
    text
  );
}

// ============================================
// CONFIRMATION
// ============================================

function ask(title, body, yes) {
  if (Platform.OS === 'web') {
    if (
      window.confirm(
        title + '\n' + body
      )
    ) {
      yes();
    }

    return;
  }

  Alert.alert(
    title,
    body,
    [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Confirm',
        onPress: yes,
      },
    ]
  );
}

// ============================================
// BOTTOM NAVIGATION
// ============================================

function BottomNav({
  user,
  isSubscribed,
}) {
  const router = useRouter();

  const insets = useSafeAreaInsets();

  const tabs = [
    {
      label: 'Home',
      Icon: Home,
      path: '/dashboard',
    },

    ...(user?.role !== 'employee'
      ? [
          {
            label: isSubscribed
              ? 'Employees'
              : 'My Plan',

            Icon: isSubscribed
              ? UserPlus
              : Award,

            path: isSubscribed
              ? '/subscription-members'
              : '/my-plan',
          },
        ]
      : []),

    {
      label: 'Stock Book',
      Icon: Package,
      path: '/inventory',
    },

    {
      label: 'More',
      Icon: MoreHorizontal,
      path: '/more',
    },
  ];

  return (
    <View
      style={[
        styles.nav,
        {
          paddingBottom: Math.max(
            insets.bottom,
            10
          ),
        },
      ]}
    >
      {tabs.map(
        ({ label, Icon, path }) => {
          const selected =
            label === 'Inventory';

          return (
            <TouchableOpacity
              key={label}
              style={styles.navItem}
              accessibilityRole="tab"
              accessibilityState={{
                selected,
              }}
              onPress={() => {
                if (!selected) {
                  router.navigate(path);
                }
              }}
            >
              <View
                style={[
                  styles.navIcon,
                  selected && {
                    backgroundColor:
                      C.green,
                  },
                ]}
              >
                <Icon
                  size={18}
                  color={
                    selected
                      ? C.white
                      : C.muted
                  }
                />
              </View>

              <Text
                style={[
                  styles.navText,
                  selected && {
                    color: C.green,
                    fontWeight: '700',
                  },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        }
      )}
    </View>
  );
}

// ============================================
// COMMON HEADER
// ============================================

function StockHeader({
  page,
  subtitle,
  busy,
  back,
  onArchive,
}) {
  const router = useRouter();

  const insets = useSafeAreaInsets();

  const root = page === home;

  function goBack() {
    if (!root) {
      back();
      return;
    }

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/dashboard');
    }
  }

  return (
    <LinearGradient
      colors={[
        '#0A4D3C',
        '#1B6B50',
      ]}
      style={[
        styles.headerGradient,
        {
          paddingTop: Math.max(
            insets.top,
            8
          ),
        },
      ]}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor="#0A4D3C"
      />

      <View style={styles.header}>
        {/* BACK BUTTON */}

        <TouchableOpacity
          style={styles.headerButton}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={6}
          onPress={goBack}
          disabled={busy}
        >
          <ArrowLeft
            size={24}
            color="#FFFFFF"
          />
        </TouchableOpacity>

        {/* HEADER TITLE */}

        <View
          style={styles.headerCenter}
        >
          <Text
            accessibilityRole="header"
            style={styles.headerTitle}
          >
            {page}
          </Text>

          <Text
            style={styles.headerSubtitle}
          >
            {subtitle} · Local demo
          </Text>
        </View>

        {/* ARCHIVE BUTTON */}

        <View style={styles.headerSlot}>
          {busy ? (
            <ActivityIndicator
              color="#FFFFFF"
            />
          ) : root ? (
            <TouchableOpacity
              style={styles.headerButton}
              accessibilityRole="button"
              accessibilityLabel="Archived products"
              hitSlop={6}
              onPress={onArchive}
            >
              <Archive
                size={20}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </LinearGradient>
  );
}

// ============================================
// AUTHENTICATION WRAPPER
// ============================================

export default function StockScreen({
  initialPage,
  productId,
  content,
}) {
  const {
    user,
    isSubscribed,
  } = useContext(AuthContext);

  const router = useRouter();

  if (user?.id == null) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.muted}>
          Sign in to access inventory.
        </Text>

        <TouchableOpacity
          style={styles.primary}
          onPress={() =>
            router.replace('/login')
          }
        >
          <Text
            style={styles.primaryText}
          >
            Go to login
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <InventoryContent
      key={JSON.stringify([
        user.id,
        initialPage,
        productId,
      ])}
      initialPage={initialPage}
      productId={productId}
      content={content}
      user={user}
      isSubscribed={isSubscribed}
    />
  );
}

// ============================================
// MAIN INVENTORY CONTENT
// ============================================

function InventoryContent({
  user,
  isSubscribed,
  initialPage,
  productId,
  content: Content,
}) {
  const router = useRouter();

  const key =
    '@aqua_phase1_stock_v2:' + user.id;

  // ==========================================
  // STATE MANAGEMENT
  // ==========================================

  const [db, setDb] = useState(null);

  const [error, fail] = useState('');

  const [retry, reload] = useState(0);

  const [page, setPage] =
    useState(initialPage);

  const [filter, setFilter] =
    useState(defaults);

  const [form, setForm] = useState({
    unit: units[0],
  });

  const [id, select] =
    useState(productId ?? null);

  const [sheet, setSheet] =
    useState('');

  const [draft, setDraft] =
    useState({});

  const [cart, setCart] =
    useState(fresh);

  const [busy, setBusy] =
    useState(false);

  const lock = useRef(false);

  // ==========================================
  // UPDATE HELPERS
  // ==========================================

  const patch = (values) =>
    setFilter((old) => ({
      ...old,
      ...values,
    }));

  const edit = (values) =>
    setForm((old) => ({
      ...old,
      ...values,
    }));

  const change = (values) =>
    setCart((old) => ({
      ...old,
      ...values,
    }));

  const update = (values) =>
    setDraft((old) => ({
      ...old,
      ...values,
    }));

  const p = db?.items.find(
    (item) => item.id === id
  );

  // ==========================================
  // LOAD LOCAL INVENTORY
  // ==========================================

  useFocusEffect(
    useCallback(() => {
      let alive = true;

      fail('');

      setDb(null);

      AsyncStorage.getItem(key)
        .then((raw) => {
          const data =
            raw === null
              ? seed()
              : JSON.parse(raw);

          check(
            Array.isArray(data.items) &&
              Array.isArray(
                data.categories
              ),
            'Invalid local stock data.'
          );

          if (alive) {
            setDb(data);
          }
        })
        .catch((err) => {
          if (alive) {
            fail(err.message);
          }
        });

      return () => {
        alive = false;
      };
    }, [key, retry])
  );

  // ==========================================
  // NAVIGATION
  // ==========================================

  function returnToList() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/inventory');
    }
  }

  function go(next) {
    setSheet('');

    if (next === 'Add product') {
      router.push('/addProduct');
      return;
    }

    if (
      next === home &&
      initialPage !== home
    ) {
      returnToList();
      return;
    }

    setFilter(defaults());

    setPage(next);

    if (next === 'Select products') {
      setCart(fresh());
    }
  }

  function open(item) {
    setSheet('');

    router.push({
      pathname: '/productDetails',

      params: {
        productId: item.id,
      },
    });
  }

  function back() {
    if (lock.current) {
      return;
    }

    if (initialPage !== home) {
      returnToList();
    } else {
      go(home);
    }
  }

  // ==========================================
  // ANDROID BACK BUTTON
  // ==========================================

  useFocusEffect(
    useCallback(() => {
      const subscription =
        BackHandler.addEventListener(
          'hardwareBackPress',
          () => {
            if (lock.current) {
              return true;
            }

            if (page === initialPage) {
              return false;
            }

            setSheet('');
            setFilter(defaults());
            setPage(home);

            return true;
          }
        );

      return () =>
        subscription.remove();
    }, [page, initialPage])
  );

  // ==========================================
  // OPEN POPUP
  // ==========================================

  function show(title, item, fieldKey) {
    if (item) {
      select(item.id);
    }

    setDraft({
      ...filter,

      date: dateKey(),

      reason: reasons[0],

      k: fieldKey,

      v: fieldKey
        ? String(item[fieldKey] ?? '')
        : '',

      qty: '',

      note: '',
    });

    setSheet(title);
  }

  function close() {
    if (!lock.current) {
      setSheet('');
    }
  }

  // ==========================================
  // VALIDATION ERROR HANDLING
  // ==========================================

  function attempt(fn) {
    try {
      fn();
    } catch (err) {
      message(err.message);
    }
  }

  // ==========================================
  // ASYNC ACTION HANDLING
  // ==========================================

  async function run(fn) {
    if (lock.current) {
      return;
    }

    lock.current = true;

    setBusy(true);

    try {
      await fn();
    } catch (err) {
      message(err.message);
    } finally {
      lock.current = false;

      setBusy(false);
    }
  }

  // ==========================================
  // SAVE INVENTORY
  // ==========================================

  function save(next, after) {
    run(async () => {
      await AsyncStorage.setItem(
        key,
        JSON.stringify(next)
      );

      setDb(next);

      setSheet('');

      if (after) {
        after();
      }
    });
  }

  function replace(item, after) {
    save(
      {
        ...db,

        items: db.items.map((existing) =>
          existing.id === item.id
            ? item
            : existing
        ),
      },
      after
    );
  }

  // ==========================================
  // LOADING AND ERROR
  // ==========================================

  if (!db) {
    return (
      <SafeAreaView style={styles.center}>
        {error ? (
          <>
            <T>{error}</T>

            <Btn
              title="Retry"
              onPress={() =>
                reload(retry + 1)
              }
            />
          </>
        ) : (
          <ActivityIndicator
            size="large"
            color={C.green}
          />
        )}
      </SafeAreaView>
    );
  }

  if (
    page === 'Product details' &&
    !p
  ) {
    return (
      <SafeAreaView style={styles.center}>
        <T>
          Product unavailable for this
          account.
        </T>

        <Btn
          title="Back to inventory"
          onPress={returnToList}
        />
      </SafeAreaView>
    );
  }

  // ==========================================
  // CREATE PRODUCT
  // ==========================================

  function create() {
    const same = duplicate(
      db.items,
      form
    );

    if (same) {
      show(
        'Product already exists',
        same
      );

      return;
    }

    const item = product(
      form,
      db.items
    );

    ask(
      'Save product?',

      item.name +
        ' · ' +
        item.sku +
        '\nOpening stock ' +
        item.qty +
        ' ' +
        item.unit +
        '\nSelling price ' +
        money(item.price),

      () => {
        save(
          {
            ...db,

            items: [
              ...db.items,
              item,
            ],
          },

          () => {
            go(home);

            message('Product saved.');
          }
        );
      }
    );
  }

  // ==========================================
  // ARCHIVE PRODUCT
  // ==========================================

  function retire() {
    const item = archive(p);

    ask(
      'Archive ' + p.name + '?',

      'History will be kept read-only.',

      () =>
        replace(item, () =>
          go(home)
        )
    );
  }

  // ==========================================
  // ADD OR REMOVE STOCK
  // ==========================================

  function adjust() {
    const quantity = number(
      draft.qty,
      'quantity'
    );

    const adding =
      sheet === 'Add stock';

    const item = move(
      p,

      adding
        ? quantity
        : -quantity,

      adding
        ? 'Restock'
        : draft.reason,

      draft.date,

      draft.note.trim()
    );

    ask(
      'Confirm ' + p.name,

      draft.date +
        ' · ' +
        (adding
          ? 'Add'
          : draft.reason) +
        ' ' +
        quantity +
        ' ' +
        p.unit +
        '\n' +
        p.qty +
        ' → ' +
        item.qty +
        ' ' +
        p.unit +
        '\n' +
        draft.note,

      () =>
        replace(item, () => {
          if (
            page === 'Add product'
          ) {
            go(home);
          }
        })
    );
  }

  // ==========================================
  // UPDATE PRICE
  // ==========================================

  function updatePrice() {
    const fieldKey = draft.k;

    const value = priceValue(
      fieldKey,
      draft.v
    );

    ask(
      'Update ' +
        prices[fieldKey] +
        '?',

      String(
        p[fieldKey] ?? 'Empty'
      ) +
        ' → ' +
        String(value ?? 'Empty'),

      () =>
        replace({
          ...p,

          [fieldKey]: value,
        })
    );
  }

  // ==========================================
  // CREATE AND UPDATE CATEGORY
  // ==========================================

  function category() {
    const name = draft.v.trim();

    check(
      name &&
        clean(name) !== 'all items' &&
        !db.categories.some(
          (existing) =>
            clean(existing) ===
              clean(name) &&
            existing !== draft.old
        ),

      'Enter a unique category name.'
    );

    const categories = draft.old
      ? db.categories.map((existing) =>
          existing === draft.old
            ? name
            : existing
        )
      : [
          ...db.categories,
          name,
        ];

    const items = db.items.map(
      (item) =>
        draft.old &&
        item.category === draft.old &&
        !item.archived
          ? {
              ...item,
              category: name,
            }
          : item
    );

    save(
      {
        categories,
        items,
      },

      () => {
        if (
          page === 'Add product'
        ) {
          edit({
            category: name,
          });
        }
      }
    );
  }

  // ==========================================
  // REMOVE CATEGORY
  // ==========================================

  function removeCategory(name) {
    check(
      !db.items.some(
        (item) =>
          item.category === name
      ),

      'This category is in use.'
    );

    ask(
      'Remove category?',

      name,

      () =>
        save({
          ...db,

          categories:
            db.categories.filter(
              (existing) =>
                existing !== name
            ),
        })
    );
  }

  // ==========================================
  // DEMO TRANSACTION
  // ==========================================

  function submitCart() {
    check(
      cart.party.trim(),
      'Enter the party name.'
    );

    const lines = [];

    let total = 0;

    let missing = false;

    const purchase =
      cart.type === 'Purchase';

    const items = db.items.map(
      (item) => {
        const input =
          Object.prototype
            .hasOwnProperty.call(
              cart.lines,
              item.id
            )
            ? cart.lines[item.id]
            : '';

        if (!input?.trim()) {
          return item;
        }

        const quantity = number(
          input,
          'quantity for ' + item.name
        );

        const price = purchase
          ? item.cost
          : item.price;

        if (price == null) {
          missing = true;
        }

        total +=
          (price ?? 0) * quantity;

        lines.push(
          item.name +
            ' ' +
            item.pack +
            ' × ' +
            quantity +
            ' ' +
            item.unit
        );

        const updated = move(
          item,

          cart.type === 'Sale'
            ? -quantity
            : quantity,

          cart.type,

          dateKey(),

          cart.party.trim() +
            (cart.type === 'Sale'
              ? ' · ' + cart.mode
              : '')
        );

        updated.rows[
          updated.rows.length - 1
        ].unitPrice = price;

        return updated;
      }
    );

    check(
      lines.length,
      'Enter a product quantity.'
    );

    ask(
      'Confirm demo ' +
        cart.type.toLowerCase() +
        '?',

      cart.party +
        '\n' +
        lines.join('\n') +
        '\n' +
        (missing
          ? 'Priced items only · '
          : 'Subtotal · ') +
        money(total) +
        '\nLocal stock only',

      () =>
        save(
          {
            ...db,
            items,
          },
          () => go(home)
        )
    );
  }

  // ==========================================
  // PDF DOWNLOAD AND SHARE
  // ==========================================

  function download(
    format,
    saveFile
  ) {
    run(async () => {
      const dates = range(
        filter.period,
        filter.from,
        filter.to
      );

      const reportData = report(
        p,
        dates,
        filter.kind
      );

      const result =
        await exportStock(
          user.businessName ||
            user.name ||
            'Aqua Credit',

          p,

          reportData,

          format,

          saveFile
        );

      if (result) {
        message(result);
      }
    });
  }

  // ==========================================
  // SCREEN PROPERTIES
  // ==========================================

  const screenProps = {
    db,
    p,
    page,
    go,
    show,
    open,
    filter,
    patch,
    form,
    edit,
    cart,
    change,

    retire: () =>
      attempt(retire),
  };

  const submit = (title, fn) => (
    <Btn
      title={title}
      disabled={busy}
      onPress={() =>
        attempt(fn)
      }
    />
  );

  // ==========================================
  // ALL POPUPS
  // ==========================================

  function popup() {
    switch (sheet) {
      // ======================================
      // FILTER PRODUCTS
      // ======================================

      case 'Filter products':
        return (
          <>
            <Choices
              label="Sort by"
              options={sorts}
              value={draft.sort}
              set={(sort) =>
                update({ sort })
              }
            />

            {page !==
              'Archived products' && (
              <Choices
                label="Stock"
                options={[
                  'Products',
                  'In stock',
                  'Low stock',
                  'Out of stock',
                ]}
                value={draft.state}
                set={(state) =>
                  update({ state })
                }
              />
            )}

            <Btn
              title="Apply filters"
              onPress={() => {
                patch({
                  sort: draft.sort,
                  state: draft.state,
                });

                close();
              }}
            />

            <Btn
              light
              title="Reset filters"
              onPress={() => {
                setFilter(defaults());

                close();
              }}
            />

            {page === home && (
              <Btn
                light
                title="Archived products"
                onPress={() =>
                  go('Archived products')
                }
              />
            )}
          </>
        );

      // ======================================
      // DUPLICATE PRODUCT
      // ======================================

      case 'Product already exists':
        return (
          <>
            <T bold>
              {p.name} · {p.sku}
            </T>

            <T color={C.muted}>
              {p.pack}
            </T>

            <Btn
              title="View product"
              onPress={() => open(p)}
            />

            {!p.archived && (
              <Btn
                title="Add stock"
                light
                onPress={() =>
                  show('Add stock', p)
                }
              />
            )}
          </>
        );

      // ======================================
      // UNIT SELECTION
      // ======================================

      case 'Choose unit':
        return units.map((unit) => (
          <Btn
            key={unit}
            title={unit}
            light={unit !== form.unit}
            onPress={() => {
              edit({ unit });

              close();
            }}
          />
        ));

      // ======================================
      // CATEGORY SELECTION
      // ======================================

      case 'Choose category':
        return (
          <>
            <Btn
              title="+ New category"
              onPress={() =>
                show('New category')
              }
            />

            {[
              '',
              ...db.categories,
            ].map((categoryName) => (
              <Btn
                key={categoryName}
                title={
                  categoryName ||
                  'No category'
                }
                light={
                  categoryName !==
                  form.category
                }
                onPress={() => {
                  edit({
                    category:
                      categoryName,
                  });

                  close();
                }}
              />
            ))}
          </>
        );

      // ======================================
      // NEW OR RENAME CATEGORY
      // ======================================

      case 'New category':
      case 'Rename category':
        return (
          <>
            <Field
              label="Category name"
              value={draft.v}
              onChangeText={(value) =>
                update({
                  v: value,
                })
              }
            />

            {submit(
              'Save category',
              category
            )}
          </>
        );

      // ======================================
      // UPDATE PRICE
      // ======================================

      case 'Update price':
        return (
          <>
            <T bold>{p.name}</T>

            <T color={C.muted}>
              Current value ·{' '}
              {p[draft.k] ?? '—'}
            </T>

            <Field
              label={prices[draft.k]}
              num
              value={draft.v}
              onChangeText={(value) =>
                update({
                  v: value,
                })
              }
            />

            {submit(
              'Update',
              updatePrice
            )}
          </>
        );

      // ======================================
      // ADD STOCK AND REMOVE STOCK
      // ======================================

      case 'Add stock':
      case 'Remove stock':
        return (
          <>
            <T bold size={17}>
              {p.name}
            </T>

            <T color={C.green}>
              Current stock · {p.qty}{' '}
              {p.unit}
            </T>

            <Day
              label="Date"
              min={p.created}
              value={draft.date}
              set={(date) =>
                update({ date })
              }
            />

            {sheet ===
              'Remove stock' && (
              <Choices
                label="Reason"
                options={reasons}
                value={draft.reason}
                set={(reason) =>
                  update({ reason })
                }
              />
            )}

            <Field
              label={
                'Quantity · ' + p.unit
              }
              num
              value={draft.qty}
              onChangeText={(qty) =>
                update({ qty })
              }
            />

            <Field
              label="Remarks"
              value={draft.note}
              onChangeText={(note) =>
                update({ note })
              }
            />

            {!!Number(draft.qty) && (
              <T
                bold
                size={16}
                color={C.green}
              >
                New balance ·{' '}
                {round(
                  p.qty +
                    Number(draft.qty) *
                      (sheet ===
                      'Add stock'
                        ? 1
                        : -1)
                )}{' '}
                {p.unit}
              </T>
            )}

            {submit(sheet, adjust)}
          </>
        );

      // ======================================
      // STOCK REPORT POPUP
      // ======================================

      case 'Stock report': {
        const dates = range(
          filter.period,
          filter.from,
          filter.to
        );

        const data =
          dates[0] <= dates[1] &&
          dates[1] <= dateKey()
            ? report(
                p,
                dates,
                filter.kind
              )
            : null;

        return (
          <>
            <T bold size={17}>
              {p.name} · {p.sku}
            </T>

            <Dates
              filter={filter}
              patch={patch}
            />

            {/* REPORT SUMMARY */}

            {data ? (
              <View
                style={[
                  card,
                  {
                    backgroundColor:
                      C.green,

                    borderWidth: 0,
                  },
                ]}
              >
                <T color="#C5E7DA">
                  {data.start} → {data.end}
                </T>

                <View style={row}>
                  <View
                    style={{ flex: 1 }}
                  >
                    <T
                      color="#C5E7DA"
                      size={12}
                    >
                      Opening · {p.unit}
                    </T>

                    <T
                      color="#FFFFFF"
                      bold
                      size={22}
                    >
                      {data.opening}
                    </T>
                  </View>

                  <View
                    style={{ flex: 1 }}
                  >
                    <T
                      color="#C5E7DA"
                      size={12}
                    >
                      Closing · {p.unit}
                    </T>

                    <T
                      color="#FFFFFF"
                      bold
                      size={22}
                    >
                      {data.closing}
                    </T>
                  </View>
                </View>

                <T color="#FFFFFF">
                  +{data.added} added
                  {' · '}
                  −{data.removed} deducted
                </T>
              </View>
            ) : (
              <T color={C.red}>
                Choose a valid date range
                ending today or earlier.
              </T>
            )}

            {!!data && (
              <T
                color={C.muted}
                size={13}
              >
                {data.rows.length} matching
                entries. Balances include all
                movements in the selected
                period.
              </T>
            )}

            {/* DOWNLOAD PDF */}

            <Btn
              title={
                busy
                  ? 'Preparing report…'
                  : Platform.OS === 'ios'
                  ? 'Save PDF to Files'
                  : Platform.OS === 'web'
                  ? 'Print / Save as PDF'
                  : 'Download PDF'
              }
              disabled={busy || !data}
              onPress={() =>
                download('pdf', true)
              }
            />

            {/* SHARE PDF */}

            {Platform.OS !== 'web' && (
              <Btn
                light
                title="Share PDF · WhatsApp or other apps"
                disabled={busy || !data}
                onPress={() =>
                  download('pdf', false)
                }
              />
            )}

            {/* DOWNLOAD CSV */}

            <Btn
              light
              title="Download CSV · Excel compatible"
              disabled={busy || !data}
              onPress={() =>
                download('csv', true)
              }
            />
          </>
        );
      }

      default:
        return null;
    }
  }

  // ==========================================
  // SCREEN RENDER
  // ==========================================

  const root = page === home;

  const count = db.items.filter(
    (item) => !item.archived
  ).length;

  const subtitle = root
    ? count +
      ' ' +
      (count === 1
        ? 'product'
        : 'products')
    : 'Aqua Credit';

  return (
    <SafeAreaView
      edges={
        root
          ? ['left', 'right']
          : [
              'left',
              'right',
              'bottom',
            ]
      }
      style={styles.container}
    >
      {/* HEADER */}

      <StockHeader
        page={page}
        subtitle={subtitle}
        busy={busy}
        back={back}
        onArchive={() =>
          go('Archived products')
        }
      />

      {/* KEYBOARD HANDLING */}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
      >
        <ScrollView
          key={page}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            styles.scrollContent
          }
        >
          {/* CATEGORY MANAGEMENT */}

          {page === 'Categories' ? (
            db.categories.map((name) => (
              <View
                key={name}
                style={[card, row]}
              >
                <T
                  bold
                  style={{ flex: 1 }}
                >
                  {name}
                </T>

                <Btn
                  light
                  title="Rename"
                  onPress={() => {
                    setDraft({
                      old: name,
                      v: name,
                    });

                    setSheet(
                      'Rename category'
                    );
                  }}
                />

                <Btn
                  light
                  danger
                  title="Remove"
                  onPress={() =>
                    attempt(() =>
                      removeCategory(name)
                    )
                  }
                />
              </View>
            ))
          ) : (
            <Content {...screenProps} />
          )}
        </ScrollView>

        {/* FIXED BOTTOM ACTION BUTTON */}

        {[
          'Stock Book',
          'Add product',
          'Categories',
          'Select products',
        ].includes(page) && (
          <View
            style={styles.bottomAction}
          >
            {root ? (
              <Btn
                title="+ Add product"
                onPress={() =>
                  go('Add product')
                }
              />
            ) : page === 'Categories' ? (
              <Btn
                title="+ New category"
                onPress={() =>
                  show('New category')
                }
              />
            ) : page === 'Add product' ? (
              submit(
                'Save product',
                create
              )
            ) : (
              submit(
                'Review ' +
                  cart.type.toLowerCase(),
                submitCart
              )
            )}
          </View>
        )}
      </KeyboardAvoidingView>

      {/* BOTTOM NAVIGATION */}

      {root && (
        <BottomNav
          user={user}
          isSubscribed={isSubscribed}
        />
      )}

      {/* COMMON POPUP */}

      {!!sheet && (
        <Sheet
          title={sheet}
          close={close}
        >
          {popup()}

          <Btn
            light
            disabled={busy}
            title="Cancel"
            onPress={close}
          />
        </Sheet>
      )}
    </SafeAreaView>
  );
}

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },

  muted: {
    color: C.muted,
  },

  primary: {
    padding: 14,
  },

  primaryText: {
    color: C.green,
    fontWeight: '700',
  },

  scrollContent: {
    gap: 13,
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: 28,
  },

  // ==========================================
  // HEADER
  // ==========================================

  headerGradient: {
    paddingBottom: 20,

    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,

    shadowColor: '#0A4D3C',

    shadowOffset: {
      width: 0,
      height: 4,
    },

    shadowOpacity: 0.22,
    shadowRadius: 12,

    elevation: 8,
  },

  header: {
    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  headerSlot: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },

  headerButton: {
    width: 40,
    height: 40,

    borderRadius: 20,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor:
      'rgba(255,255,255,0.15)',

    borderWidth: 1,

    borderColor:
      'rgba(255,255,255,0.2)',
  },

  headerCenter: {
    flex: 1,

    alignItems: 'center',

    paddingHorizontal: 8,
  },

  headerTitle: {
    fontSize: 20,

    fontWeight: '800',

    color: '#FFFFFF',

    textAlign: 'center',

    letterSpacing: 0.5,
  },

  headerSubtitle: {
    fontSize: 11,

    color:
      'rgba(255,255,255,0.85)',

    textAlign: 'center',

    marginTop: 2,
  },

  // ==========================================
  // FIXED ACTION BUTTON
  // ==========================================

  bottomAction: {
    padding: 12,

    backgroundColor: C.white,

    borderTopWidth: 1,

    borderTopColor: C.border,
  },

  // ==========================================
  // BOTTOM NAVIGATION
  // ==========================================

  nav: {
    backgroundColor: C.white,

    borderTopWidth: 1,

    borderTopColor: C.border,

    paddingTop: 8,

    paddingHorizontal: 12,

    flexDirection: 'row',
  },

  navItem: {
    flex: 1,

    alignItems: 'center',

    gap: 2,
  },

  navIcon: {
    width: 36,

    height: 36,

    borderRadius: 18,

    backgroundColor: C.bg,

    alignItems: 'center',

    justifyContent: 'center',
  },

  navText: {
    fontSize: 10,

    color: C.muted,

    fontWeight: '500',
  },
});