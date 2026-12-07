// API tests with a fake database (the real mysql2 pool is replaced), so they run offline.
// They check the HTTP behaviour of the three endpoints, not a live TiDB connection.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

const dbPath = require.resolve('../src/config/database');
const placesTable = [
  { id: 1, name: 'Poste Centrale', neighbourhood: 'Centre', latitude: '3.866700', longitude: '11.516700' },
  { id: 2, name: 'Mvan', neighbourhood: 'Mvan', latitude: '3.810000', longitude: '11.520000' }
];
const state = { prices: [], inserted: [], fail: false };
const fakePool = {
  async execute(sql, params) {
    if (state.fail) throw new Error('secret-password-xyz at host');
    if (sql.includes('FROM fare_reports')) return [state.prices.map((price) => ({ price }))];
    if (sql.includes('INSERT INTO fare_reports')) { state.inserted.push(params); return [{ insertId: 99 }]; }
    if (sql.includes('IN (?, ?)')) return [placesTable.filter((p) => params.includes(p.id))];
    return [placesTable.map(({ id, name, neighbourhood }) => ({ id, name, neighbourhood }))];
  }
};
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: { getPool: () => fakePool } };

const places = require('../api/places');
const estimate = require('../api/estimate');
const reports = require('../api/reports');

function call(handler, { method = 'GET', query = {}, body, ip = '9.9.9.9' } = {}) {
  return new Promise(async (resolve) => {
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(o) { resolve({ status: this.statusCode, body: o }); } };
    await handler({ method, query, body, headers: { 'x-forwarded-for': ip }, socket: {} }, res);
  });
}
const q = (o) => ({ from: '1', to: '2', type: 'place', period: 'day', ...o });
const rep = (o) => ({ origin: 1, destination: 2, price: 400, rideType: 'place', period: 'day', ...o });

test('GET /api/places returns 200 and a places array', async () => {
  const r = await call(places);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.success, true);
  assert.strictEqual(r.body.places[0].name, 'Poste Centrale');
});
test('GET /api/estimate: 400 for invalid params, same place, unknown place', async () => {
  assert.strictEqual((await call(estimate, { query: q({ type: 'bus' }) })).status, 400);
  assert.strictEqual((await call(estimate, { query: q({ to: '1' }) })).status, 400);
  assert.strictEqual((await call(estimate, { query: q({ to: '99' }) })).status, 400);
});
test('GET /api/estimate: community median with 3+ reports', async () => {
  state.prices = [350, 400, 450, 400];
  const r = await call(estimate, { query: q() });
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual([r.body.source, r.body.recommendedPrice, r.body.minPrice, r.body.maxPrice, r.body.reportCount],
    ['community', 400, 350, 450, 4]);
});
test('GET /api/estimate: estimation with fewer than 3 reports', async () => {
  state.prices = [400, 450];
  const r = await call(estimate, { query: q({ type: 'course', period: 'night' }) });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.source, 'estimation');
  assert.strictEqual(r.body.notice, 'ESTIMATION — INSUFFICIENT COMMUNITY REPORTS');
  assert.strictEqual(r.body.reportCount, 2);
});
test('POST /api/reports: 400 invalid, 201 valid, 429 duplicate, 405 wrong method', async () => {
  assert.strictEqual((await call(reports, { method: 'POST', body: rep({ price: 50 }), ip: '1.1.1.1' })).status, 400);
  assert.strictEqual((await call(reports, { method: 'POST', body: rep({ destination: 1 }), ip: '1.1.1.1' })).status, 400);
  assert.strictEqual((await call(reports, { method: 'POST', body: rep({ destination: 99 }), ip: '1.1.1.2' })).status, 400);
  const ok = await call(reports, { method: 'POST', body: rep(), ip: '1.1.1.3' });
  assert.strictEqual(ok.status, 201);
  assert.deepStrictEqual(state.inserted.at(-1), [1, 2, 400, 'place', 'day']);
  assert.strictEqual((await call(reports, { method: 'POST', body: rep(), ip: '1.1.1.3' })).status, 429);
  assert.strictEqual((await call(reports, { method: 'GET' })).status, 405);
});
test('database errors return 500 without leaking internals', async () => {
  state.fail = true;
  const r = await call(places);
  state.fail = false;
  assert.strictEqual(r.status, 500);
  assert.ok(!JSON.stringify(r.body).includes('secret-password'));
});
