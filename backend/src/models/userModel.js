const pool = require('../database/connection')
const { withTransaction } = require('../database/transaction')

async function findByEmail(email) {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]
  )
  return rows[0]
}

async function createFirstAdmin(email, passwordHash) {
  return withTransaction(pool, async client => {
    await client.query("SET LOCAL lock_timeout = '10s'")
    await client.query('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE')
    const { rows: existing } = await client.query('SELECT 1 FROM users LIMIT 1')
    if (existing.length) return { created: false }

    const { rows } = await client.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
      [email, passwordHash]
    )
    return { created: true, id: rows[0].id }
  })
}

async function updatePassword(email, passwordHash) {
  await pool.query(
    'UPDATE users SET password_hash = $1 WHERE LOWER(email) = LOWER($2)',
    [passwordHash, email]
  )
}

module.exports = { findByEmail, createFirstAdmin, updatePassword }
