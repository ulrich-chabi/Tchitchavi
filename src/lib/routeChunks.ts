import { lazy, type ComponentType } from 'react'
import type { TrustCenter as TrustCenterType } from '../components/TrustCenter'
import type { AccountPage as AccountPageType } from '../pages/AccountPage'
import type { AdminModerationPage as AdminModerationPageType } from '../pages/AdminModerationPage'
import type { ChapterSalesPage as ChapterSalesPageType } from '../pages/ChapterSalesPage'
import type { CreatorProfilePage as CreatorProfilePageType } from '../pages/CreatorProfilePage'
import type { CreatorsPage as CreatorsPageType } from '../pages/CreatorsPage'
import type { DiscoverPage as DiscoverPageType } from '../pages/DiscoverPage'
import type { LibraryPage as LibraryPageType } from '../pages/LibraryPage'
import type { ReaderPage as ReaderPageType } from '../pages/ReaderPage'
import type { StudioChapterEditorPage as StudioChapterEditorPageType } from '../pages/studio/StudioChapterEditorPage'
import type { StudioChaptersListPage as StudioChaptersListPageType } from '../pages/studio/StudioChaptersListPage'
import type { StudioDashboardPage as StudioDashboardPageType } from '../pages/studio/StudioDashboardPage'
import type { StudioRulesPage as StudioRulesPageType } from '../pages/studio/StudioRulesPage'
import type { StudioWorkDetailsPage as StudioWorkDetailsPageType } from '../pages/studio/StudioWorkDetailsPage'
import type { WorkDetailPage as WorkDetailPageType } from '../pages/WorkDetailPage'
import { CREATORS_PATH, STUDIO_RULES_PATH, trustTopicByPath } from './routing'

export type SyncRouteRegistry = {
  DiscoverPage?: typeof DiscoverPageType
  CreatorsPage?: typeof CreatorsPageType
  StudioRulesPage?: typeof StudioRulesPageType
  TrustCenter?: typeof TrustCenterType
}

const syncRegistry: SyncRouteRegistry = {}

export function registerSyncRouteModules(modules: SyncRouteRegistry) {
  Object.assign(syncRegistry, modules)
}

export function getSyncRouteModules(): Readonly<SyncRouteRegistry> {
  return syncRegistry
}

const loadDiscover = () =>
  import('../pages/DiscoverPage').then((m) => {
    syncRegistry.DiscoverPage = m.DiscoverPage
    return { default: m.DiscoverPage }
  })

const loadCreators = () =>
  import('../pages/CreatorsPage').then((m) => {
    syncRegistry.CreatorsPage = m.CreatorsPage
    return { default: m.CreatorsPage }
  })

const loadStudioRules = () =>
  import('../pages/studio/StudioRulesPage').then((m) => {
    syncRegistry.StudioRulesPage = m.StudioRulesPage
    return { default: m.StudioRulesPage }
  })

const loadTrustCenter = () =>
  import('../components/TrustCenter').then((m) => {
    syncRegistry.TrustCenter = m.TrustCenter
    return { default: m.TrustCenter }
  })

export const LazyDiscoverPage = lazy(loadDiscover)
export const LazyCreatorsPage = lazy(loadCreators)
export const LazyCreatorProfilePage = lazy(() =>
  import('../pages/CreatorProfilePage').then((m) => ({ default: m.CreatorProfilePage })),
) as ComponentType<Parameters<typeof CreatorProfilePageType>[0]>
export const LazyWorkDetailPage = lazy(() =>
  import('../pages/WorkDetailPage').then((m) => ({ default: m.WorkDetailPage })),
) as ComponentType<Parameters<typeof WorkDetailPageType>[0]>
export const LazyChapterSalesPage = lazy(() =>
  import('../pages/ChapterSalesPage').then((m) => ({ default: m.ChapterSalesPage })),
) as ComponentType<Parameters<typeof ChapterSalesPageType>[0]>
export const LazyReaderPage = lazy(() =>
  import('../pages/ReaderPage').then((m) => ({ default: m.ReaderPage })),
) as ComponentType<Parameters<typeof ReaderPageType>[0]>
export const LazyLibraryPage = lazy(() =>
  import('../pages/LibraryPage').then((m) => ({ default: m.LibraryPage })),
) as ComponentType<Parameters<typeof LibraryPageType>[0]>
export const LazyAccountPage = lazy(() =>
  import('../pages/AccountPage').then((m) => ({ default: m.AccountPage })),
) as ComponentType<Parameters<typeof AccountPageType>[0]>
export const LazyAdminModerationPage = lazy(() =>
  import('../pages/AdminModerationPage').then((m) => ({ default: m.AdminModerationPage })),
) as ComponentType<Parameters<typeof AdminModerationPageType>[0]>
export const LazyStudioDashboardPage = lazy(() =>
  import('../pages/studio/StudioDashboardPage').then((m) => ({ default: m.StudioDashboardPage })),
) as ComponentType<Parameters<typeof StudioDashboardPageType>[0]>
export const LazyStudioRulesPage = lazy(loadStudioRules)
export const LazyStudioWorkDetailsPage = lazy(() =>
  import('../pages/studio/StudioWorkDetailsPage').then((m) => ({ default: m.StudioWorkDetailsPage })),
) as ComponentType<Parameters<typeof StudioWorkDetailsPageType>[0]>
export const LazyStudioChaptersListPage = lazy(() =>
  import('../pages/studio/StudioChaptersListPage').then((m) => ({ default: m.StudioChaptersListPage })),
) as ComponentType<Parameters<typeof StudioChaptersListPageType>[0]>
export const LazyStudioChapterEditorPage = lazy(() =>
  import('../pages/studio/StudioChapterEditorPage').then((m) => ({ default: m.StudioChapterEditorPage })),
) as ComponentType<Parameters<typeof StudioChapterEditorPageType>[0]>
export const LazyTrustCenter = lazy(loadTrustCenter)

export async function preloadPrerenderedRoute(pathname: string): Promise<boolean> {
  const clean = pathname.replace(/\/+$/, '') || '/'
  if (clean === '/') return true
  if (clean === '/decouvrir') {
    await loadDiscover()
    return true
  }
  if (clean === CREATORS_PATH) {
    await loadCreators()
    return true
  }
  if (clean === STUDIO_RULES_PATH) {
    await loadStudioRules()
    return true
  }
  if (trustTopicByPath[clean]) {
    await loadTrustCenter()
    return true
  }
  return false
}
