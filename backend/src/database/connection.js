const { Pool } = require('pg')
require('dotenv').config()
const { createPostgresConfig } = require('./postgresConfig')

const pool = new Pool(createPostgresConfig(process.env))
pool.on('error', error => {
  console.error('Falha em conexão ociosa do PostgreSQL:', error.code || error.name)
})

module.exports = pool
