import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  BOMBAY_LAB_NAME,
  computeInclusiveGst,
  computeOrderTotals,
  createBombayLabAcceptance,
  createSignedOrderToken,
  evaluateDiscount,
  isSafeOrderNumber,
  resolveOrdersFilePath,
  signPaymentPayload,
  validateBillingAddress,
  validateShippingInput,
  verifyRazorpaySignature,
  verifySignedOrderToken,
} from './orderService';

test('computeOrderTotals derives authoritative server prices, discounts, and shipping fee', () => {
  const underThreshold = computeOrderTotals([{ variantId: 'mm-50', quantity: 1 }]);
  assert.equal(underThreshold.ok, true);
  if (underThreshold.ok) {
    assert.equal(underThreshold.subtotal, 1999);
    assert.equal(underThreshold.shippingFee, 149);
    assert.equal(underThreshold.total, 2148);
    assert.equal(underThreshold.amountPaise, 214800);
    assert.ok(underThreshold.taxIncluded > 0);
  }

  const withDiscount = computeOrderTotals([{ variantId: 'mm-50', quantity: 1 }], 'GITT10');
  assert.equal(withDiscount.ok, true);
  if (withDiscount.ok) {
    assert.equal(withDiscount.discountCode, 'GITT10');
    assert.equal(withDiscount.discountAmount, 200);
    assert.equal(withDiscount.total, 1999 - 200 + 149);
  }

  const freeShipping = computeOrderTotals([
    { variantId: 'mn-100', quantity: 1 },
    { variantId: 'mm-30', quantity: 1 },
  ]);
  assert.equal(freeShipping.ok, true);
  if (freeShipping.ok) {
    assert.equal(freeShipping.subtotal, 5098);
    assert.equal(freeShipping.shippingFee, 0);
    assert.equal(freeShipping.total, 5098);
  }

  assert.equal(computeOrderTotals([{ variantId: 'invalid', quantity: 1 }]).ok, false);
  assert.equal(computeInclusiveGst(1180), 180);
});

test('evaluateDiscount enforces minimum thresholds and rejects unknown codes', () => {
  const flatOk = evaluateDiscount('BOMBAY500', 3200, 0);
  assert.equal(flatOk.ok, true);
  if (flatOk.ok) assert.equal(flatOk.discountAmount, 500);

  assert.equal(evaluateDiscount('BOMBAY500', 1999, 149).ok, false);
  assert.equal(evaluateDiscount('FAKECODE', 5000, 0).ok, false);

  const freeShip = evaluateDiscount('FREESHIP', 1500, 149);
  assert.equal(freeShip.ok, true);
  if (freeShip.ok) assert.equal(freeShip.shippingFee, 0);
});

test('validateShippingInput and validateBillingAddress enforce Indian PIN-to-state rules', () => {
  const bad = validateShippingInput({
    fullName: 'Riya Sen',
    email: 'riya@example.com',
    phone: '+91 98200 11223',
    address: '14 Carter Road',
    city: 'Mumbai',
    state: 'Tripura',
    postalCode: '600089',
  });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.error, 'Enter a valid postal code for Tripura');

  const good = validateShippingInput({
    fullName: 'Riya Sen',
    email: 'RIYA@Example.com',
    phone: '+91 98200 11223',
    address: '14 Carter Road',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400050',
  });
  assert.equal(good.ok, true);
  if (good.ok) assert.equal(good.shipping.email, 'riya@example.com');

  const badBill = validateBillingAddress({
    fullName: 'Riya Sen',
    address: 'MG Road',
    city: 'Bengaluru',
    state: 'Delhi',
    postalCode: '560001',
  });
  assert.equal(badBill.ok, false);
});

test('createSignedOrderToken, verifySignedOrderToken, and Razorpay HMAC checks work securely', () => {
  const secret = 'unit_test_secret_key';
  const payload = { orderNumber: 'ZT-1045', total: 2299, labName: BOMBAY_LAB_NAME };
  const token = createSignedOrderToken(payload, secret);
  assert.deepEqual(verifySignedOrderToken(token, secret), payload);
  assert.equal(verifySignedOrderToken(`${token.slice(0, -1)}X`, secret), null);

  const sig = signPaymentPayload('order_1', 'pay_1', secret);
  assert.equal(verifyRazorpaySignature('order_1', 'pay_1', sig, secret), true);
  assert.equal(verifyRazorpaySignature('order_1', 'pay_2', sig, secret), false);

  const accepted = createBombayLabAcceptance('ZT-1041', new Date('2026-12-30T12:00:00Z'));
  assert.equal(accepted.status, 'Accepted');
  assert.equal(accepted.labBatchCode, 'BL-2612-1041');
  assert.equal(isSafeOrderNumber('ZT-1041'), true);
  assert.equal(isSafeOrderNumber('../etc/passwd'), false);
  assert.ok(resolveOrdersFilePath('/app/applet').startsWith(path.resolve('/app/applet') + path.sep));
});
