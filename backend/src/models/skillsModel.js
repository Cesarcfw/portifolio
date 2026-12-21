const pool = require('../database/connection')

async function getAll() {
  const { rows } = await pool.query('SELECT * FROM skills ORDER BY name ASC')
  return rows
}

async function create(data) {
  const { name, name_en, category, category_en, level, color } = data
  const { rows } = await pool.query(
    'INSERT INTO skills (name, name_en, category, category_en, level, color) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
    [name, name_en || '', category, category_en || '', level ?? 80, color ?? '#00f0ff']
  )
  return rows[0].id
}

async function update(id, data) {
  const { name, name_en, category, category_en, level, color } = data
  await pool.query(
    'UPDATE skills SET name = $1, name_en = $2, category = $3, category_en = $4, level = $5, color = $6 WHERE id = $7',
    [name, name_en || '', category, category_en || '', level ?? 80, color ?? '#00f0ff', id]
  )
}

async function remove(id) {
  await pool.query('DELETE FROM skills WHERE id = $1', [id])
}

module.exports = { getAll, create, update, remove }
