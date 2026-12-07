// Regression tests: sensitive data must never reach the server logs.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { logError, safeCode } = require('../src/utils/logger');

const SECRET = 'secret-password-xyz';
const root = path.join(__dirname, '..');

function capture(fn) {
  const lines = [];
  const orig = {};
  for (const m of ['log', 'info', 'warn', 'error', 'debug']) {
    orig[m] = console[m];
    console[m] = (...a) => lines.push(a.map(String).join(' '));
  }
  return Promise.resolve().then(fn).finally(() => { for (const m in orig) console[m] = orig[m]; }).then(() => lines.join('\n'));
}

test('logError logs only a generic label and a safe code', async () => {
  const err = Object.assign(new Error(`${SECRET} mysql://user:${SECRET}@host/db`), { code: 'ER_ACCESS_DENIED_ERROR', sql: SECRET });
  const out = await capture(() => logError('places', err));
  assert.strictEqual(out, 'places error: code=ER_ACCESS_DENIED_ERROR');
});
test('unsafe or missing codes become UNKNOWN', async () => {
  assert.strictEqual(safeCode({ code: SECRET }), 'UNKNOWN');          // lowercase/hyphen: not an error-code shape
  assert.strictEqual(safeCode({ code: 'x'.repeat(80) }), 'UNKNOWN');
  assert.strictEqual(safeCode(new Error(SECRET)), 'UNKNOWN');
  assert.strictEqual(safeCode(null), 'UNKNOWN');
  const out = await capture(() => logError('api', new Error(SECRET)));
  assert.ok(!out.includes(SECRET));
});
test('API handlers do not log secrets when the database fails', async () => {
  const dbPath = require.resolve('../src/config/database');
  const failing = { async execute() { throw Object.assign(new Error(`${SECRET} at db.internal`), { code: 'ECONNREFUSED' }); } };
  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: { getPool: () => failing } };
  const out = await capture(async () => {
    const call = (h, req) => new Promise((resolve) => {
      const res = { status(c) { this.c = c; return this; }, json(b) { resolve({ status: this.c, body: b }); } };
      h({ headers: { 'x-forwarded-for': '7.7.7.' + Math.floor(Math.random() * 250) }, socket: {}, ...req }, res);
    });
    const r1 = await call(require('../api/places'), { method: 'GET', query: {} });
    const r2 = await call(require('../api/estimate'), { method: 'GET', query: { from: '1', to: '2', type: 'place', period: 'day' } });
    const r3 = await call(require('../api/reports'), { method: 'POST', body: { origin: 1, destination: 2, price: 400, rideType: 'place', period: 'day' } });
    for (const r of [r1, r2, r3]) { assert.strictEqual(r.status, 500); assert.ok(!JSON.stringify(r.body).includes(SECRET)); }
  });
  assert.ok(!out.includes(SECRET), 'log leaked: ' + out);
  assert.ok(!out.includes('db.internal'));
  assert.match(out, /places error: code=ECONNREFUSED/);
});
test('source guard: no console call prints an error message in api/ or local-server.js', () => {
  const files = [...fs.readdirSync(path.join(root, 'api')).map((f) => path.join('api', f)), 'local-server.js'];
  for (const f of files) {
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(!/console\.\w+\([^;]*\.(message|stack)/.test(src), f + ' logs an error message/stack');
  }
});
