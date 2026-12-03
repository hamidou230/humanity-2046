import { describe, expect, it } from 'vitest'
import { artifactsOf } from '../data/artifacts'
import { HALLS } from '../data/halls'
import ar from '../data/i18n/ar.json'
import en from '../data/i18n/en.json'
import fr from '../data/i18n/fr.json'
import { MODELS } from '../scenes/artifacts/models'
import { HALL_CONFIGS } from '../scenes/halls/registry'

const DICTIONARIES = { fr, en, ar }
const lookup = (dict, key) => key.split('.').reduce((node, part) => node?.[part], dict)

describe('Exhibition halls (cahier des charges §6, §9.3, §9.4)', () => {
  it.each(HALLS.map((hall) => [hall.id, hall]))('%s: three sourced historical objects and one imagined object', (_, hall) => {
    const artifacts = artifactsOf(hall.id)
    const historical = artifacts.filter((a) => a.type === 'historical')
    const fiction = artifacts.filter((a) => a.type === 'fiction')
    expect(historical).toHaveLength(3)
    expect(fiction).toHaveLength(1)
    for (const a of historical) {
      expect(a.source.url).toMatch(/^https:\/\//)
      expect(a.year).toBeGreaterThanOrEqual(2006)
      expect(a.year).toBeLessThanOrEqual(2026)
    }
    expect(fiction[0].source).toBeNull()
    expect(fiction[0].year).toBeGreaterThan(2026)
    expect(fiction[0].year).toBeLessThanOrEqual(2046)
    for (const a of artifacts) expect(MODELS[a.model], `model ${a.model}`).toBeTypeOf('function')
  })

  it.each(HALLS.map((hall) => [hall.id, hall]))('%s: walkable 3D scene with an interactive centrepiece', (_, hall) => {
    expect(hall.walkable).toBe(true)
    expect(HALL_CONFIGS[hall.id]).toBeDefined()
    if (hall.id !== 'ai') expect(hall.hotspots.length).toBeGreaterThanOrEqual(5)
  })

  it('distinct entry transition for each hall (EF-06)', () => {
    expect(new Set(HALLS.map((hall) => hall.transition)).size).toBe(HALLS.length)
  })

  it.each(Object.keys(DICTIONARIES))('every text exists in %s', (lang) => {
    const dict = DICTIONARIES[lang]
    const keys = []
    for (const hall of HALLS) {
      for (const a of artifactsOf(hall.id)) {
        for (const field of ['name', 'date', 'team', 'description', 'problem', 'impact', 'before', 'after']) keys.push(`artifacts.${a.id}.${field}`)
      }
      if (hall.hotspots) {
        keys.push(`centerpiece.${hall.id}.title`, `centerpiece.${hall.id}.hint`)
        for (const id of hall.hotspots) keys.push(`hotspots.${hall.id}.${id}.title`, `hotspots.${hall.id}.${id}.text`)
      }
      for (const mode of hall.modes ?? []) keys.push(`centerpiece.${hall.id}.modes.${mode}`)
    }
    const missing = keys.filter((key) => typeof lookup(dict, key) !== 'string' || !lookup(dict, key).trim())
    expect(missing).toEqual([])
  })
})
