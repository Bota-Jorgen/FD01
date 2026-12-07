// Checks the database connection:  npm run db:test
// Prints the target (host/port/database) and a useful error, never the credentials.
const mysql = require('mysql2/promise');
require('dotenv').config();
const { getConnectionConfig, describeTarget, explainError } = require('../src/config/dbConfig');

(async () => {
  const cfg = getConnectionConfig();            // throws a clear message if DATABASE_URL is missing/invalid
  console.log('Target:', describeTarget(cfg));
  const conn = await mysql.createConnection({ ...cfg, connectTimeout: 10000 });
  try {
    await conn.query('SELECT 1');
    console.log('OK  connected and ran SELECT 1');
    for (const t of ['places', 'fare_reports']) {
      try {
        const [[r]] = await conn.query(`SELECT COUNT(*) AS n FROM ${t}`);
        console.log(`OK  table ${t}: ${r.n} rows`);
      } catch (e) {
        console.log(`--  table ${t}: ${explainError(e)}`);
      }
    }
  } finally { await conn.end(); }
})().then(() => process.exit(0)).catch((e) => {
  console.error('FAILED', e.code ? explainError(e) : e.message);
  process.exit(1);
});
