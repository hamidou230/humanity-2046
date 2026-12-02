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
