const mysql = require('mysql2/promise')
const pool = require('./connection')
const { prepareDatabase } = require('./schema')
const { createDatabaseSslConfig } = require('./sslConfig')

const tables = ['users', 'projects', 'settings', 'skills', 'experiences']

function quotedIdentifier(name) {
  return '"' + name.replaceAll('"', '""') + '"'
}

function mysqlValue(column, value) {
  if (value === null) return null
  if (column === 'featured') return Number(value) !== 0
  if (column === 'created_at') return value.replace(' ', 'T') + 'Z'
  return value
}

async function copyDatabase() {
  const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, DB_SSL_CA_BASE64 } = process.env
  if (!DB_HOST || !DB_NAME || !DB_USER) {
    throw new Error('Configure DB_HOST, DB_NAME e DB_USER para a origem MySQL')
  }

  const sourceSsl = createDatabaseSslConfig({ host: DB_HOST, caBase64: DB_SSL_CA_BASE64 })
  const mysqlSource = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT ? Number(DB_PORT) : 3306,
    database: DB_NAME,
    user: DB_USER,
    password: DB_PASSWORD,
    timezone: 'Z',
    dateStrings: true,
    jsonStrings: true,
    ssl: sourceSsl ? { ...sourceSsl, rejectUnauthorized: true } : undefined,
  })

  try {
    await mysqlSource.query("SET time_zone = '+00:00'")
    await mysqlSource.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
    await mysqlSource.query('START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY')

    const totals = {}
    await prepareDatabase(pool, async target => {
      await target.query("SET LOCAL lock_timeout = '10s'")
      await target.query(`LOCK TABLE ${tables.join(', ')} IN SHARE ROW EXCLUSIVE MODE`)
      for (const table of tables) {
        const { rowCount } = await target.query(`SELECT 1 FROM ${table} LIMIT 1`)
        if (rowCount) throw new Error('O banco de destino já contém dados do portfólio')
      }

      for (const table of tables) {
        const [rows, fields] = await mysqlSource.query(`SELECT * FROM \`${table}\``)
        const { fields: targetFields } = await target.query(`SELECT * FROM ${table} LIMIT 0`)
        const sourceColumns = new Set(fields.map(field => field.name))
        const columns = targetFields.map(field => field.name).filter(name => sourceColumns.has(name))
        const names = columns.map(quotedIdentifier).join(', ')
        const parameters = columns.map((_, index) => '$' + (index + 1)).join(', ')
        const insert = `INSERT INTO ${table} (${names}) VALUES (${parameters})`
        for (const row of rows) {
          await target.query(insert, columns.map(column => mysqlValue(column, row[column])))
        }

        const { rows: [verified] } = await target.query(`SELECT COUNT(*)::integer AS total FROM ${table}`)
        if (verified.total !== rows.length) throw new Error(`Contagem divergente em ${table}`)
        totals[table] = verified.total

        if (columns.includes('id')) {
          const [metadata] = await mysqlSource.query(
            'SELECT AUTO_INCREMENT AS next_id FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
            [table]
          )
          const { rows: [sequence] } = await target.query(`SELECT COALESCE(MAX(id), 0)::bigint + 1 AS next_id FROM ${table}`)
          const nextId = Math.max(Number(sequence.next_id), Number(metadata[0]?.next_id || 1))
          if (!Number.isSafeInteger(nextId) || nextId < 1) throw new Error(`Sequência inválida em ${table}`)
          await target.query(`ALTER TABLE ${table} ALTER COLUMN id RESTART WITH ${nextId}`)
        }
      }
    })
    console.log('Registros validados no PostgreSQL:', totals)
  } finally {
    await mysqlSource.end()
  }
}

copyDatabase()
  .catch(error => {
    console.error('Falha na importação do MySQL:', error.code || (error.name === 'Error' ? error.message : error.name))
    process.exitCode = 1
  })
  .finally(() => pool.end())
