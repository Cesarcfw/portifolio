const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { withTransaction } = require('./transaction')

const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf8')

function prepareDatabase(pool, initialize) {
  return withTransaction(pool, async client => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('portfolio_schema'))")
    await client.query(schema)
    if (initialize) await initialize(client)
  })
}

module.exports = { prepareDatabase }
