import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INDIA_DIAL,
  applyCountryDialCode,
  detectCountryFromDialPrefix,
  isLikelyPhoneInput,
} from './countryDialCodes';

test('isLikelyPhoneInput separates email addresses from phone numbers', () => {
  assert.equal(isLikelyPhoneInput('riya@example.com'), false);
  assert.equal(isLikelyPhoneInput('9820011223'), true);
  assert.equal(isLikelyPhoneInput('+91 98200 11223'), true);
  assert.equal(isLikelyPhoneInput(''), false);
});

test('detectCountryFromDialPrefix and applyCountryDialCode format phone numbers accurately', () => {
  assert.equal(detectCountryFromDialPrefix('+91 98200 11223')?.iso, 'IN');
  assert.equal(detectCountryFromDialPrefix('+44 7700 900077')?.iso, 'GB');
  assert.equal(detectCountryFromDialPrefix('9820011223'), null);
  assert.equal(applyCountryDialCode('9820011223', DEFAULT_INDIA_DIAL), '+91 9820011223');
});
