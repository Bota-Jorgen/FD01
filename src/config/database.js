// Single MySQL connection pool, reused between serverless invocations.
const mysql = require('mysql2/promise');
require('dotenv').config();

let pool;
function getPool() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  if (!pool) {
    pool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true }, // TiDB Cloud requires TLS
      connectionLimit: 3,
      waitForConnections: true
    });
  }
  return pool;
}
module.exports = { getPool };
