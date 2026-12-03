import { beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { loadConfig } from '../src/config/env.js'
import { createLogger } from '../src/utils/logger.js'
import { createDatabase, migrate } from '../src/db/database.js'

let app
beforeEach(async () => {
  const config = loadConfig({ NODE_ENV: 'test', WRITE_LIMIT_MAX: '1000' })
  const db = createDatabase(config.database) // fresh in-memory database for each test
  await migrate(db)
  app = createApp({ config, logger: createLogger(config.logLevel), db })
})

const post = (body) => request(app).post('/api/messages').send(body)

describe('Hall of Legacy API (EF-12)', () => {
  it('stores a message and shows it on the wall, newest first', async () => {
    const first = await post({ content: 'Prenez soin des océans.', author: 'Nova' })
    assert.equal(first.status, 201)
    assert.equal(first.body.message.kind, 'message')
    assert.equal(first.body.message.author, 'Nova')
    await post({ kind: 'wish', content: "J'espère que tout le monde aura de l'eau propre." })
    const wall = await request(app).get('/api/messages')
    assert.equal(wall.status, 200)
    assert.deepEqual(wall.body.messages.map((m) => m.kind), ['wish', 'message'])
    assert.equal(wall.body.messages[0].author, null)
    assert.ok(wall.body.messages[0].createdAt)
  })

  it('checks the length, the kind and the words on the server', async () => {
    assert.equal((await post({ content: 'ok' })).status, 400)
    assert.equal((await post({ content: 'x'.repeat(281) })).status, 400)
    assert.equal((await post({ kind: 'spam', content: 'Bonjour 2046' })).status, 400)
    const rude = await post({ content: 'Bonjour bande de connards' })
    assert.equal(rude.status, 422)
    assert.deepEqual(rude.body.error.details, [{ field: 'content' }])
    const cleaned = await post({ content: '  Bonjour     2046  ', author: '  ' })
    assert.equal(cleaned.body.message.content, 'Bonjour 2046')
    assert.equal(cleaned.body.message.author, null)
  })

  it('hides a message after three reports', async () => {
    const { id } = (await post({ content: 'Un message pour 2046' })).body.message
    assert.deepEqual((await request(app).post(`/api/messages/${id}/report`)).body, { hidden: false })
    await request(app).post(`/api/messages/${id}/report`)
    assert.deepEqual((await request(app).post(`/api/messages/${id}/report`)).body, { hidden: true })
    assert.equal((await request(app).get('/api/messages')).body.messages.length, 0)
    assert.equal((await request(app).post('/api/messages/999/report')).status, 404)
    assert.equal((await request(app).post('/api/messages/abc/report')).status, 400)
  })
})
