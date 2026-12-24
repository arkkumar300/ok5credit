import React from 'react';

import {
  View,
  TouchableOpacity,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';

import {
  SlidersHorizontal,
  ChevronRight,
} from 'lucide-react-native';

import StockScreen from '../lib/StockScreen';

import {
  C,
  T,
  row,
  card,
  money,
  Btn,
  Field,
  Choices,
} from '../lib/stockUI';

import { clean } from '../lib/stockBook';

import { status } from '../lib/stockOptions';

// ============================================
// INVENTORY HOME SCREEN
// ============================================

export default function Inventory() {
  return (
    <StockScreen
      initialPage="Stock Book"
      content={InventoryList}
    />
  );
}

// ============================================
// INVENTORY LIST
// ============================================

function InventoryList(props) {
  const {
    db,
    page,
    go,
    open,
    show,
    filter,
    patch,
    cart,
    change,
  } = props;

  const pick = page === 'Select products';

  const archive = page === 'Archived products';

  // ==========================================
  // ACTIVE PRODUCTS
  // ==========================================

  const active = db.items.filter(
    (product) => !product.archived
  );

  // ==========================================
  // PRODUCTS WITHOUT PURCHASE PRICE
  // ==========================================

  const missing = active.filter(
    (product) =>
      product.qty > 0 &&
      product.cost == null
  ).length;

  // ==========================================
  // TOTAL STOCK VALUE
  // ==========================================

  const total = active.reduce(
    (sum, product) =>
      sum +
      product.qty * (product.cost ?? 0),
    0
  );

  // ==========================================
  // SEARCH AND FILTER PRODUCTS
  // ==========================================

  const list = db.items.filter((product) => {
    const matchesArchive =
      !!product.archived === archive;

    const searchText = clean(
      [
        product.name,
        product.sku,
        product.pack,
      ].join(' ')
    );

    const matchesSearch =
      searchText.includes(clean(filter.q));

    const matchesCategory =
      filter.cat === 'All items' ||
      filter.cat === product.category;

    const matchesStatus =
      filter.state === 'Products' ||
      status(product) === filter.state;

    return (
      matchesArchive &&
      matchesSearch &&
      matchesCategory &&
      matchesStatus
    );
  });

  // ==========================================
  // SORT PRODUCTS
  // ==========================================

  list.sort((a, b) => {
    if (filter.sort.startsWith('Name')) {
      return (
        a.name.localeCompare(b.name) *
        (filter.sort.endsWith('Z') ? 1 : -1)
      );
    }

    return (
      (a.priority - b.priority) *
      (filter.sort.endsWith('↑') ? 1 : -1)
    );
  });

  // ==========================================
  // DASHBOARD SUMMARY CARDS
  // ==========================================

  const summaryCards = [
    'Products',
    'Low stock',
    'Out of stock',
  ];

  const summaryColors = [
    '#FFFFFF',
    '#FFDC82',
    '#FFADAA',
  ];

  return (
    <>
      {/* ==================================== */}
      {/* STOCK VALUE DASHBOARD */}
      {/* ==================================== */}

      {!pick && !archive && (
        <>
          <LinearGradient
            colors={[
              C.green,
              C.green2,
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              card,
              {
                borderWidth: 0,
                padding: 19,
                borderRadius: 22,
              },
            ]}
          >
            <T
              color="#B8DFCE"
              size={14}
            >
              Total stock value · Purchase cost
            </T>

            <T
              color="#FFFFFF"
              bold
              size={32}
            >
              {money(total)}
            </T>

            {missing > 0 && (
              <T
                color="#FFE7A7"
                size={12}
              >
                {missing} unpriced product(s)
                excluded
              </T>
            )}

            {/* SUMMARY COUNTS */}

            <View
              style={[
                row,
                {
                  marginTop: 6,
                },
              ]}
            >
              {summaryCards.map(
                (name, index) => {
                  const count =
                    index === 0
                      ? active.length
                      : active.filter(
                          (product) =>
                            status(product) ===
                            name
                        ).length;

                  const selected =
                    filter.state === name;

                  return (
                    <TouchableOpacity
                      key={name}
                      activeOpacity={0.8}
                      onPress={() =>
                        patch({
                          state: name,
                          q: '',
                          cat: 'All items',
                        })
                      }
                      style={{
                        flex: 1,
                        padding: 8,
                        borderRadius: 12,

                        backgroundColor:
                          selected
                            ? '#FFFFFF32'
                            : '#FFFFFF12',
                      }}
                    >
                      <T
                        size={21}
                        bold
                        color={
                          summaryColors[index]
                        }
                      >
                        {count}
                      </T>

                      <T
                        size={11}
                        color="#FFFFFF"
                      >
                        {name}
                      </T>
                    </TouchableOpacity>
                  );
                }
              )}
            </View>
          </LinearGradient>

          {/* ==================================== */}
          {/* QUICK ACTION BUTTONS */}
          {/* ==================================== */}

          <View style={row}>
            <Btn
              title="Demo transaction"
              flex
              onPress={() =>
                go('Select products')
              }
            />

            <Btn
              title="Categories"
              light
              flex
              onPress={() =>
                go('Categories')
              }
            />
          </View>
        </>
      )}

      {/* ==================================== */}
      {/* DEMO PRODUCT SELECTION */}
      {/* ==================================== */}

      {pick && (
        <View style={card}>
          <Choices
            options={[
              'Sale',
              'Customer return',
              'Purchase',
            ]}
            value={cart.type}
            set={(type) =>
              change({ type })
            }
          />

          {cart.type === 'Sale' && (
            <Choices
              options={[
                'Credit',
                'Cash',
              ]}
              value={cart.mode}
              set={(mode) =>
                change({ mode })
              }
            />
          )}

          <Field
            label={
              cart.type === 'Purchase'
                ? 'Supplier *'
                : 'Customer *'
            }
            value={cart.party}
            onChangeText={(party) =>
              change({ party })
            }
          />

          <T
            color={C.muted}
            size={12}
          >
            Practice only. This changes local
            stock and leaves live ledgers
            untouched.
          </T>
        </View>
      )}

      {/* ==================================== */}
      {/* SEARCH PRODUCT */}
      {/* ==================================== */}

      <Field
        placeholder="Search name, code or pack"
        value={filter.q}
        onChangeText={(q) =>
          patch({ q })
        }
      />

      {/* ==================================== */}
      {/* CATEGORY FILTER */}
      {/* ==================================== */}

      <Choices
        options={[
          'All items',
          ...db.categories,
        ]}
        value={filter.cat}
        set={(cat) =>
          patch({ cat })
        }
      />

      {/* ==================================== */}
      {/* PRODUCT COUNT AND SORT BUTTON */}
      {/* ==================================== */}

      <View style={row}>
        <T
          bold
          size={16}
          style={{
            flex: 1,
          }}
        >
          {filter.state} · {list.length}
        </T>

        <Btn
          light
          title={filter.sort}
          icon={
            <SlidersHorizontal
              color={C.green}
              size={16}
            />
          }
          onPress={() =>
            show('Filter products')
          }
        />
      </View>

      {/* ==================================== */}
      {/* EMPTY PRODUCT STATE */}
      {/* ==================================== */}

      {!list.length && (
        <View
          style={[
            card,
            {
              alignItems: 'center',
              paddingVertical: 32,
            },
          ]}
        >
          <T
            bold
            size={16}
            color={C.text}
          >
            No matching products
          </T>

          <T
            color={C.muted}
            size={13}
          >
            Try clearing your filters.
          </T>

          <Btn
            light
            title="Clear filters"
            onPress={() =>
              patch({
                q: '',
                cat: 'All items',
                state: 'Products',
              })
            }
          />
        </View>
      )}

      {/* ==================================== */}
      {/* PRODUCT LIST */}
      {/* ==================================== */}

      {list.map((product) => {
        const currentStatus =
          status(product);

        const color = archive
          ? C.muted
          : !product.qty
          ? C.red
          : product.qty <= product.low
          ? C.amber
          : C.green;

        const stripColor =
          color === C.amber
            ? '#E9B328'
            : color;

        return (
          <View
            key={product.id}
            style={[
              card,
              {
                borderLeftColor:
                  stripColor,

                borderLeftWidth: 5,
              },
            ]}
          >
            {/* PRODUCT INFORMATION */}

            <TouchableOpacity
              disabled={pick}
              activeOpacity={0.8}
              onPress={() =>
                open(product)
              }
              style={row}
            >
              {/* LEFT SIDE */}

              <View
                style={{
                  flex: 1,
                  gap: 5,
                }}
              >
                <T
                  bold
                  size={16}
                  color={C.text}
                >
                  {product.name}
                </T>

                <T
                  size={12}
                  color={C.muted}
                >
                  {[
                    product.sku,
                    product.pack,
                    product.category,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </T>

                <T
                  size={12}
                  color={C.muted}
                >
                  Unit · {product.unit}
                </T>
              </View>

              {/* RIGHT SIDE STOCK */}

              <View
                style={{
                  alignItems: 'flex-end',
                  maxWidth: '42%',
                  gap: 5,
                }}
              >
                <T
                  bold
                  size={16}
                  color={C.text}
                >
                  {product.qty}{' '}
                  {product.unit}
                </T>

                <T
                  color={color}
                  size={12}
                >
                  {archive
                    ? 'Archived'
                    : currentStatus}
                </T>
              </View>

              {/* NAVIGATION ICON */}

              {!pick && (
                <ChevronRight
                  size={17}
                  color={C.muted}
                />
              )}
            </TouchableOpacity>

            {/* ================================= */}
            {/* PRODUCT QUANTITY SELECTION */}
            {/* ================================= */}

            {pick ? (
              <Field
                num
                label={
                  'Quantity · ' +
                  money(
                    cart.type === 'Purchase'
                      ? product.cost
                      : product.price
                  ) +
                  ' / ' +
                  product.unit
                }
                value={
                  Object.prototype
                    .hasOwnProperty.call(
                      cart.lines,
                      product.id
                    )
                    ? cart.lines[product.id]
                    : ''
                }
                onChangeText={(value) =>
                  change({
                    lines: {
                      ...cart.lines,
                      [product.id]: value,
                    },
                  })
                }
              />
            ) : (
              !archive && (
                <Btn
                  light
                  title="+ Add stock"
                  onPress={() =>
                    show(
                      'Add stock',
                      product
                    )
                  }
                />
              )
            )}
          </View>
        );
      })}
    </>
  );
}