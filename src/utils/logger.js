// Safe error logging: never writes err.message, stack, URL, user or password.
// Only our own context label and a sanitised error code (e.g. ER_ACCESS_DENIED_ERROR) are logged.
function safeCode(err) {
  const code = err && err.code;
  return typeof code === 'string' && /^[A-Z0-9_]{1,64}$/.test(code) ? code : 'UNKNOWN';
}

function logError(context, err) {
  console.error(`${context} error: code=${safeCode(err)}`);
}

module.exports = { logError, safeCode };
