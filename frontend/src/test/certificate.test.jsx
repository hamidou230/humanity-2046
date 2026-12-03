import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../App'
import { AppProviders } from '../app/AppProviders'
import { answer } from '../data/guide'
import { HALLS } from '../data/halls'
import { translate } from '../i18n/translate'
import { NAME_MAX, cleanName, serialFor } from '../utils/certificate'

const pageText = (key, params) => translate(document.documentElement.lang || 'fr', key, params)

describe('Certificate helpers (EF-14)', () => {
  it('keeps only a clean, short nickname', () => {
    expect(cleanName('  Nova   Explorer \n')).toBe('Nova Explorer')
    expect(cleanName('a\u0000b')).toBe('ab')
    expect(Array.from(cleanName('x'.repeat(60)))).toHaveLength(NAME_MAX)
    expect(cleanName('   ')).toBe('')
  })

  it('gives a stable serial number', () => {
    expect(serialFor('Nova', '2026-12-03')).toMatch(/^H2046-[0-9A-Z]{6}$/)
    expect(serialFor('Nova', '2026-12-03')).toBe(serialFor('Nova', '2026-12-03'))
    expect(serialFor('Nova', '2026-12-03')).not.toBe(serialFor('Nova', '2026-12-04'))
  })

  it('lets NOVA point to the certificate once the six halls are visited', () => {
    const t = (key, params) => translate('fr', key, params)
    const reply = answer({ id: 'where' }, { kind: 'lobby' }, t, { visitedHalls: HALLS.map((h) => h.id) })
    expect(reply.actions.map((a) => a.to)).toContain('/certificat')
  })
})

describe('Certificate page', () => {
  afterEach(() => localStorage.clear())

  const renderAt = (path) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppProviders>
          <App />
        </AppProviders>
      </MemoryRouter>,
    )

  it('stays locked until the six halls are visited', async () => {
    localStorage.setItem('h2046.visited', JSON.stringify(['ai', 'space']))
    renderAt('/certificat')
    expect(await screen.findByText(pageText('certificate.locked'))).toBeInTheDocument()
    expect(screen.getByText(pageText('certificate.lockedProgress', { count: 2, total: 6 }))).toBeInTheDocument()
    expect(screen.queryByLabelText(pageText('certificate.nameLabel'))).toBeNull()
  })

  it('asks only for a nickname, then shows the certificate with its download button', async () => {
    localStorage.setItem('h2046.visited', JSON.stringify(HALLS.map((h) => h.id)))
    renderAt('/certificat')
    const input = await screen.findByLabelText(pageText('certificate.nameLabel'))
    const create = screen.getByRole('button', { name: pageText('certificate.create') })
    expect(create).toBeDisabled()
    fireEvent.change(input, { target: { value: '  Nova  ' } })
    await act(async () => fireEvent.click(create))
    expect(screen.getByRole('img', { name: pageText('certificate.alt', { name: 'Nova' }) })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: pageText('certificate.download') })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('h2046.explorer')).name).toBe('Nova')
  })
})
