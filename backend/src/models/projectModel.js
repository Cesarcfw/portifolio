const pool = require('../database/connection')

async function getAll() {
  const { rows } = await pool.query(
    'SELECT * FROM projects ORDER BY created_at DESC'
  )
  return rows
}

async function getFeatured() {
  const { rows } = await pool.query(
    'SELECT * FROM projects WHERE featured = true ORDER BY created_at DESC'
  )
  return rows
}

async function getById(id) {
  const { rows } = await pool.query(
    'SELECT * FROM projects WHERE id = $1', [id]
  )
  return rows[0]
}

async function create(data) {
  const { title, title_en, description, description_en, tech_stack, github_url, live_url, thumbnail, featured, status } = data
  const { rows } = await pool.query(
    `INSERT INTO projects 
     (title, title_en, description, description_en, tech_stack, github_url, live_url, thumbnail, featured, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
    [title, title_en || '', description, description_en || '', JSON.stringify(tech_stack), github_url, live_url, thumbnail, featured ?? false, status ?? 'concluido']
  )
  return rows[0].id
}

async function update(id, data) {
  const { title, title_en, description, description_en, tech_stack, github_url, live_url, thumbnail, featured, status } = data
  await pool.query(
    `UPDATE projects SET 
     title = $1, title_en = $2, description = $3, description_en = $4, tech_stack = $5,
     github_url = $6, live_url = $7, thumbnail = $8, featured = $9, status = $10
     WHERE id = $11`,
    [title, title_en || '', description, description_en || '', JSON.stringify(tech_stack), github_url, live_url, thumbnail, featured, status ?? 'concluido', id]
  )
}

async function remove(id) {
  await pool.query('DELETE FROM projects WHERE id = $1', [id])
}

module.exports = { getAll, getFeatured, getById, create, update, remove }
