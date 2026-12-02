import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

// jsdom has no matchMedia: provide a minimal one (no reduced-motion preference).
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })
}

// Vitest runs without globals, so Testing Library cannot register its own
// cleanup: unmount every rendered tree after each test.
afterEach(() => cleanup())
