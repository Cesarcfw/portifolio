async function withTransaction(pool, operation) {
  const client = await pool.connect()
  let rollbackError
  try {
    await client.query('BEGIN')
    const result = await operation(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(failure => { rollbackError = failure })
    throw error
  } finally {
    client.release(rollbackError)
  }
}

module.exports = { withTransaction }
