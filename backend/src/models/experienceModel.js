const pool = require('../database/connection')

async function getAll() {
  const { rows } = await pool.query('SELECT * FROM experiences ORDER BY order_index ASC, id DESC')
  return rows
}

async function create(data) {
  const { company, company_en, role, role_en, period, period_en, description, description_en, techs, type, order_index } = data
  const { rows } = await pool.query(
    'INSERT INTO experiences (company, company_en, role, role_en, period, period_en, description, description_en, techs, type, order_index) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id',
    [company, company_en || '', role, role_en || '', period, period_en || '', description || '', description_en || '', techs || '', type || 'work', order_index ?? 0]
  )
  return rows[0].id
}

async function update(id, data) {
  const { company, company_en, role, role_en, period, period_en, description, description_en, techs, type, order_index } = data
  await pool.query(
    'UPDATE experiences SET company = $1, company_en = $2, role = $3, role_en = $4, period = $5, period_en = $6, description = $7, description_en = $8, techs = $9, type = $10, order_index = $11 WHERE id = $12',
    [company, company_en || '', role, role_en || '', period, period_en || '', description || '', description_en || '', techs || '', type || 'work', order_index ?? 0, id]
  )
}

async function remove(id) {
  await pool.query('DELETE FROM experiences WHERE id = $1', [id])
}

module.exports = { getAll, create, update, remove }
