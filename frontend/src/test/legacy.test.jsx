import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AppProviders } from '../app/AppProviders'
import { guideContext, greeting } from '../data/guide'
import { MESSAGE_KINDS, isValidMessage, toMessagePayload } from '../data/legacy'
import { translate } from '../i18n/translate'

const pageText = (key, params) => translate(document.documentElement.lang || 'fr', key, params)

const SAMPLE = { id: 1, kind: 'wish', content: "J'espère que tout le monde aura de l'eau propre.", author: 'Nova', createdAt: '2026-12-03T10:00:00.000Z' }

/** A small fake API: answers like the real backend. */
function fakeApi({ messages = [SAMPLE], failList = false, postStatus = 201 } = {}) {
  const calls = []
  global.fetch = vi.fn(async (url, options = {}) => {
    calls.push({ url, method: options.method ?? 'GET', body: options.body && JSON.parse(options.body) })
    const json = (status, data) => ({ ok: status < 400, status, json: async () => data })
    if (url.endsWith('/report')) return json(200, { hidden: false })
    if (url.endsWith('/messages') && options.method === 'POST') {
      if (postStatus === 422) return json(422, { error: { code: 'INAPPROPRIATE_CONTENT', message: 'x', details: [{ field: 'content' }] } })
      const body = JSON.parse(options.body)
      return json(201, { message: { ...body, id: 2, author: body.author ?? null, createdAt: '2026-12-03T11:00:00.000Z' } })
    }
    if (url.endsWith('/messages')) return failList ? Promise.reject(new TypeError('Failed to fetch')) : json(200, { messages })
    return json(200, { status: 'ok' })
  })
  return calls
}

const renderLegacy = () =>
  render(
    <MemoryRouter initialEntries={['/legacy']}>
      <AppProviders>
        <App />
      </AppProviders>
    </MemoryRouter>,
  )

describe('Hall of Legacy rules (EF-12)', () => {
  it('checks the length like the server and leaves out an empty nickname', () => {
    expect(isValidMessage('ok')).toBe(false)
    expect(isValidMessage('  Bonjour 2046  ')).toBe(true)
    expect(isValidMessage('x'.repeat(281))).toBe(false)
    expect(toMessagePayload({ kind: 'idea', content: '  Des   jardins ', author: '  ' })).toEqual({ kind: 'idea', content: 'Des jardins' })
  })

  it('has every text in French, English and Arabic, and a NOVA greeting', () => {
    for (const lang of ['fr', 'en', 'ar']) {
      const t = (key, params) => translate(lang, key, params)
      for (const kind of MESSAGE_KINDS) {
        expect(t(`legacy.kinds.${kind.id}`)).not.toMatch(/legacy\./)
        expect(t(`legacy.placeholders.${kind.id}`)).not.toMatch(/legacy\./)
      }
      expect(greeting(guideContext('/legacy'), t)).not.toMatch(/guide\./)
    }
  })
})

describe('Hall of Legacy page', () => {
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('shows the wall, labelled as visitor contributions, and the final message', async () => {
    fakeApi()
    renderLegacy()
    expect(await screen.findByText(SAMPLE.content)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: pageText('legacy.title') })).toBeInTheDocument()
    expect(screen.getByText(pageText('content.visitor'))).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /The future is not something we discover\. It is something we build together\./ })).toBeInTheDocument()
  })

  it('sends a message and puts it on the wall', async () => {
    const calls = fakeApi({ messages: [] })
    renderLegacy()
    expect(await screen.findByText(pageText('legacy.empty'))).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: pageText('legacy.kinds.idea') }))
    fireEvent.change(screen.getByLabelText(pageText('legacy.contentLabel')), { target: { value: '  Des jardins sur tous les toits.  ' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: pageText('legacy.send') })))
    expect(calls.find((c) => c.method === 'POST').body).toEqual({ kind: 'idea', content: 'Des jardins sur tous les toits.' })
    expect(await screen.findByText('Des jardins sur tous les toits.')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(pageText('legacy.sent'))
  })

  it('does not send a too short message and explains a refused word', async () => {
    const calls = fakeApi({ postStatus: 422 })
    renderLegacy()
    await screen.findByText(SAMPLE.content)
    const field = screen.getByLabelText(pageText('legacy.contentLabel'))
    fireEvent.change(field, { target: { value: 'ok' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: pageText('legacy.send') })))
    expect(calls.some((c) => c.method === 'POST')).toBe(false)
    expect(field).toHaveAttribute('aria-invalid', 'true')
    fireEvent.change(field, { target: { value: 'Un message refusé par le filtre' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: pageText('legacy.send') })))
    expect(await screen.findByRole('alert')).toHaveTextContent(pageText('lab.errors.words'))
  })

  it('reports a message only after confirmation, once', async () => {
    const calls = fakeApi()
    renderLegacy()
    const note = (await screen.findByText(SAMPLE.content)).closest('article')
    fireEvent.click(within(note).getByRole('button', { name: pageText('lab.report') }))
    await act(async () => fireEvent.click(within(note).getByRole('button', { name: pageText('lab.reportYes') })))
    expect(calls.filter((c) => c.url.endsWith('/messages/1/report'))).toHaveLength(1)
    expect(within(note).getByText(pageText('lab.reported'))).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('h2046.legacyReported'))).toEqual([1])
  })

  it('stays usable when the server is unreachable', async () => {
    fakeApi({ failList: true })
    renderLegacy()
    expect(await screen.findByText(pageText('legacy.offline'))).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: pageText('lab.retry') })).toBeEnabled())
  })
})
