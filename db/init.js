// Runs schema.sql then seed.sql against DATABASE_URL:  npm run db:init
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const conn = await mysql.createConnection({
    uri: process.env.DATABASE_URL, multipleStatements: true,
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } });
  for (const f of ['schema.sql', 'seed.sql']) {
    await conn.query(fs.readFileSync(path.join(__dirname, f), 'utf8'));
    console.log('Executed', f);
  }
  await conn.end();
})().catch((e) => { console.error('db init failed:', e.message); process.exit(1); });
