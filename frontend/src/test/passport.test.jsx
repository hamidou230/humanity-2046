import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../App'
import { AppProviders } from '../app/AppProviders'
import { answer, questionsFor } from '../data/guide'
import { HALLS } from '../data/halls'
import { MEMORIES } from '../data/memoryCrisis'
import { BADGES, badgeStatus, nextBadge, visitProgress } from '../data/passport'
import { YEARS } from '../data/timeMachine'
import { translate } from '../i18n/translate'

const t = (key, params) => translate('fr', key, params)
const pageText = (key, params) => translate(document.documentElement.lang || 'fr', key, params)
const EMPTY = { visitedHalls: [], years: [], artifacts: [], exhibits: [], novaAsked: false, savedMemories: [] }
const FULL = {
  visitedHalls: HALLS.map((h) => h.id),
  years: YEARS.map((y) => y.year),
  artifacts: Array.from({ length: 24 }, (_, i) => `a${i}`),
  exhibits: ['twitter', 'frb', 'slack'],
  novaAsked: true,
  savedMemories: MEMORIES.map((m) => m.id),
}

describe('Museum Passport badges (EF-13)', () => {
  it('starts empty and ends complete', () => {
    expect(visitProgress(EMPTY)).toBe(0)
    expect(badgeStatus(EMPTY).every((b) => !b.done)).toBe(true)
    expect(visitProgress(FULL)).toBe(100)
    expect(badgeStatus(FULL).every((b) => b.done)).toBe(true)
    expect(nextBadge(FULL)).toBeNull()
  })

  it('counts partial progress and names the next badge', () => {
    const visit = { ...EMPTY, visitedHalls: ['ai', 'space', 'green'] }
    expect(badgeStatus(visit).find((b) => b.id === 'explorer')).toMatchObject({ current: 3, goal: 6, done: false })
    expect(visitProgress(visit)).toBe(Math.round((3 / 6 / BADGES.length) * 100))
    expect(nextBadge({ ...visit, visitedHalls: FULL.visitedHalls }).id).toBe('timeTraveler')
  })

  it('has every badge text in French, English and Arabic', () => {
    for (const lang of ['fr', 'en', 'ar']) {
      for (const badge of BADGES) {
        for (const field of ['name', 'hint']) {
          const key = `passport.badges.${badge.id}.${field}`
          expect(translate(lang, key, { goal: badge.goal }), `${lang} ${key}`).not.toMatch(/passport\.|\{/)
        }
      }
    }
  })

  it('lets NOVA say which badge is missing', () => {
    expect(questionsFor({ kind: 'lobby' }, t).some((q) => q.id === 'badges')).toBe(true)
    const reply = answer({ id: 'badges' }, { kind: 'lobby' }, t, { visit: { ...EMPTY, visitedHalls: FULL.visitedHalls, novaAsked: true } })
    expect(reply.text).toMatch(/Voyageur du temps/)
    expect(reply.actions.map((a) => a.to)).toEqual(['/time-machine', '/passport'])
    expect(answer({ id: 'badges' }, { kind: 'lobby' }, t, { visit: FULL }).text).toMatch(/tous les badges/)
  })
})

describe('Museum Passport page', () => {
  afterEach(() => localStorage.clear())

  const renderAt = (path) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppProviders>
          <App />
        </AppProviders>
      </MemoryRouter>,
    )

  it('shows stamps and badges from the saved visit, and announces a new badge', async () => {
    localStorage.setItem('h2046.visited', JSON.stringify(HALLS.map((h) => h.id)))
    renderAt('/passport')
    expect(await screen.findByRole('heading', { level: 1, name: pageText('passport.title') })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: new RegExp(`${pageText('halls.ai.name')} — ${pageText('passport.visited')}`) })).toBeInTheDocument()
    expect(screen.getAllByText(`${HALLS.length}/${HALLS.length}`).length).toBeGreaterThan(0)
    // « Explorateur » is earned: the « Badge débloqué » message appears once.
    expect(screen.getByText(pageText('passport.unlocked'))).toBeInTheDocument()
  })

  it('erases the visit only after confirmation', async () => {
    localStorage.setItem('h2046.visited', JSON.stringify(['ai']))
    renderAt('/passport')
    fireEvent.click(await screen.findByRole('button', { name: pageText('passport.reset') }))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: pageText('passport.resetYes') })))
    expect(localStorage.getItem('h2046.visited')).toBeNull()
    expect(screen.getByRole('link', { name: new RegExp(`${pageText('halls.ai.name')} — ${pageText('passport.notVisited')}`) })).toBeInTheDocument()
  })
})
