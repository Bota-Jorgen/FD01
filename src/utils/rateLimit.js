// Simple in-memory limiter: max 5 reports per IP per minute, and the same
// IP cannot send an identical report twice within 30 seconds.
// Limitation: memory is per serverless instance (documented in README).
const hits = new Map();
const recent = new Map();
const WINDOW_MS = 60000, MAX_HITS = 5, DUP_MS = 30000;

function checkReportLimit(ip, fingerprint, now = Date.now()) {
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_HITS) return { ok: false, error: 'Too many reports. Please wait a minute.' };
  const key = ip + '|' + fingerprint;
  if (recent.has(key) && now - recent.get(key) < DUP_MS)
    return { ok: false, error: 'Duplicate report detected. Please wait before resubmitting.' };
  list.push(now); hits.set(ip, list); recent.set(key, now);
  return { ok: true };
}
module.exports = { checkReportLimit };
