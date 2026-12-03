/**
 * Frontend configuration. Values come from Vite env variables (VITE_*),
 * set in .env.development / .env.production or on the hosting platform.
 * Never put secrets here: everything in VITE_* ends up in the public bundle.
 */
export const config = {
  // Empty in development: requests go to /api and Vite proxies them.
  apiUrl: (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, ''),
  apiTimeoutMs: 8000,
  // A sleeping free server takes up to ~1 minute to wake up.
  apiWakeTimeoutMs: 75000,
  // After this delay without answer, visitors are told that the server is waking up.
  wakingNoticeMs: 3000,
}
