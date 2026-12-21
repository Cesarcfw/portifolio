const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const pool = require('./connection')
const { prepareDatabase } = require('./schema')

async function recoverPortfolio() {
  const recovery = readFileSync(join(__dirname, 'recoverPortfolio.sql'), 'utf8')
  await prepareDatabase(pool, client => client.query(recovery))
  console.log('Recuperação concluída: dois projetos, configurações públicas e um par de currículos.')
}

recoverPortfolio()
  .catch(error => {
    const detail = error.code === 'P0001' ? error.message : error.code || error.name
    console.error('Falha na recuperação do portfólio:', detail)
    process.exitCode = 1
  })
  .finally(() => pool.end())
