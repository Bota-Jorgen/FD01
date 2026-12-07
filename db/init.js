// Runs schema.sql then seed.sql against DATABASE_URL:  npm run db:init
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();
const { getConnectionConfig, describeTarget, explainError } = require('../src/config/dbConfig');

(async () => {
  const cfg = getConnectionConfig();
  console.log('Connecting to', describeTarget(cfg));
  const conn = await mysql.createConnection({ ...cfg, multipleStatements: true, connectTimeout: 10000 });
  try {
    for (const f of ['schema.sql', 'seed.sql']) {
      await conn.query(fs.readFileSync(path.join(__dirname, f), 'utf8'));
      console.log('Executed', f);
    }
  } finally { await conn.end(); }
  console.log('Database initialised.');
})().catch((e) => {
  console.error('db init failed:', e.code ? explainError(e) : e.message);
  process.exit(1);
});
