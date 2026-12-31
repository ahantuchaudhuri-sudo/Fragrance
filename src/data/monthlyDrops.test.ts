import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDefaultMonthlyDrops,
  formatMonthLabel,
  getMonthKey,
  isSafeDropId,
  sortMonthlyDrops,
  validateDropInput,
} from './monthlyDrops.ts';

test('getMonthKey and formatMonthLabel handle year rollovers cleanly', () => {
  const dec = new Date(Date.UTC(2026, 11, 30));
  assert.equal(getMonthKey(dec, 0), '2026-12');
  assert.equal(getMonthKey(dec, 1), '2027-01');
  assert.equal(getMonthKey(dec, 2), '2027-02');
  assert.equal(formatMonthLabel('2027-01'), 'January 2027');
  assert.equal(formatMonthLabel('invalid'), 'invalid');
});

test('sortMonthlyDrops orders fresh stock first, then upcoming chronologically, then sold out', () => {
  const drops = buildDefaultMonthlyDrops(new Date(Date.UTC(2026, 11, 30)));
  const shuffled = [
    { ...drops[2], status: 'sold_out' as const, id: 'drop-sold' },
    drops[3],
    drops[2],
    drops[0],
  ];
  const sorted = sortMonthlyDrops(shuffled);
  assert.equal(sorted[0].status, 'fresh_stock');
  assert.equal(sorted[1].releaseMonth, '2027-01');
  assert.equal(sorted[2].releaseMonth, '2027-02');
  assert.equal(sorted[3].status, 'sold_out');
});

test('validateDropInput builds clean drop entries and rejects invalid input', () => {
  const ok = validateDropInput({
    title: 'Shillong Mist',
    releaseMonth: '2027-03',
    status: 'upcoming',
    allocation: 90,
    price: 2099,
    notes: 'Rainwater accord · White pine · Vetiver',
    imageUrl: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.drop.id, 'drop-shillong-mist-202703');
    assert.equal(ok.drop.releaseLabel, 'March 2027');
    assert.equal(isSafeDropId(ok.drop.id), true);
  }

  const badTitle = validateDropInput({
    title: 'A',
    releaseMonth: '2027-03',
    status: 'upcoming',
    allocation: 50,
    price: 1999,
    notes: 'Cedar and amber',
    imageUrl: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg',
  });
  assert.equal(badTitle.ok, false);

  const badPrice = validateDropInput({
    title: 'Test Mist',
    releaseMonth: '2027-03',
    status: 'upcoming',
    allocation: 50,
    price: 10,
    notes: 'Cedar and amber',
    imageUrl: '/src/assets/images/gitt_old_manali_lanes_1798701104745.jpg',
  });
  assert.equal(badPrice.ok, false);
});
