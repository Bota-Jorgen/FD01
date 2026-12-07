const { logError } = require('../src/utils/logger');
const { getPool } = require('../src/config/database');
const { validateReport } = require('../src/utils/validation');
const { checkReportLimit } = require('../src/utils/rateLimit');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  const v = validateReport(req.body);
  if (!v.ok) return res.status(400).json({ success: false, error: v.errors.join('; ') });
  const { origin, destination, price, rideType, period } = v.value;

  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const limit = checkReportLimit(ip, [origin, destination, price, rideType, period].join(':'));
  if (!limit.ok) return res.status(429).json({ success: false, error: limit.error });

  try {
    const db = getPool();
    const [places] = await db.execute('SELECT id FROM places WHERE id IN (?, ?)', [origin, destination]);
    if (places.length !== 2) return res.status(400).json({ success: false, error: 'Origin or destination does not exist' });
    const [result] = await db.execute(
      'INSERT INTO fare_reports (origin, destination, price, ride_type, period) VALUES (?, ?, ?, ?, ?)',
      [origin, destination, Math.round(price), rideType, period]);
    res.status(201).json({ success: true, id: result.insertId, message: 'Report saved. Thank you!' });
  } catch (err) {
    logError('reports', err);
    res.status(500).json({ success: false, error: 'Server error. Please try again later.' });
  }
};
