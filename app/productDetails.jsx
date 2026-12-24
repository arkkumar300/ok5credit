import React from 'react';

import { View } from 'react-native';

import {
  Download,
} from 'lucide-react-native';

import {
  useLocalSearchParams,
} from 'expo-router';

import StockScreen from '../lib/StockScreen';

import {
  C,
  T,
  row,
  card,
  money,
  Btn,
} from '../lib/stockUI';

import {
  range,
  report,
} from '../lib/stockBook';

import {
  prices,
  status,
} from '../lib/stockOptions';

import {
  Dates,
} from '../lib/stockViews';

// ============================================
// PRODUCT DETAILS SCREEN
// ============================================

export default function ProductDetails() {
  const { productId } =
    useLocalSearchParams();

  return (
    <StockScreen
      initialPage="Product details"
      productId={productId}
      content={Details}
    />
  );
}

// ============================================
// PRODUCT DETAILS CONTENT
// ============================================

function Details(props) {
  const {
    p,
    show,
    filter,
    patch,
    retire,
  } = props;

  // ==========================================
  // DATE FILTER
  // ==========================================

  const dates = range(
    filter.period,
    filter.from,
    filter.to
  );

  const result =
    dates[0] <= dates[1]
      ? report(
          p,
          dates,
          filter.kind
        )
      : null;

  return (
    <>
      {/* ==================================== */}
      {/* PRODUCT BASIC INFORMATION */}
      {/* ==================================== */}

      <View style={card}>
        <T
          bold
          size={23}
          color={C.text}
        >
          {p.name}
        </T>

        <T
          color={C.muted}
          size={13}
        >
          {[
            p.sku,
            p.pack,
            p.category,
            p.unit,
          ]
            .filter(Boolean)
            .join(' · ')}
        </T>

        {/* CURRENT STOCK */}

        <View
          style={{
            backgroundColor: C.pale,
            padding: 16,
            borderRadius: 14,
            gap: 6,
          }}
        >
          <T
            size={13}
            color={C.green}
          >
            Available stock
          </T>

          <T
            size={25}
            bold
            color={C.green}
          >
            {p.qty} {p.unit}
          </T>

          <T
            color={C.muted}
            size={12}
          >
            {p.archived
              ? 'Archived · Read only'
              : status(p) +
                ' · Low at ' +
                p.low +
                ' · Priority ' +
                p.priority}
          </T>
        </View>

        {/* ==================================== */}
        {/* PRICING DETAILS */}
        {/* ==================================== */}

        <T
          size={17}
          bold
          color={C.text}
        >
          Pricing details
        </T>

        {Object.entries(prices).map(
          ([key, label]) => {
            const isPercentage = [
              'gst',
              'cess',
            ].includes(key);

            const displayValue =
              p[key] == null
                ? '—'
                : isPercentage
                ? p[key] + '%'
                : money(p[key]);

            return (
              <View
                key={key}
                style={[
                  row,
                  {
                    paddingVertical: 4,
                  },
                ]}
              >
                <T
                  style={{
                    flex: 1,
                  }}
                  size={14}
                >
                  {label.replace(
                    / *\(.*$/,
                    ''
                  )}
                </T>

                <T
                  bold
                  size={14}
                >
                  {displayValue}
                </T>

                {!p.archived && (
                  <Btn
                    light
                    title="Update"
                    onPress={() =>
                      show(
                        'Update price',
                        p,
                        key
                      )
                    }
                  />
                )}
              </View>
            );
          }
        )}

        {/* ==================================== */}
        {/* STOCK ACTION BUTTONS */}
        {/* ==================================== */}

        {!p.archived && (
          <View style={row}>
            <Btn
              danger
              light
              flex
              title="Remove / damaged"
              onPress={() =>
                show('Remove stock', p)
              }
            />

            <Btn
              flex
              title="+ Add stock"
              onPress={() =>
                show('Add stock', p)
              }
            />
          </View>
        )}
      </View>

      {/* ==================================== */}
      {/* STOCK HISTORY */}
      {/* ==================================== */}

      <View style={card}>
        <View style={row}>
          <T
            bold
            size={18}
            style={{
              flex: 1,
            }}
          >
            Stock history
          </T>

          {/* PDF REPORT BUTTON */}

          <Btn
            light
            title="PDF report"
            icon={
              <Download
                size={16}
                color={C.green}
              />
            }
            onPress={() =>
              show('Stock report')
            }
          />
        </View>

        {/* DATE AND MOVEMENT FILTER */}

        <Dates
          filter={filter}
          patch={patch}
        />

        {/* INVALID DATE RANGE */}

        {!result ? (
          <T color={C.red}>
            End date must follow the start
            date.
          </T>
        ) : (
          <>
            {/* ================================= */}
            {/* STOCK SUMMARY */}
            {/* ================================= */}

            <View
              style={{
                backgroundColor: C.pale,
                borderRadius: 14,
                padding: 14,
                gap: 12,
              }}
            >
              <View style={row}>
                <View
                  style={{
                    flex: 1,
                    gap: 4,
                  }}
                >
                  <T
                    size={12}
                    color={C.muted}
                  >
                    Opening stock
                  </T>

                  <T
                    bold
                    size={18}
                    color={C.green}
                  >
                    {result.opening}
                  </T>
                </View>

                <View
                  style={{
                    flex: 1,
                    gap: 4,
                  }}
                >
                  <T
                    size={12}
                    color={C.muted}
                  >
                    Closing stock
                  </T>

                  <T
                    bold
                    size={18}
                    color={C.green}
                  >
                    {result.closing}
                  </T>
                </View>
              </View>

              <View style={row}>
                <View style={{ flex: 1 }}>
                  <T
                    size={12}
                    color={C.muted}
                  >
                    Added stock
                  </T>

                  <T
                    bold
                    color={C.green}
                  >
                    +{result.added}
                  </T>
                </View>

                <View style={{ flex: 1 }}>
                  <T
                    size={12}
                    color={C.muted}
                  >
                    Deducted stock
                  </T>

                  <T
                    bold
                    color={C.red}
                  >
                    −{result.removed}
                  </T>
                </View>
              </View>
            </View>

            {/* EMPTY HISTORY */}

            {!result.rows.length && (
              <T
                color={C.muted}
                size={14}
              >
                No movements found.
              </T>
            )}

            {/* ================================= */}
            {/* TRANSACTION HISTORY LIST */}
            {/* ================================= */}

            {result.rows
              .slice()
              .reverse()
              .map((transaction, index) => {
                const positive =
                  transaction.delta > 0;

                return (
                  <View
                    key={index}
                    style={[
                      row,
                      {
                        paddingTop: 12,
                        borderTopColor:
                          C.border,
                        borderTopWidth: 1,
                      },
                    ]}
                  >
                    {/* LEFT INFORMATION */}

                    <View
                      style={{
                        flex: 1,
                        gap: 4,
                      }}
                    >
                      <T
                        bold
                        size={15}
                      >
                        {transaction.type}
                      </T>

                      {!!transaction.note && (
                        <T
                          size={14}
                          color={C.text}
                        >
                          {transaction.note}
                        </T>
                      )}

                      <T
                        size={12}
                        color={C.muted}
                      >
                        {transaction.date}
                      </T>
                    </View>

                    {/* RIGHT QUANTITY */}

                    <View
                      style={{
                        alignItems:
                          'flex-end',
                        gap: 5,
                      }}
                    >
                      <T
                        bold
                        size={16}
                        color={
                          transaction.delta < 0
                            ? C.red
                            : C.green
                        }
                      >
                        {positive ? '+' : ''}
                        {transaction.delta}
                      </T>

                      <T
                        size={12}
                        color={C.muted}
                      >
                        Balance{' '}
                        {transaction.balance}
                      </T>
                    </View>
                  </View>
                );
              })}
          </>
        )}
      </View>

      {/* ==================================== */}
      {/* ARCHIVE PRODUCT */}
      {/* ==================================== */}

      {!p.archived && (
        <Btn
          danger
          light
          title="Archive product"
          onPress={retire}
        />
      )}
    </>
  );
}