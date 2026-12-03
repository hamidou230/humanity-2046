import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { AppProviders } from '../app/AppProviders'
import { answer, guideContext, questionsFor } from '../data/guide'
import { HALLS } from '../data/halls'
import { artifactsOf } from '../data/artifacts'
import { translate } from '../i18n/translate'

const LANGS = ['fr', 'en', 'ar']

describe('NOVA, scripted guide (EF-09)', () => {
  it('knows where the visitor is', () => {
    expect(guideContext('/lobby')).toEqual({ kind: 'lobby' })
    expect(guideContext('/hall/space')).toEqual({ kind: 'hall', hallId: 'space' })
    expect(guideContext('/hall/atlantis')).toEqual({ kind: 'other' })
    expect(guideContext('/time-machine')).toEqual({ kind: 'timeMachine' })
    expect(guideContext('/exposition')).toEqual({ kind: 'exhibition' })
  })

  it.each(LANGS)('%s: every question has a complete answer in every place', (lang) => {
    const t = (key, params) => translate(lang, key, params)
    const places = [{ kind: 'lobby' }, { kind: 'timeMachine' }, { kind: 'exhibition' }, { kind: 'other' }, ...HALLS.map((h) => ({ kind: 'hall', hallId: h.id }))]
    for (const context of places) {
      for (const question of questionsFor(context, t)) {
        const reply = answer(question, context, t, { random: () => 0.5 })
        expect(reply.text, `${lang} ${context.kind} ${question.id}`).not.toMatch(/\{|guide\.|artifacts\.|exhibition\.|undefined/)
        for (const action of reply.actions) expect(action.to).toMatch(/^\/(hall\/|time-machine|mission|exposition|passport|certificat)/)
      }
    }
  })

  it('suggests a hall not visited yet, then the Time Machine', () => {
    const t = (key, params) => translate('fr', key, params)
    const first = answer({ id: 'where' }, { kind: 'lobby' }, t, { visitedHalls: ['ai'] })
    expect(first.actions[0].to).toBe('/hall/space')
    const done = answer({ id: 'where' }, { kind: 'lobby' }, t, { visitedHalls: HALLS.map((h) => h.id) })
    expect(done.actions[0].to).toBe('/time-machine')
  })

  it('offers one question per object of the hall', () => {
    const t = (key, params) => translate('fr', key, params)
    const questions = questionsFor({ kind: 'hall', hallId: 'green' }, t).filter((q) => q.id === 'artifact')
    expect(questions.map((q) => q.artifactId)).toEqual(artifactsOf('green').map((a) => a.id))
  })
})

describe('NOVA in the page', () => {
  it('opens without blocking the page, says it is scripted, and answers', async () => {
    render(
      <MemoryRouter initialEntries={['/credits']}>
        <AppProviders>
          <App />
        </AppProviders>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: /Parler au guide NOVA|Talk to NOVA/ }))
    const panel = screen.getByRole('dialog', { name: 'NOVA' })
    expect(panel).toHaveAttribute('aria-modal', 'false')
    expect(panel).toHaveTextContent(/pas une IA|not a conversational AI/)
    const about = within(panel).getByRole('button', { name: /Qui êtes-vous|Who are you/ })
    // Questions wait until NOVA has finished her greeting.
    await waitFor(() => expect(about).toBeEnabled(), { timeout: 4000 })
    fireEvent.click(about)
    expect(await within(panel).findByText(/équipe VIKINGS|team VIKINGS/, { selector: '.sr-only' })).toBeInTheDocument()
    // The rest of the page stays reachable.
    expect(screen.getByRole('button', { name: /Ouvrir le menu|Open menu/ })).toBeEnabled()
  })
})
