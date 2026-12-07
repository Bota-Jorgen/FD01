// One MySQL pool, reused between serverless invocations.
const mysql = require('mysql2/promise');
require('dotenv').config();
const { getConnectionConfig } = require('./dbConfig');

let pool;
function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      ...getConnectionConfig(),
      connectionLimit: 1,        // serverless: one connection per function instance (TiDB's own Vercel/Next.js guide does this)
      waitForConnections: true,
      connectTimeout: 10000
    });
  }
  return pool;
}
module.exports = { getPool };
