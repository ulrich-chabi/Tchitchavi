import '@fontsource-variable/inter'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { preloadPrerenderedRoute } from './lib/routeChunks'

function hasSavedDarkTheme(): boolean {
  try {
    return window.localStorage.getItem('afrocomics:theme:v2') === 'dark'
  } catch {
    return false
  }
}

async function mountApp() {
  const rootEl = document.getElementById('root')!
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'
  const prerenderedPath = rootEl.dataset.prerenderPath
  const matchesPrerender =
    Boolean(prerenderedPath) &&
    prerenderedPath === currentPath &&
    rootEl.firstElementChild !== null &&
    window.location.search === ''

  const routeMatched = matchesPrerender ? await preloadPrerenderedRoute(currentPath) : false

  const tree = (
    <StrictMode>
      <App />
    </StrictMode>
  )

  if (matchesPrerender && routeMatched && !hasSavedDarkTheme()) {
    hydrateRoot(rootEl, tree)
  } else {
    createRoot(rootEl).render(tree)
  }
}

void mountApp()

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js')
  })
}
