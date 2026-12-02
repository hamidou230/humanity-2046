import { render, screen } from '@testing-library/react'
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
  it('shows the Time Portal entry button', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: /ENTER THE MUSEUM/i })).toHaveAttribute('href', '/lobby')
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
