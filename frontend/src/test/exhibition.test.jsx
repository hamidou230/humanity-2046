import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { AppProviders } from '../app/AppProviders'
import { CREDITS } from '../data/credits'
import { EXHIBITS } from '../data/exhibition'
import { answer, questionsFor } from '../data/guide'
import { translate } from '../i18n/translate'

// The page's language in tests (the visitor's browser language).
const pageText = (key, params) => translate(document.documentElement.lang || 'fr', key, params)
const FIELDS = ['name', 'date', 'team', 'accident', 'story', 'impact']

describe('Temporary exhibition data (§6.1)', () => {
  it('stays in the museum period and labels every story', () => {
    for (const item of EXHIBITS) {
      if (item.id === 'lepine') continue // a contest still held today: "1901 → today"
      expect(item.year).toBeGreaterThanOrEqual(2006)
      expect(item.year).toBeLessThanOrEqual(2046)
    }
    for (const item of EXHIBITS) {
      if (item.type === 'fiction') {
        expect(item.source).toBeNull()
        expect(item.year).toBeGreaterThan(2026)
      } else {
        expect(item.source.url).toMatch(/^https:\/\//)
      }
    }
  })

  it('has every text in French, English and Arabic', () => {
    for (const lang of ['fr', 'en', 'ar']) {
      for (const item of EXHIBITS) {
        for (const field of FIELDS) {
          const key = `exhibition.items.${item.id}.${field}`
          expect(translate(lang, key), `${lang} ${key}`).not.toBe(key)
        }
      }
    }
  })

  it('lists its sources on the Credits page', () => {
    const urls = CREDITS.exhibition.map((c) => c.url)
    for (const item of EXHIBITS.filter((i) => i.source)) expect(urls).toContain(item.source.url)
  })
})

describe('NOVA in the temporary exhibition', () => {
  const t = (key, params) => translate('fr', key, params)

  it('presents the exhibition from the lobby, with a way to go there', () => {
    const question = questionsFor({ kind: 'lobby' }, t).find((q) => q.id === 'exhibition')
    const reply = answer(question, { kind: 'lobby' }, t)
    expect(reply.text).toMatch(/9 histoires : 7 vraies/)
    expect(reply.actions.map((a) => a.to)).toEqual(['/exposition'])
  })

  it('tells a story by chance and opens its card', () => {
    const ids = questionsFor({ kind: 'exhibition' }, t).map((q) => q.id)
    expect(ids).toEqual(expect.arrayContaining(['exhibition', 'exhibitStory']))
    const reply = answer({ id: 'exhibitStory' }, { kind: 'exhibition' }, t, { random: () => 0.6 })
    const item = EXHIBITS[Math.floor(0.6 * EXHIBITS.length)]
    expect(reply.text).toContain(t(`exhibition.items.${item.id}.accident`))
    expect(reply.badge).toBe(item.type)
    expect(reply.actions[0].to).toBe(`/exposition?story=${item.id}`)
  })
})

describe('Temporary exhibition page', () => {
  const renderAt = (path) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppProviders>
          <App />
        </AppProviders>
      </MemoryRouter>,
    )

  it('shows the stories and opens one with its happy accident and source', async () => {
    renderAt('/exposition')
    expect(await screen.findByRole('heading', { level: 1, name: pageText('exhibition.title') })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: new RegExp(pageText('exhibition.open')) })).toHaveLength(EXHIBITS.length)

    fireEvent.click(screen.getByRole('button', { name: new RegExp(pageText('exhibition.items.petase.name')) }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(pageText('exhibition.items.petase.accident'))).toBeInTheDocument()
    expect(within(dialog).getByText(pageText('exhibition.items.petase.story'))).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: /EurekAlert/ })).toHaveAttribute('href', EXHIBITS.find((i) => i.id === 'petase').source.url)
  })

  it('opens the story given in the address (NOVA’s « Lire la fiche »)', async () => {
    renderAt('/exposition?story=slack')
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(pageText('exhibition.items.slack.accident'))).toBeInTheDocument()
  })

  it('marks an imagined story as « Projection imaginée »', async () => {
    renderAt('/exposition')
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(pageText('exhibition.items.whales.name')) }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(pageText('content.fiction'))).toBeInTheDocument()
    expect(within(dialog).getByText(pageText('exhibition.fictionNotice'))).toBeInTheDocument()
    expect(within(dialog).queryByRole('link')).toBeNull()
  })
})
