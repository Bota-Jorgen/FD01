const { getPool } = require('../src/config/database');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ success: false, error: 'Method not allowed' });
  try {
    const [rows] = await getPool().execute('SELECT id, name, neighbourhood FROM places ORDER BY name');
    res.status(200).json({ success: true, places: rows });
  } catch (err) {
    console.error('places error:', err.message);
    res.status(500).json({ success: false, error: 'Server error. Please try again later.' });
  }
};
