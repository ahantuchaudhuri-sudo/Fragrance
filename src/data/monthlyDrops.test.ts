import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDefaultMonthlyDrops,
  formatMonthLabel,
  getMonthKey,
  isSafeDropId,
  reconcileMonthlyDropsForDate,
  selectFeaturedMonthlyDrops,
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

test('reconcileMonthlyDropsForDate removes old stock, loads new month stock, and queues upcoming months', () => {
  const dec = new Date(Date.UTC(2026, 11, 31));
  const feb = new Date(Date.UTC(2027, 1, 1));
  const initial = buildDefaultMonthlyDrops(dec);
  initial.push({
    ...initial[0],
    id: 'drop-sold-out-feb',
    title: 'Winter Oud',
    status: 'sold_out',
    releaseMonth: '2027-02',
    releaseLabel: 'February 2027',
    batchCode: 'BL-2702-WOD',
  });

  const rolled = reconcileMonthlyDropsForDate(initial, feb);

  // Old December & January stock is removed automatically
  assert.equal(rolled.some((d) => d.releaseMonth < '2027-02'), false);
  assert.equal(rolled.some((d) => d.title === 'Old Manali Lanes'), false);
  assert.equal(rolled.some((d) => d.title === 'Mysore Noir'), false);
  assert.equal(rolled.some((d) => d.title === 'Darjeeling Dusk'), false);

  // Current month (Feb 2027) promotes Coorg Rain & Coffee and auto-loads 2 fresh batches
  const coorg = rolled.find((d) => d.title === 'Coorg Rain & Coffee');
  assert.ok(coorg);
  assert.equal(coorg.status, 'fresh_stock');
  assert.equal(
    rolled.filter((d) => d.releaseMonth === '2027-02' && d.status === 'fresh_stock').length,
    2,
  );

  // Current-month sold out drop stays locked
  const soldOut = rolled.find((d) => d.id === 'drop-sold-out-feb');
  assert.ok(soldOut);
  assert.equal(soldOut.status, 'sold_out');

  // Next 2 upcoming months (March & April 2027) are queued automatically
  assert.equal(
    rolled.some((d) => d.status === 'upcoming' && d.releaseMonth === '2027-03'),
    true,
  );
  assert.equal(
    rolled.some((d) => d.status === 'upcoming' && d.releaseMonth === '2027-04'),
    true,
  );

  // Idempotent when called again in the same month
  const rolledAgain = reconcileMonthlyDropsForDate(rolled, feb);
  assert.equal(rolledAgain.length, rolled.length);

  // Featured home view keeps 2 fresh + 2 upcoming
  const featured = selectFeaturedMonthlyDrops(rolled, 4);
  assert.equal(featured.filter((d) => d.status === 'fresh_stock').length, 2);
  assert.equal(featured.filter((d) => d.status === 'upcoming').length, 2);
});
