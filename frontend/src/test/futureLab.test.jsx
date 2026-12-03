import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AppProviders } from '../app/AppProviders'
import { invalidFields, toPayload } from '../data/futureLab'
import { translate } from '../i18n/translate'

const pageText = (key, params) => translate(document.documentElement.lang || 'fr', key, params)

const SAMPLE = { id: 1, problem: 'Les forêts brûlent de plus en plus.', name: 'Sentinelle verte', description: 'Des capteurs sur les arbres.', howItWorks: 'Ils alertent les pompiers.', author: 'Nova', likes: 2, createdAt: '2026-12-03T10:00:00.000Z' }

/** A small fake API: answers like the real backend. */
function fakeApi({ inventions = [SAMPLE], failList = false, postStatus = 201 } = {}) {
  const calls = []
  global.fetch = vi.fn(async (url, options = {}) => {
    calls.push({ url, method: options.method ?? 'GET', body: options.body && JSON.parse(options.body) })
    const json = (status, data) => ({ ok: status < 400, status, json: async () => data })
    if (url.includes('/inventions?')) return failList ? Promise.reject(new TypeError('Failed to fetch')) : json(200, { inventions })
    if (url.endsWith('/like')) return json(200, { likes: 3 })
    if (url.endsWith('/report')) return json(200, { hidden: false })
    if (url.endsWith('/inventions') && options.method === 'POST') {
      if (postStatus === 422) return json(422, { error: { code: 'INAPPROPRIATE_CONTENT', message: 'x', details: [{ field: 'description' }] } })
      return json(201, { invention: { ...JSON.parse(options.body), id: 2, likes: 0, author: JSON.parse(options.body).author ?? null, createdAt: '2026-12-03T11:00:00.000Z' } })
    }
    return json(200, { status: 'ok' })
  })
  return calls
}

const renderLab = () =>
  render(
    <MemoryRouter initialEntries={['/lab']}>
      <AppProviders>
        <App />
      </AppProviders>
    </MemoryRouter>,
  )

const fill = (id, value) => fireEvent.change(screen.getByLabelText(new RegExp(pageText(`lab.fields.${id}`))), { target: { value } })

describe('Future Lab form rules (EF-11)', () => {
  it('checks lengths like the server and leaves out an empty nickname', () => {
    const draft = { problem: 'Trop court', name: 'AB', description: 'Une description assez longue', howItWorks: 'Une explication assez longue', author: '  ' }
    expect(invalidFields(draft)).toEqual(['name'])
    expect(invalidFields({ ...draft, problem: 'court' })).toEqual(['problem', 'name'])
    expect(toPayload({ ...draft, name: '  Sentinelle   verte ' })).toEqual({ problem: 'Trop court', name: 'Sentinelle verte', description: 'Une description assez longue', howItWorks: 'Une explication assez longue' })
  })
})

describe('Future Lab page', () => {
  const realFetch = global.fetch
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    global.fetch = realFetch
  })

  it('shows the gallery with the visitor label, and appreciates an idea once', async () => {
    const calls = fakeApi()
    renderLab()
    const card = (await screen.findByRole('heading', { name: 'Sentinelle verte' })).closest('article')
    expect(within(card).getByText(pageText('content.visitor'))).toBeInTheDocument()
    await act(async () => fireEvent.click(within(card).getByRole('button', { name: new RegExp(pageText('lab.like')) })))
    const button = within(card).getByRole('button', { name: new RegExp(pageText('lab.liked')) })
    expect(button).toBeDisabled()
    await waitFor(() => expect(within(card).getByText('3')).toBeInTheDocument())
    expect(calls.filter((c) => c.url.endsWith('/like'))).toHaveLength(1)
  })

  it('sends a new invention and puts it at the top of the gallery', async () => {
    const calls = fakeApi()
    renderLab()
    await screen.findByRole('heading', { name: 'Sentinelle verte' })
    fill('problem', 'Les villes ont trop chaud en été.')
    fill('name', 'Toit-nuage')
    fill('description', 'Un toit qui fabrique de petits nuages.')
    fill('howItWorks', 'Il vaporise de l’eau de pluie récupérée.')
    await act(async () => fireEvent.click(screen.getByRole('button', { name: new RegExp(pageText('lab.send')) })))
    expect(await screen.findByText(pageText('lab.sent'))).toBeInTheDocument()
    const post = calls.find((c) => c.method === 'POST' && c.url.endsWith('/inventions'))
    expect(post.body).toEqual({ problem: 'Les villes ont trop chaud en été.', name: 'Toit-nuage', description: 'Un toit qui fabrique de petits nuages.', howItWorks: 'Il vaporise de l’eau de pluie récupérée.' })
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(headings.indexOf('Toit-nuage')).toBeLessThan(headings.indexOf('Sentinelle verte'))
  })

  it('does not send an incomplete form', async () => {
    const calls = fakeApi()
    renderLab()
    await screen.findByRole('heading', { name: 'Sentinelle verte' })
    fill('name', 'X')
    await act(async () => fireEvent.click(screen.getByRole('button', { name: new RegExp(pageText('lab.send')) })))
    expect(calls.some((c) => c.method === 'POST')).toBe(false)
    expect(screen.getAllByText(pageText('lab.tooShort', { min: 10 })).length).toBeGreaterThan(0)
  })

  it('explains a refusal for inappropriate words', async () => {
    fakeApi({ postStatus: 422 })
    renderLab()
    await screen.findByRole('heading', { name: 'Sentinelle verte' })
    fill('problem', 'Les villes ont trop chaud en été.')
    fill('name', 'Toit-nuage')
    fill('description', 'Un toit qui fabrique de petits nuages.')
    fill('howItWorks', 'Il vaporise de l’eau de pluie récupérée.')
    await act(async () => fireEvent.click(screen.getByRole('button', { name: new RegExp(pageText('lab.send')) })))
    expect(await screen.findByRole('alert')).toHaveTextContent(pageText('lab.errors.words'))
  })

  it('stays usable when the server is unreachable', async () => {
    fakeApi({ failList: true })
    renderLab()
    expect(await screen.findByText(pageText('lab.offline'))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: new RegExp(pageText('lab.retry')) })).toBeInTheDocument()
  })
})
