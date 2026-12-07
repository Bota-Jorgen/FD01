const { logError } = require('../src/utils/logger');
const { getPool } = require('../src/config/database');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ success: false, error: 'Method not allowed' });
  try {
    const [rows] = await getPool().execute('SELECT id, name, neighbourhood FROM places ORDER BY name');
    res.status(200).json({ success: true, places: rows });
  } catch (err) {
    logError('places', err);
    res.status(500).json({ success: false, error: 'Server error. Please try again later.' });
  }
};
