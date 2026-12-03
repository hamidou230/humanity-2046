import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

// Self-hosted fonts (OFL licence) — no request to a third-party font CDN.
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import '@fontsource-variable/orbitron'
import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/600.css'
import './styles/index.css'

import App from './App.jsx'
import { AppProviders } from './app/AppProviders.jsx'
import { wakeApi } from './services/api.js'

// Wake the API (free hosting sleeps when idle) while the visitor watches the intro.
wakeApi()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AppProviders>
        <App />
      </AppProviders>
    </BrowserRouter>
  </StrictMode>,
)
