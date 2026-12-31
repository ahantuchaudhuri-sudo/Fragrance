import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COUNTRY_DIAL_CODES,
  DEFAULT_INDIA_DIAL,
  applyCountryDialCode,
  clampPhoneContactInput,
  detectCountryFromDialPrefix,
  detectCountryFromLeadingDigits,
  isLikelyPhoneInput,
  validatePhoneNumber,
} from './countryDialCodes';

const UK = COUNTRY_DIAL_CODES.find((c) => c.iso === 'GB')!;
const US = COUNTRY_DIAL_CODES.find((c) => c.iso === 'US')!;

test('isLikelyPhoneInput separates email addresses from phone numbers', () => {
  assert.equal(isLikelyPhoneInput('riya@example.com'), false);
  assert.equal(isLikelyPhoneInput('9820011223'), true);
  assert.equal(isLikelyPhoneInput('+91 98200 11223'), true);
  assert.equal(isLikelyPhoneInput('971'), true);
  assert.equal(isLikelyPhoneInput(''), false);
});

test('detectCountryFromDialPrefix and applyCountryDialCode format phone numbers accurately', () => {
  assert.equal(detectCountryFromDialPrefix('+91 98200 11223')?.iso, 'IN');
  assert.equal(detectCountryFromDialPrefix('+44 7700 900077')?.iso, 'GB');
  assert.equal(detectCountryFromDialPrefix('9820011223'), null);
  assert.equal(applyCountryDialCode('9820011223', DEFAULT_INDIA_DIAL), '+91 9820011223');
});

test('clampPhoneContactInput blocks the 11th digit while leaving emails untouched', () => {
  assert.equal(clampPhoneContactInput('98765432109'), '9876543210');
  assert.equal(clampPhoneContactInput('987654321099'), '9876543210');
  assert.equal(clampPhoneContactInput('+91 98765432109'), '+91 9876543210');
  assert.equal(clampPhoneContactInput('+44 07700900077'), '+44 0770090007');
  assert.equal(clampPhoneContactInput('verylongemailaddress12345@example.com'), 'verylongemailaddress12345@example.com');
});

test('detectCountryFromLeadingDigits auto-detects country from 3 digits without + while preserving Indian mobiles', () => {
  assert.equal(detectCountryFromLeadingDigits('971')?.iso, 'AE');
  assert.equal(detectCountryFromLeadingDigits('966')?.iso, 'SA');
  assert.equal(detectCountryFromLeadingDigits('977')?.iso, 'NP');
  assert.equal(detectCountryFromLeadingDigits('880')?.iso, 'BD');
  assert.equal(detectCountryFromLeadingDigits('447')?.iso, 'GB');
  assert.equal(detectCountryFromLeadingDigits('336')?.iso, 'FR');
  assert.equal(detectCountryFromLeadingDigits('987'), null);
  assert.equal(detectCountryFromLeadingDigits('650'), null);
  assert.equal(detectCountryFromLeadingDigits('812'), null);
  assert.equal(detectCountryFromLeadingDigits('+65 91234567')?.iso, 'SG');
});

test('validatePhoneNumber enforces 6-9 start for India and 0-9 start for other countries', () => {
  assert.equal(validatePhoneNumber('9876543210', DEFAULT_INDIA_DIAL).ok, true);
  assert.equal(validatePhoneNumber('6123456789', DEFAULT_INDIA_DIAL).ok, true);
  assert.equal(validatePhoneNumber('5876543210', DEFAULT_INDIA_DIAL).ok, false);
  assert.equal(validatePhoneNumber('987654321', DEFAULT_INDIA_DIAL).ok, false);
  assert.equal(validatePhoneNumber('98765432101', DEFAULT_INDIA_DIAL).ok, false);
  assert.equal(validatePhoneNumber('0770090007', UK).ok, true);
  assert.equal(validatePhoneNumber('0123456789', US).ok, true);
  assert.equal(validatePhoneNumber('01234567891', US).ok, false);
});
