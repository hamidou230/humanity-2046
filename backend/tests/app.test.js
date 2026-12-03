import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { loadConfig } from '../src/config/env.js'
import { createLogger } from '../src/utils/logger.js'
import { createDatabase, migrate } from '../src/db/database.js'

const config0 = loadConfig({ NODE_ENV: 'test' })
const db = createDatabase(config0.database)
await migrate(db)

function buildApp(overrides = {}) {
  const config = loadConfig({ NODE_ENV: 'test', CORS_ORIGINS: 'https://museum.example', ...overrides })
  return createApp({ config, logger: createLogger(config.logLevel), db })
}

describe('GET /api/health', () => {
  it('answers 200 with status ok', async () => {
    const res = await request(buildApp()).get('/api/health')
    assert.equal(res.status, 200)
    assert.equal(res.body.status, 'ok')
    assert.equal(typeof res.body.uptimeSeconds, 'number')
    assert.equal(res.body.database, 'ok')
  })

  it('sends Helmet security headers and hides Express', async () => {
    const res = await request(buildApp()).get('/api/health')
    assert.equal(res.headers['x-content-type-options'], 'nosniff')
    assert.equal(res.headers['x-powered-by'], undefined)
  })
})

describe('CORS', () => {
  it('allows a configured origin', async () => {
    const res = await request(buildApp()).get('/api/health').set('Origin', 'https://museum.example')
    assert.equal(res.status, 200)
    assert.equal(res.headers['access-control-allow-origin'], 'https://museum.example')
  })

  it('rejects an unknown origin with a JSON error', async () => {
    const res = await request(buildApp()).get('/api/health').set('Origin', 'https://evil.example')
    assert.equal(res.status, 403)
    assert.equal(res.body.error.code, 'CORS_REJECTED')
  })
})

describe('Errors', () => {
  it('returns a structured 404 for unknown routes', async () => {
    const res = await request(buildApp()).get('/api/nope')
    assert.equal(res.status, 404)
    assert.equal(res.body.error.code, 'NOT_FOUND')
  })

  it('returns 400 for malformed JSON', async () => {
    const res = await request(buildApp()).post('/api/health').set('Content-Type', 'application/json').send('{bad')
    assert.equal(res.status, 400)
    assert.equal(res.body.error.code, 'INVALID_JSON')
  })

  it('rate limits abusive clients', async () => {
    const app = buildApp({ RATE_LIMIT_MAX: '2' })
    await request(app).get('/api/nope')
    await request(app).get('/api/nope')
    const res = await request(app).get('/api/nope')
    assert.equal(res.status, 429)
    assert.equal(res.body.error.code, 'RATE_LIMITED')
    // …but the health check stays reachable.
    assert.equal((await request(app).get('/api/health')).status, 200)
  })
})

describe('Configuration', () => {
  it('refuses an invalid port', () => {
    assert.throws(() => loadConfig({ PORT: 'abc' }), /Invalid environment configuration/)
  })
})
