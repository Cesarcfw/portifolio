const pool = require('../database/connection')

async function getAllSettings() {
  const { rows } = await pool.query('SELECT setting_key, setting_value FROM settings')
  const settings = {}
  rows.forEach(row => {
    settings[row.setting_key] = row.setting_value
  })
  return settings
}

async function updateSetting(key, value) {
  await pool.query(
    'INSERT INTO settings (setting_key, setting_value) VALUES ($1, $2) ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value',
    [key, value]
  )
}

module.exports = { getAllSettings, updateSetting }
