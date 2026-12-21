function createPostgresConfig({ DATABASE_URL: databaseUrl, POSTGRES_SSL_CA_BASE64: caBase64 }) {
  if (!databaseUrl) throw new Error('Configure DATABASE_URL com a URI do PostgreSQL')

  let url
  try {
    url = new URL(databaseUrl)
  } catch {
    throw new Error('DATABASE_URL deve conter uma URI válida do PostgreSQL')
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.pathname.length < 2) {
    throw new Error('DATABASE_URL deve indicar o host e o nome do banco PostgreSQL')
  }

  const host = url.hostname.replace(/^\[|\]$/g, '')
  const local = ['localhost', '127.0.0.1', '::1'].includes(host)
  const ca = caBase64?.trim() ? Buffer.from(caBase64.trim(), 'base64').toString('utf8') : undefined

  // Explicit fields prevent URI SSL options from overriding certificate verification.
  return {
    host,
    port: url.port ? Number(url.port) : 5432,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: !local || ca ? { rejectUnauthorized: true, ...(ca ? { ca } : {}) } : false,
    max: 10,
    connectionTimeoutMillis: 5000,
  }
}

module.exports = { createPostgresConfig }
