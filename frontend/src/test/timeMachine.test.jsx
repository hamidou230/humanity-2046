import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { AppProviders } from '../app/AppProviders'
import { findArtifact } from '../data/artifacts'
import ar from '../data/i18n/ar.json'
import en from '../data/i18n/en.json'
import fr from '../data/i18n/fr.json'
import { KINDS, YEARS } from '../data/timeMachine'

const DICTIONARIES = { fr, en, ar }
const lookup = (dict, key) => key.split('.').reduce((node, part) => node?.[part], dict)

describe('Time Machine data (EF-07, §9)', () => {
  it('offers exactly 2006, 2016, 2026, 2036 and 2046', () => {
    expect(YEARS.map((y) => y.year)).toEqual([2006, 2016, 2026, 2036, 2046])
  })

  it.each(YEARS.map((y) => [y.year, y]))('%s: four items with the right content type', (year, entry) => {
    for (const kind of KINDS) {
      const item = entry.items[kind]
      if (year > 2026) {
        // Imagined years: always fiction, never a source.
        expect(item.type).toBe('fiction')
        expect(item.source).toBeNull()
      } else {
        expect(item.type).not.toBe('fiction')
        expect(item.source.url).toMatch(/^https:\/\//)
      }
      if (item.artifact) expect(findArtifact(item.artifact), item.artifact).not.toBeNull()
    }
  })

  it.each(Object.keys(DICTIONARIES))('%s: every text exists', (lang) => {
    const dict = DICTIONARIES[lang]
    for (const { year } of YEARS) {
      for (const key of ['era', 'tagline', ...KINDS.flatMap((k) => [`${k}.title`, `${k}.text`])]) {
        expect(lookup(dict, `timeMachine.years.${year}.${key}`), `${lang} ${year}.${key}`).toBeTypeOf('string')
      }
    }
  })
})

describe('Time Machine page (2D, no WebGL in tests)', () => {
  const renderPage = () =>
    render(
      <MemoryRouter initialEntries={['/time-machine']}>
        <AppProviders>
          <App />
        </AppProviders>
      </MemoryRouter>,
    )

  it('starts today, then travels to an imagined year with the fiction label', async () => {
    renderPage()
    const dial = await screen.findByRole('radiogroup')
    expect(within(dial).getByRole('radio', { name: /2026/ })).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(within(dial).getByRole('radio', { name: /2046/ }))
    expect(within(dial).getByRole('radio', { name: /2046/ })).toHaveAttribute('aria-checked', 'true')
    expect(await screen.findByText(/HUMANITY 2046 (ouvre ses portes|opens its doors)/)).toBeInTheDocument()
    expect(screen.getAllByText(/Projection imaginée|Imagined projection/).length).toBeGreaterThanOrEqual(4)
  })

  it('moves between years with the arrow keys', async () => {
    renderPage()
    const dial = await screen.findByRole('radiogroup')
    fireEvent.keyDown(dial, { key: 'ArrowLeft' })
    expect(within(dial).getByRole('radio', { name: /2016/ })).toHaveAttribute('aria-checked', 'true')
    fireEvent.keyDown(dial, { key: 'Home' })
    expect(within(dial).getByRole('radio', { name: /2006/ })).toHaveAttribute('aria-checked', 'true')
  })

  it('opens the exhibited object card from a year', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /Voir l'objet exposé|See the exhibited object/ }))
    expect(await screen.findByRole('dialog')).toHaveTextContent(/Waymo/)
  })
})
