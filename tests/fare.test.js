const test = require('node:test');
const assert = require('node:assert');
const { haversine } = require('../src/utils/distance');
const { median } = require('../src/utils/median');
const { roundTo50, fallbackPrice, buildEstimate } = require('../src/services/fareService');
const { validateReport, validateEstimateQuery } = require('../src/utils/validation');
const { checkReportLimit } = require('../src/utils/rateLimit');

const A = { name: 'A', latitude: 3.8667, longitude: 11.5167 };
const B = { name: 'B', latitude: 3.81, longitude: 11.52 };
const good = { origin: 1, destination: 2, price: 400, rideType: 'place', period: 'day' };

test('haversine: zero distance and ~6.3 km for A-B', () => {
  assert.strictEqual(haversine(3, 11, 3, 11), 0);
  const d = haversine(A.latitude, A.longitude, B.latitude, B.longitude);
  assert.ok(d > 6.2 && d < 6.4, 'got ' + d);
});
test('haversine: 1 degree of latitude is about 111.19 km', () => {
  assert.ok(Math.abs(haversine(0, 0, 1, 0) - 111.19) < 0.05);
});
test('place fallback: 300 up to 3 km, then +50 per km', () => {
  assert.strictEqual(fallbackPrice(2, 'place', 'day'), 300);
  assert.strictEqual(fallbackPrice(7, 'place', 'day'), 500);
});
test('course fallback: 2000 + 250 per km', () => {
  assert.strictEqual(fallbackPrice(4, 'course', 'day'), 3000);
});
test('rounding to nearest 50', () => {
  assert.strictEqual(roundTo50(374), 350);
  assert.strictEqual(roundTo50(375), 400);
  assert.strictEqual(roundTo50(401), 400);
});
test('median odd', () => assert.strictEqual(median([500, 300, 400]), 400));
test('median even', () => assert.strictEqual(median([300, 500, 400, 700]), 450));
test('median resists an abnormal 5000 report; average does not', () => {
  const prices = [300, 300, 350, 300, 5000];
  assert.strictEqual(median(prices), 300);
  assert.ok(prices.reduce((a, b) => a + b) / prices.length > 1000);
});
test('fewer than 3 reports -> estimation with notice and +/-10% range', () => {
  const r = buildEstimate({ origin: A, destination: B, rideType: 'course', period: 'day', prices: [3000, 3500] });
  assert.strictEqual(r.source, 'estimation');
  assert.strictEqual(r.notice, 'ESTIMATION — INSUFFICIENT COMMUNITY REPORTS');
  assert.strictEqual(r.minPrice, roundTo50(r.recommendedPrice * 0.9));
});
test('3+ reports -> community median, min and max', () => {
  const r = buildEstimate({ origin: A, destination: B, rideType: 'place', period: 'day', prices: [350, 400, 450, 400] });
  assert.strictEqual(r.source, 'community');
  assert.strictEqual(r.recommendedPrice, 400);
  assert.deepStrictEqual([r.minPrice, r.maxPrice], [350, 450]);
});
test('invalid prices are rejected', () => {
  for (const price of [99, 10001, 'abc', '', null, NaN]) assert.strictEqual(validateReport({ ...good, price }).ok, false, String(price));
  assert.strictEqual(validateReport(good).ok, true);
});
test('same origin and destination rejected (report and estimate)', () => {
  assert.strictEqual(validateReport({ ...good, destination: 1 }).ok, false);
  assert.strictEqual(validateEstimateQuery({ from: '1', to: '1', type: 'place', period: 'day' }).ok, false);
});
test('invalid ride type / period rejected', () => {
  assert.strictEqual(validateReport({ ...good, rideType: 'bus' }).ok, false);
  assert.strictEqual(validateReport({ ...good, period: 'noon' }).ok, false);
});
test('rate limiter blocks duplicates and bursts', () => {
  const t = 1000000;
  assert.ok(checkReportLimit('ip1', 'x', t).ok);
  assert.strictEqual(checkReportLimit('ip1', 'x', t + 1000).ok, false);
  for (let i = 0; i < 4; i++) assert.ok(checkReportLimit('ip2', 'f' + i, t).ok);
  assert.ok(checkReportLimit('ip2', 'f5', t).ok);
  assert.strictEqual(checkReportLimit('ip2', 'f6', t).ok, false);
});
test('night multiplier: day price x 1.2 then rounded to 50', () => {
  assert.strictEqual(fallbackPrice(4, 'course', 'night'), 3600);
  assert.strictEqual(fallbackPrice(2, 'place', 'night'), 350);
  assert.strictEqual(fallbackPrice(2, 'place', 'day'), 300);
});
