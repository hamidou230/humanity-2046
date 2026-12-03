import { beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { loadConfig } from '../src/config/env.js'
import { createLogger } from '../src/utils/logger.js'
import { createDatabase, migrate } from '../src/db/database.js'
import { hasInappropriateWords } from '../src/services/moderation.js'

let app
beforeEach(async () => {
  const config = loadConfig({ NODE_ENV: 'test', WRITE_LIMIT_MAX: '1000' })
  const db = createDatabase(config.database) // fresh in-memory database for each test
  await migrate(db)
  app = createApp({ config, logger: createLogger(config.logLevel), db })
})

const valid = {
  problem: 'Les forêts brûlent de plus en plus souvent.',
  name: 'Sentinelle verte',
  description: 'Un réseau de capteurs posés sur les arbres.',
  howItWorks: 'Les capteurs mesurent la chaleur et alertent les pompiers en quelques secondes.',
  author: 'Nova',
}
const post = (body) => request(app).post('/api/inventions').send(body)

describe('Future Lab API (EF-11)', () => {
  it('creates an invention and lists it', async () => {
    const created = await post(valid)
    assert.equal(created.status, 201)
    assert.equal(created.body.invention.name, 'Sentinelle verte')
    assert.equal(created.body.invention.likes, 0)
    const list = await request(app).get('/api/inventions')
    assert.equal(list.status, 200)
    assert.deepEqual(list.body.inventions.map((i) => i.name), ['Sentinelle verte'])
    assert.equal(list.body.inventions[0].author, 'Nova')
  })

  it('cleans the texts and refuses too short or too long ones', async () => {
    const res = await post({ ...valid, name: '   Sentinelle    verte  ', author: undefined })
    assert.equal(res.status, 201)
    assert.equal(res.body.invention.name, 'Sentinelle verte')
    assert.equal(res.body.invention.author, null)
    const short = await post({ ...valid, problem: 'court' })
    assert.equal(short.status, 400)
    assert.equal(short.body.error.code, 'VALIDATION_ERROR')
    assert.equal(short.body.error.details[0].field, 'problem')
    assert.equal((await post({ ...valid, howItWorks: 'x'.repeat(501) })).status, 400)
    assert.equal((await post({ name: 'x' })).status, 400)
  })

  it('refuses inappropriate words, checked on the server', async () => {
    const res = await post({ ...valid, description: 'Un truc de merde' })
    assert.equal(res.status, 422)
    assert.equal(res.body.error.code, 'INAPPROPRIATE_CONTENT')
    assert.deepEqual(res.body.error.details, [{ field: 'description' }])
  })

  it('counts likes and sorts by popularity', async () => {
    const a = (await post(valid)).body.invention
    const b = (await post({ ...valid, name: 'Nuage de pluie' })).body.invention
    assert.equal((await request(app).post(`/api/inventions/${a.id}/like`)).body.likes, 1)
    assert.equal((await request(app).post(`/api/inventions/${a.id}/like`)).body.likes, 2)
    const recent = await request(app).get('/api/inventions')
    assert.deepEqual(recent.body.inventions.map((i) => i.id), [b.id, a.id])
    const popular = await request(app).get('/api/inventions?sort=popular')
    assert.deepEqual(popular.body.inventions.map((i) => i.id), [a.id, b.id])
    assert.equal((await request(app).post('/api/inventions/999/like')).status, 404)
    assert.equal((await request(app).post('/api/inventions/abc/like')).status, 400)
  })

  it('hides an invention after 3 reports', async () => {
    const { id } = (await post(valid)).body.invention
    for (let i = 1; i <= 2; i++) assert.equal((await request(app).post(`/api/inventions/${id}/report`)).body.hidden, false)
    assert.equal((await request(app).post(`/api/inventions/${id}/report`)).body.hidden, true)
    assert.deepEqual((await request(app).get('/api/inventions')).body.inventions, [])
    assert.equal((await request(app).post(`/api/inventions/${id}/like`)).status, 404)
  })

  it('limits how often one visitor can write', async () => {
    const config = loadConfig({ NODE_ENV: 'test', WRITE_LIMIT_MAX: '2' })
    const db = createDatabase(config.database)
    await migrate(db)
    const limited = createApp({ config, logger: createLogger(config.logLevel), db })
    await request(limited).post('/api/inventions').send(valid)
    await request(limited).post('/api/inventions').send(valid)
    const res = await request(limited).post('/api/inventions').send(valid)
    assert.equal(res.status, 429)
    // Reading is not affected.
    assert.equal((await request(limited).get('/api/inventions')).status, 200)
  })
})

describe('Moderation filter', () => {
  it('catches whole words, accents and letter swaps, in three languages', () => {
    assert.equal(hasInappropriateWords('Quelle MERDE'), true)
    assert.equal(hasInappropriateWords('sh1t happens'), true)
    assert.equal(hasInappropriateWords('يا شرموطة'), true)
    assert.equal(hasInappropriateWords('Encûlé'), true)
    assert.equal(hasInappropriateWords('des connards'), true)
  })

  it('leaves ordinary words alone', () => {
    assert.equal(hasInappropriateWords('Un robot qui évite le retard des trains'), false)
    assert.equal(hasInappropriateWords('Les pros and cons de la fusion'), false)
    assert.equal(hasInappropriateWords('روبوت على شكل كلب'), false)
    assert.equal(hasInappropriateWords('Concours Lépine, mercredi, Constantine'), false)
  })
})
