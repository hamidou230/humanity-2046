import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../App'
import { AppProviders } from '../app/AppProviders'
import { artifactsOf, findArtifact } from '../data/artifacts'
import { HALLS } from '../data/halls'
import { MEMORIES, MIN_INTEGRITY, integrityAt, orderChallenge, quizChallenge, sequenceChallenge } from '../data/memoryCrisis'
import { answer } from '../data/guide'
import { translate } from '../i18n/translate'

const t = (key, params) => translate('fr', key, params)
// The page's language in tests (the visitor's browser language).
const pageText = (key) => translate(document.documentElement.lang || 'fr', key)

describe('Memory Crisis data (EF-10)', () => {
  it('has one memory per hall, each a documented object of that hall', () => {
    expect(MEMORIES.map((m) => m.hallId).sort()).toEqual(HALLS.map((h) => h.id).sort())
    for (const memory of MEMORIES) {
      expect(artifactsOf(memory.hallId).some((a) => a.id === memory.id)).toBe(true)
      expect(findArtifact(memory.id).artifact.type).toBe('historical')
    }
  })

  it('fades with time but never below the readable minimum', () => {
    for (const memory of MEMORIES) {
      expect(integrityAt(memory.id, 0)).toBe(100)
      expect(integrityAt(memory.id, 60_000)).toBeLessThan(100)
      expect(integrityAt(memory.id, 10 * 3600_000)).toBe(MIN_INTEGRITY)
    }
  })

  it('builds solvable challenges', () => {
    for (const memory of MEMORIES) {
      const order = orderChallenge(memory)
      expect([...order.items].sort()).toEqual([...order.solution].sort())
      expect(order.items).not.toEqual(order.solution)
      const years = order.solution.map((id) => findArtifact(id).artifact.year)
      expect(years).toEqual([...years].sort((a, b) => a - b))
      const quiz = quizChallenge(memory)
      expect(quiz.options).toHaveLength(3)
      expect(new Set(quiz.options).size).toBe(3)
      expect(quiz.options).toContain(memory.id)
      expect(sequenceChallenge(memory).sequence).toHaveLength(5)
    }
  })

  it('lets NOVA list what is left to save', () => {
    const reply = answer({ id: 'mission' }, { kind: 'hall', hallId: 'green' }, t, { crisis: { started: true, saved: ['chatgpt'] } })
    expect(reply.text).toMatch(/Il reste 5/)
    expect(reply.text).toMatch(/Planète verte/)
    expect(reply.actions.map((a) => a.to)).toEqual(['/mission'])
  })
})

describe('Memory mission page', () => {
  afterEach(() => localStorage.clear())

  const renderMission = () =>
    render(
      <MemoryRouter initialEntries={['/mission']}>
        <AppProviders>
          <App />
        </AppProviders>
      </MemoryRouter>,
    )

  it('starts the crisis, then restores a memory with the quiz', async () => {
    renderMission()
    fireEvent.click(await screen.findByRole('button', { name: /Lancer la mission|Start the mission/ }))
    expect(await screen.findByText(/0 \/ 6/)).toBeInTheDocument()

    // The black hole memory is a quiz: pick its real "problem solved".
    const card = screen.getByRole('heading', { name: /trou noir|black hole/i }).closest('article')
    fireEvent.click(within(card).getByRole('button', { name: /Restaurer ce souvenir|Restore this memory/ }))
    const dialog = await screen.findByRole('dialog')
    const right = pageText('artifacts.blackhole.problem')
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: right })))
    expect(await within(dialog).findByText(/Souvenir restauré|Memory restored/)).toBeInTheDocument()
    expect(screen.getByText(/1 \/ 6/)).toBeInTheDocument()
  })

  it('offers NOVA’s help and, after mistakes, the solution', async () => {
    renderMission()
    fireEvent.click(await screen.findByRole('button', { name: /Lancer la mission|Start the mission/ }))
    const card = screen.getByRole('heading', { name: /robot Atlas|Atlas/i }).closest('article')
    fireEvent.click(within(card).getByRole('button', { name: /Restaurer ce souvenir|Restore this memory/ }))
    const dialog = await screen.findByRole('dialog')
    const right = pageText('artifacts.atlas.problem')
    const wrongs = within(dialog)
      .getAllByRole('button')
      .filter((b) => b.className.includes('rounded-xl') && b.textContent !== right)
    expect(screen.queryByRole('button', { name: /Montre-moi la solution/ })).not.toBeInTheDocument()
    fireEvent.click(wrongs[0])
    fireEvent.click(wrongs[1])
    expect(within(dialog).getByRole('button', { name: /Montre-moi la solution|Show me the solution/ })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: /Aide de NOVA|NOVA’s help/ })).toBeInTheDocument()
  })
})
