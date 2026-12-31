import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLLECTIONS,
  PRODUCTS,
  formatPrice,
  getBlackEditionProduct,
  getClassicProducts,
  getDefaultVariant,
} from './catalog';
import { SERVER_VARIANTS } from '../../server/orderService';

test('catalog products and variants stay in exact sync with server pricing', () => {
  assert.equal(PRODUCTS.length, 7);
  assert.equal(COLLECTIONS.length, 8);
  assert.equal(getClassicProducts().length, 6);
  assert.equal(getBlackEditionProduct()?.handle, 'mysore-noir');

  const seenHandles = new Set<string>();
  const seenSkus = new Set<string>();

  for (const product of PRODUCTS) {
    assert.equal(seenHandles.has(product.handle), false, `Duplicate handle: ${product.handle}`);
    seenHandles.add(product.handle);

    const def = getDefaultVariant(product);
    assert.equal(def.size, '50 ml');

    for (const variant of product.variants) {
      assert.equal(seenSkus.has(variant.sku), false, `Duplicate SKU: ${variant.sku}`);
      seenSkus.add(variant.sku);

      const serverVariant = SERVER_VARIANTS[variant.id];
      assert.ok(serverVariant, `Missing server variant for ${variant.id}`);
      assert.equal(serverVariant.price, variant.price);
      assert.equal(serverVariant.sku, variant.sku);
      assert.equal(serverVariant.imageUrl, product.imageUrl);
    }
  }
});

test('formatPrice formats INR cleanly', () => {
  assert.equal(formatPrice(1999), '₹1,999');
  assert.equal(formatPrice(2999), '₹2,999');
  assert.equal(formatPrice(149), '₹149');
});
