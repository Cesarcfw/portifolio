const test = require('node:test')
const assert = require('node:assert/strict')
const { createDatabaseSslConfig } = require('../src/database/sslConfig')
const { createPostgresConfig } = require('../src/database/postgresConfig')

test('PostgreSQL remoto verifica o certificado mesmo quando a URI da Aiven inclui sslmode', () => {
  const ca = '-----BEGIN CERTIFICATE-----\ntest\n-----END CERTIFICATE-----'
  const config = createPostgresConfig({
    DATABASE_URL: 'postgresql://test:p%40ss@db.example.com:25060/portfolio?sslmode=require',
    POSTGRES_SSL_CA_BASE64: Buffer.from(ca).toString('base64'),
  })
  assert.equal(config.password, 'p@ss')
  assert.equal(config.port, 25060)
  assert.deepEqual(config.ssl, { rejectUnauthorized: true, ca })
})

test('PostgreSQL local dispensa TLS e rejeita URI MySQL', () => {
  assert.equal(createPostgresConfig({ DATABASE_URL: 'postgresql://test:local@[::1]/portfolio' }).ssl, false)
  assert.throws(() => createPostgresConfig({ DATABASE_URL: 'mysql://test:local@localhost/portfolio' }))
})

test('não configura TLS para bancos locais', () => {
  assert.equal(createDatabaseSslConfig({ host: 'localhost' }), undefined)
  assert.equal(createDatabaseSslConfig({ host: '127.0.0.1' }), undefined)
})

test('mantém TLS compatível para banco remoto sem a CA privada', () => {
  assert.deepEqual(createDatabaseSslConfig({ host: 'mysql.example.com' }), {
    rejectUnauthorized: false
  })
})

test('valida o certificado remoto quando a CA é fornecida', () => {
  const certificate = '-----BEGIN CERTIFICATE-----\ntest\n-----END CERTIFICATE-----'
  const caBase64 = Buffer.from(certificate).toString('base64')

  assert.deepEqual(createDatabaseSslConfig({ host: 'mysql.example.com', caBase64 }), {
    rejectUnauthorized: true,
    ca: certificate
  })
  assert.deepEqual(createDatabaseSslConfig({
    host: 'mysql.example.com',
    caBase64,
    rejectUnauthorized: 'false'
  }), {
    rejectUnauthorized: false,
    ca: certificate
  })
})
