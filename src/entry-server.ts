import { createElement, StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'
import { TrustCenter } from './components/TrustCenter'
import { registerSyncRouteModules } from './lib/routeChunks'
import { CreatorsPage } from './pages/CreatorsPage'
import { DiscoverPage } from './pages/DiscoverPage'
import { StudioRulesPage } from './pages/studio/StudioRulesPage'

export { buildRouteJsonLd, DEFAULT_PUBLIC_ORIGIN, STATIC_SEO_ROUTES } from './config/seoRoutes'

registerSyncRouteModules({
  DiscoverPage,
  CreatorsPage,
  StudioRulesPage,
  TrustCenter,
})

export function renderRoute(routePath: string): string {
  return renderToString(createElement(StrictMode, null, createElement(App, { initialPath: routePath })))
}
