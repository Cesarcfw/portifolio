const pool = require('./connection')
const { prepareDatabase } = require('./schema')

prepareDatabase(pool)
  .then(() => console.log('Schema PostgreSQL atualizado.'))
  .catch(error => {
    console.error('Falha ao preparar o schema PostgreSQL:', error.code || error.name)
    process.exitCode = 1
  })
  .finally(() => pool.end())
