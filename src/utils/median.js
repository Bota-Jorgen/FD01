// Median: middle value (odd count) or mean of the two middle values (even count).
function median(values) {
  if (!values.length) throw new Error('median of empty list');
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
module.exports = { median };
