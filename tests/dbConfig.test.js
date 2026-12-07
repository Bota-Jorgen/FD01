const test = require('node:test');
const assert = require('node:assert');
const { parseDatabaseUrl, describeTarget, explainError } = require('../src/config/dbConfig');

test('parses a TiDB-style URL into explicit options with TLS', () => {
  const c = parseDatabaseUrl('mysql://abc123.root:secret@gateway01.eu-central-1.prod.aws.tidbcloud.com:4000/taxip');
  assert.deepStrictEqual([c.host, c.port, c.user, c.password, c.database],
    ['gateway01.eu-central-1.prod.aws.tidbcloud.com', 4000, 'abc123.root', 'secret', 'taxip']);
  assert.deepStrictEqual(c.ssl, { minVersion: 'TLSv1.2', rejectUnauthorized: true });
});
test('decodes URL-encoded username, password and database', () => {
  const c = parseDatabaseUrl('mysql://us%40er:p%40ss%3Aw%2Frd%23%3F@db.example.com:4000/my%20db');
  assert.strictEqual(c.user, 'us@er');
  assert.strictEqual(c.password, 'p@ss:w/rd#?');
  assert.strictEqual(c.database, 'my db');
});
test('default port 3306 and no TLS for localhost', () => {
  const c = parseDatabaseUrl('mysql://root:pw@localhost/taxip');
  assert.strictEqual(c.port, 3306);
  assert.strictEqual(c.ssl, undefined);
});
test('missing / wrong URLs give clear errors that never echo the password', () => {
  assert.throws(() => parseDatabaseUrl(''), /not set/);
  assert.throws(() => parseDatabaseUrl('postgres://u:TOPSECRET@h/db'), (e) => /mysql:\/\//.test(e.message) && !/TOPSECRET/.test(e.message));
  assert.throws(() => parseDatabaseUrl('mysql://u:TOPSECRET@host:4000/'), (e) => /database name/.test(e.message) && !/TOPSECRET/.test(e.message));
  assert.throws(() => parseDatabaseUrl('mysql://u:bad%ZZ@host/db'), (e) => !/bad%ZZ/.test(e.message));
  assert.throws(() => parseDatabaseUrl('not a url'), /valid URL/);
});
test('describeTarget and explainError never contain credentials', () => {
  const c = parseDatabaseUrl('mysql://user1:TOPSECRET@host.example.com:4000/taxip');
  assert.ok(!/TOPSECRET|user1/.test(describeTarget(c)));
  assert.match(explainError({ code: 'ER_ACCESS_DENIED_ERROR' }), /Access denied/);
});
