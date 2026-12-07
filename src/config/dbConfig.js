// Turns DATABASE_URL into explicit mysql2 options (host, port, user, password, database, ssl).
// Used by BOTH the app pool (database.js) and the scripts (db/init.js, db/test-connection.js).
// Pure Node code (no mysql2 import) so it can be unit-tested without a database.

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1', '[::1]'];

function safeDecode(value, label) {
  try { return decodeURIComponent(value); }
  catch { throw new Error(`DATABASE_URL has an invalid %-encoding in the ${label}.`); }
}

// Error messages never include the URL itself, so credentials cannot leak.
function parseDatabaseUrl(raw) {
  if (!raw || !String(raw).trim()) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
  }
  let u;
  try { u = new URL(String(raw).trim()); }
  catch { throw new Error('DATABASE_URL is not a valid URL. Expected mysql://USER:PASSWORD@HOST:4000/DATABASE'); }
  if (u.protocol !== 'mysql:') throw new Error('DATABASE_URL must start with mysql://');
  const database = safeDecode(u.pathname.replace(/^\//, ''), 'database name');
  if (!u.hostname) throw new Error('DATABASE_URL has no host.');
  if (!u.username) throw new Error('DATABASE_URL has no username.');
  if (!database) throw new Error('DATABASE_URL has no database name after the host.');

  const config = {
    host: u.hostname,
    port: u.port ? Number(u.port) : 3306,
    user: safeDecode(u.username, 'username'),
    password: safeDecode(u.password, 'password'),   // handles @ : / # ? encoded as %40 %3A %2F ...
    database
  };
  // TiDB Cloud public endpoints require TLS. Local servers usually have none.
  if (!LOCAL_HOSTS.includes(u.hostname)) config.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  return config;
}

function getConnectionConfig(env = process.env) {
  return parseDatabaseUrl(env.DATABASE_URL);
}

// Safe to print: no password, no username.
function describeTarget(cfg) {
  return `${cfg.host}:${cfg.port}/${cfg.database} (TLS ${cfg.ssl ? 'on' : 'off'})`;
}

const HINTS = {
  ENOTFOUND: 'Host name not found. Check the host in DATABASE_URL.',
  ECONNREFUSED: 'Connection refused. Check host and port (TiDB Cloud uses port 4000).',
  ETIMEDOUT: 'Connection timed out. Check your internet connection and the cluster status.',
  ER_ACCESS_DENIED_ERROR: 'Access denied. Check username and password (URL-encode special characters).',
  ER_DBACCESS_DENIED_ERROR: 'This user may not use that database.',
  ER_BAD_DB_ERROR: 'The database does not exist. Check the database name in DATABASE_URL.',
  ER_NO_SUCH_TABLE: 'Tables are missing. Run: npm run db:init',
  DEPTH_ZERO_SELF_SIGNED_CERT: 'TLS certificate not trusted.',
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'TLS certificate not trusted.',
  ERR_TLS_CERT_ALTNAME_INVALID: 'TLS host name mismatch. Check the host in DATABASE_URL.',
  PROTOCOL_CONNECTION_LOST: 'Connection lost. Try again.'
};
function explainError(err) {
  const code = err && err.code ? err.code : 'UNKNOWN';
  return `${code}: ${HINTS[code] || 'Connection failed. See the error code above.'}`;
}

module.exports = { parseDatabaseUrl, getConnectionConfig, describeTarget, explainError };
