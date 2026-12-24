import React from 'react';

import { View } from 'react-native';

import StockScreen from '../lib/StockScreen';

import {
  C,
  T,
  card,
  Btn,
  Field,
} from '../lib/stockUI';

import {
  clean,
} from '../lib/stockBook';

import {
  prices,
} from '../lib/stockOptions';

// ============================================
// ADD PRODUCT SCREEN
// ============================================

export default function AddProduct() {
  return (
    <StockScreen
      initialPage="Add product"
      content={NewProduct}
    />
  );
}

// ============================================
// ADD PRODUCT FORM
// ============================================

function NewProduct(props) {
  const {
    form,
    edit,
    db,
    show,
    open,
  } = props;

  // ==========================================
  // REUSABLE INPUT
  // ==========================================

  function input(
    key,
    label,
    num = false
  ) {
    return (
      <Field
        key={key}
        label={label}
        num={num}
        value={form[key]}
        onChangeText={(value) =>
          edit({
            [key]: value,
          })
        }
      />
    );
  }

  // ==========================================
  // PRODUCT AUTO SUGGESTION
  // ==========================================

  const matches = clean(form.name)
    ? db.items
        .filter((product) =>
          clean(product.name).includes(
            clean(form.name)
          )
        )
        .slice(0, 5)
    : [];

  return (
    <>
      {/* ==================================== */}
      {/* PRODUCT INFORMATION */}
      {/* ==================================== */}

      <View style={card}>
        <T
          size={18}
          bold
          color={C.text}
        >
          Product information
        </T>

        <T
          size={12}
          color={C.muted}
        >
          Enter the basic product details.
        </T>

        {/* PRODUCT NAME */}

        {input(
          'name',
          'Product name *'
        )}

        {/* AUTO SUGGESTIONS */}

        {matches.length > 0 && (
          <T
            size={12}
            color={C.muted}
          >
            Existing products · Tap to view
          </T>
        )}

        {matches.map((product) => (
          <Btn
            light
            key={product.id}
            title={[
              product.name,
              product.pack,
              product.sku,
              product.archived
                ? 'Archived'
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}
            onPress={() =>
              open(product)
            }
          />
        ))}

        {/* ITEM CODE */}

        {input(
          'sku',
          'Item code / SKU *'
        )}

        {/* PACKING SIZE */}

        {input(
          'pack',
          'Packing size · e.g. 25 kg'
        )}

        {/* CATEGORY SELECTION */}

        <T
          bold
          size={13}
        >
          Category
        </T>

        <Btn
          light
          title={
            form.category ||
            'Select category (optional)'
          }
          onPress={() =>
            show('Choose category')
          }
        />

        {/* UNIT SELECTION */}

        <T
          bold
          size={13}
        >
          Unit *
        </T>

        <Btn
          light
          title={
            form.unit ||
            'Select unit'
          }
          onPress={() =>
            show('Choose unit')
          }
        />
      </View>

      {/* ==================================== */}
      {/* STOCK AND PRICING */}
      {/* ==================================== */}

      <View style={card}>
        <T
          bold
          size={18}
          color={C.text}
        >
          Stock and pricing
        </T>

        {/* OPENING STOCK */}

        {input(
          'qty',
          'Opening quantity * · ' +
            form.unit,
          true
        )}

        {/* LOW STOCK ALERT */}

        {input(
          'low',
          'Low stock alert · ' +
            form.unit,
          true
        )}

        <View
          style={{
            backgroundColor: C.pale,
            padding: 12,
            borderRadius: 12,
          }}
        >
          <T
            color={C.green}
            size={12}
          >
            Enter prices per selected unit.
            Fields marked * are required.
          </T>
        </View>

        {/* PURCHASE PRICE */}
        {/* SELLING PRICE */}
        {/* MRP */}
        {/* GST */}
        {/* CESS */}

        {Object.entries(prices).map(
          ([key, label]) =>
            input(
              key,
              label,
              true
            )
        )}
      </View>

      {/* ==================================== */}
      {/* PRODUCT PRIORITY */}
      {/* ==================================== */}

      <View style={card}>
        <T
          bold
          size={18}
          color={C.text}
        >
          Display priority
        </T>

        {input(
          'priority',
          'Priority number · 1 to 1000',
          true
        )}

        <T
          color={C.muted}
          size={12}
        >
          Lower numbers appear first in
          the product list. Default priority
          is 1000.
        </T>
      </View>
    </>
  );
}