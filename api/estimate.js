const { logError } = require('../src/utils/logger');
const { getPool } = require('../src/config/database');
const { validateEstimateQuery } = require('../src/utils/validation');
const { buildEstimate } = require('../src/services/fareService');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ success: false, error: 'Method not allowed' });
  const v = validateEstimateQuery(req.query || {});
  if (!v.ok) return res.status(400).json({ success: false, error: v.errors.join('; ') });
  const { origin, destination, rideType, period } = v.value;
  try {
    const db = getPool();
    const [places] = await db.execute(
      'SELECT id, name, latitude, longitude FROM places WHERE id IN (?, ?)', [origin, destination]);
    const o = places.find((p) => p.id === origin);
    const d = places.find((p) => p.id === destination);
    if (!o || !d) return res.status(400).json({ success: false, error: 'Origin or destination does not exist' });
    const [rows] = await db.execute(
      `SELECT price FROM fare_reports
       WHERE origin = ? AND destination = ? AND ride_type = ? AND period = ?
         AND report_date >= DATE_SUB(NOW(), INTERVAL 90 DAY)`,
      [origin, destination, rideType, period]);
    const prices = rows.map((r) => Number(r.price));
    const result = buildEstimate({
      origin: { name: o.name, latitude: Number(o.latitude), longitude: Number(o.longitude) },
      destination: { name: d.name, latitude: Number(d.latitude), longitude: Number(d.longitude) },
      rideType, period, prices });
    res.status(200).json(result);
  } catch (err) {
    logError('estimate', err);
    res.status(500).json({ success: false, error: 'Server error. Please try again later.' });
  }
};
