import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INDIAN_STATES,
  inferStateFromPincode,
  normalizeIndianStateName,
  validateIndianPincodeForState,
} from './indiaPincodes';

test('INDIAN_STATES covers all 36 Indian states and union territories', () => {
  assert.equal(INDIAN_STATES.length, 36);
});

test('validateIndianPincodeForState catches regional mismatches and accepts valid ranges', () => {
  // Known mismatch example from storefront audit
  const badTripura = validateIndianPincodeForState('600089', 'Tripura');
  assert.equal(badTripura.ok, false);
  if (!badTripura.ok) {
    assert.equal(badTripura.error, 'Enter a valid postal code for Tripura');
  }

  // Valid Mumbai, Maharashtra
  assert.deepEqual(validateIndianPincodeForState('400050', 'Maharashtra'), { ok: true });
  // Valid Hyderabad, Telangana vs Visakhapatnam, Andhra Pradesh
  assert.deepEqual(validateIndianPincodeForState('500034', 'Telangana'), { ok: true });
  assert.equal(validateIndianPincodeForState('500034', 'Andhra Pradesh').ok, false);
  assert.deepEqual(validateIndianPincodeForState('530001', 'Andhra Pradesh'), { ok: true });
  // Valid Leh, Ladakh
  assert.deepEqual(validateIndianPincodeForState('194101', 'Ladakh'), { ok: true });
  // Valid Pondicherry alias normalization
  assert.deepEqual(validateIndianPincodeForState('605001', 'Pondicherry'), { ok: true });
  // Invalid lengths & prefixes
  assert.equal(validateIndianPincodeForState('4000', 'Maharashtra').ok, false);
  assert.equal(validateIndianPincodeForState('012345', 'Delhi').ok, false);
});

test('inferStateFromPincode and normalizeIndianStateName resolve aliases cleanly', () => {
  assert.equal(normalizeIndianStateName('NCT of Delhi'), 'Delhi');
  assert.equal(normalizeIndianStateName('Orissa'), 'Odisha');
  assert.equal(normalizeIndianStateName('Pondicherry'), 'Puducherry');
  assert.equal(inferStateFromPincode('400050'), 'Maharashtra');
  assert.equal(inferStateFromPincode('110001'), 'Delhi');
  assert.equal(inferStateFromPincode('560001'), 'Karnataka');
});
