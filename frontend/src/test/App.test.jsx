import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { AppProviders } from '../app/AppProviders'
import { HALLS } from '../data/halls'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders>
        <App />
      </AppProviders>
    </MemoryRouter>,
  )
}

describe('App routing', () => {
  it('lets the visitor skip the Time Portal, then shows the entry button', () => {
    renderAt('/')
    expect(screen.queryByRole('link', { name: /ENTER THE MUSEUM/i })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Skip the introduction|Passer l'introduction/i }))
    expect(screen.getByRole('link', { name: /ENTER THE MUSEUM/i })).toHaveAttribute('href', '/lobby')
  })

  it('skips the Time Portal automatically on a later visit', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: /ENTER THE MUSEUM/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Replay the introduction|Revoir l'introduction/i })).toBeInTheDocument()
  })

  it('lists the six halls in the lobby', async () => {
    renderAt('/lobby')
    for (const hall of HALLS) {
      expect(await screen.findByRole('link', { name: new RegExp(`HALL ${hall.number}`) })).toHaveAttribute(
        'href',
        `/hall/${hall.id}`,
      )
    }
  })

  it('shows a 404 for an unknown hall', async () => {
    renderAt('/hall/atlantis')
    expect(await screen.findByText('ERROR 404')).toBeInTheDocument()
  })
})

describe('Hall 01 — Artificial Intelligence (2D mode, no WebGL in tests)', () => {
  it('lists the four exhibits, three historical and one imagined', async () => {
    renderAt('/hall/ai')
    for (const name of [/AlphaGo/, /Transformer/, /ChatGPT/, /Babel/]) {
      expect(await screen.findByRole('button', { name })).toBeInTheDocument()
    }
  })

  it('opens a historical card with its facts and source', async () => {
    renderAt('/hall/ai')
    fireEvent.click(await screen.findByRole('button', { name: /AlphaGo/ }))
    const card = await screen.findByRole('dialog')
    expect(card).toHaveTextContent(/Lee Sedol/)
    expect(card).toHaveTextContent(/2016/)
    expect(screen.getByRole('link', { name: /AlphaGo’s ultimate challenge/ })).toHaveAttribute('href', 'https://blog.google/technology/ai/alphagos-ultimate-challenge/')
  })

  it('clearly labels the imagined object as fiction, without a source', async () => {
    renderAt('/hall/ai')
    fireEvent.click(await screen.findByRole('button', { name: /Babel/ }))
    const card = await screen.findByRole('dialog')
    expect(card).toHaveTextContent(/Projection imaginée|Imagined projection/)
    expect(card).toHaveTextContent(/does not exist|n'existe pas/)
    expect(card.querySelector('a[href^="http"]')).toBeNull()
  })
})

describe('Every hall in 2D mode', () => {
  it.each(HALLS.filter((hall) => hall.hotspots).map((hall) => [hall.id]))('%s lists its exhibits and its interactive centrepiece', async (hallId) => {
    renderAt(`/hall/${hallId}`)
    expect(await screen.findAllByRole('button', { name: /\d{4}/ })).toHaveLength(4)
    expect(screen.getByText(/Interactive experience|Expérience interactive/)).toBeInTheDocument()
  })
})
