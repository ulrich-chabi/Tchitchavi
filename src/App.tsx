import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { CheckoutModal } from './components/CheckoutModal'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { TrustCenter, type TrustTopic } from './components/TrustCenter'
import { demoWorks, type Work } from './data/demoWorks'
import { uiCopy } from './data/i18n'
import type { StudioProject } from './data/studioTypes'
import {
  getNavHistorySnapshot,
  initNavHistory,
  pushNavHistory,
  subscribeNavHistory,
  syncNavHistoryOnPopState,
} from './lib/navHistory'
import {
  creatorPath,
  CREATORS_PATH,
  followInternalLink,
  STUDIO_HOME_PATH,
  STUDIO_RULES_PATH,
  studioChapterEditorPath,
  studioWorkChaptersPath,
  studioWorkPath,
  studioWorkPricingPath,
  trustPaths,
  trustTopicByPath,
  workPath,
  type BackTarget,
} from './lib/routing'
import { CreatorProfilePage } from './pages/CreatorProfilePage'
import { CreatorsPage } from './pages/CreatorsPage'
import { DiscoverPage } from './pages/DiscoverPage'
import { HomePage } from './pages/HomePage'
import { LibraryPage } from './pages/LibraryPage'
import { ReaderPage } from './pages/ReaderPage'
import { StudioChapterEditorPage } from './pages/studio/StudioChapterEditorPage'
import { StudioChaptersListPage } from './pages/studio/StudioChaptersListPage'
import { StudioDashboardPage } from './pages/studio/StudioDashboardPage'
import { StudioRulesPage } from './pages/studio/StudioRulesPage'
import { StudioWorkDetailsPage } from './pages/studio/StudioWorkDetailsPage'
import { StudioWorkPricingPage } from './pages/studio/StudioWorkPricingPage'
import { WorkDetailPage } from './pages/WorkDetailPage'
import { useLibraryState } from './state/useLibraryState'
import './App.css'

type Page =
  | 'home'
  | 'discover'
  | 'creators'
  | 'creator'
  | 'work'
  | 'reader'
  | 'library'
  | 'studio-home'
  | 'studio-rules'
  | 'studio-work'
  | 'studio-chapters'
  | 'studio-chapter-editor'
  | 'studio-pricing'
  | 'trust'
  | 'not-found'

type ParsedRoute = {
  page: Page
  work?: Work
  creatorName?: string
  trustTopic?: TrustTopic
  discoverGenre?: string
  studioProjectId?: string
  studioChapterId?: string
}

function readInitialTheme(): 'dark' | 'light' {
  try {
    const saved = window.localStorage.getItem('afrocomics:theme:v2')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore storage errors
  }
  return 'light'
}

function parseRoute(allWorks: Work[], studioProjects: StudioProject[]): ParsedRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const params = new URLSearchParams(window.location.search)

  const creatorParam = params.get('createur')
  if (creatorParam) {
    return { page: 'creator', creatorName: creatorParam }
  }

  if (path === '/') return { page: 'home' }

  if (path === '/decouvrir') {
    return { page: 'discover', discoverGenre: params.get('genre') || 'all' }
  }

  if (path === CREATORS_PATH) return { page: 'creators' }
  if (path === '/bibliotheque') return { page: 'library' }

  if (path === STUDIO_HOME_PATH || path === '/publier') {
    return { page: 'studio-home' }
  }

  if (path === STUDIO_RULES_PATH) {
    return { page: 'studio-rules' }
  }

  const studioChapterMatch = path.match(/^\/devenir-createur\/oeuvre\/([^/]+)\/chapitres\/([^/]+)$/)
  if (studioChapterMatch) {
    const projectId = decodeURIComponent(studioChapterMatch[1])
    const chapterId = decodeURIComponent(studioChapterMatch[2])
    const proj = studioProjects.find((p) => p.id === projectId)
    const ch = proj?.chapters.find((c) => c.id === chapterId)
    return proj && ch
      ? { page: 'studio-chapter-editor', studioProjectId: proj.id, studioChapterId: ch.id }
      : { page: 'not-found' }
  }

  const studioChaptersMatch = path.match(/^\/devenir-createur\/oeuvre\/([^/]+)\/chapitres$/)
  if (studioChaptersMatch) {
    const projectId = decodeURIComponent(studioChaptersMatch[1])
    const proj = studioProjects.find((p) => p.id === projectId)
    return proj ? { page: 'studio-chapters', studioProjectId: proj.id } : { page: 'not-found' }
  }

  const studioPricingMatch = path.match(/^\/devenir-createur\/oeuvre\/([^/]+)\/tarifs$/)
  if (studioPricingMatch) {
    const projectId = decodeURIComponent(studioPricingMatch[1])
    const proj = studioProjects.find((p) => p.id === projectId)
    return proj ? { page: 'studio-pricing', studioProjectId: proj.id } : { page: 'not-found' }
  }

  const studioWorkMatch = path.match(/^\/devenir-createur\/oeuvre\/([^/]+)$/)
  if (studioWorkMatch) {
    const projectId = decodeURIComponent(studioWorkMatch[1])
    const proj = studioProjects.find((p) => p.id === projectId)
    return proj ? { page: 'studio-work', studioProjectId: proj.id } : { page: 'not-found' }
  }

  if (trustTopicByPath[path]) {
    return { page: 'trust', trustTopic: trustTopicByPath[path] }
  }

  const workMatch = path.match(/^\/oeuvre\/[^/]+\/([^/]+)$/)
  if (workMatch) {
    const targetId = decodeURIComponent(workMatch[1])
    const found = allWorks.find((w) => w.id === targetId)
    return found ? { page: 'work', work: found } : { page: 'not-found' }
  }

  const readMatch = path.match(/^\/lire\/([^/]+)$/)
  if (readMatch) {
    const targetId = decodeURIComponent(readMatch[1])
    const found = allWorks.find((w) => w.id === targetId)
    return found ? { page: 'reader', work: found } : { page: 'not-found' }
  }

  return { page: 'not-found' }
}

function getRouteLabel(route: ParsedRoute, studioProjects: StudioProject[]): string {
  switch (route.page) {
    case 'home':
      return uiCopy.navHome
    case 'discover':
      return uiCopy.navSearch
    case 'creators':
      return uiCopy.navCreators
    case 'creator':
      return route.creatorName || uiCopy.navCreators
    case 'work':
      return route.work?.title || 'Œuvre'
    case 'reader':
      return route.work ? `Lecture · ${route.work.title}` : 'Lecture'
    case 'library':
      return uiCopy.libraryTitle
    case 'studio-home':
      return 'Mes œuvres'
    case 'studio-rules':
      return 'Règles créateurs'
    case 'studio-work': {
      const p = studioProjects.find((item) => item.id === route.studioProjectId)
      return p?.title.trim() ? `Fiche · ${p.title.trim()}` : 'Fiche'
    }
    case 'studio-chapters': {
      const p = studioProjects.find((item) => item.id === route.studioProjectId)
      return p?.title.trim() ? `Chapitres · ${p.title.trim()}` : 'Chapitres'
    }
    case 'studio-chapter-editor': {
      const p = studioProjects.find((item) => item.id === route.studioProjectId)
      const ch = p?.chapters.find((c) => c.id === route.studioChapterId)
      return ch?.title.trim() || 'Éditeur chapitre'
    }
    case 'studio-pricing': {
      const p = studioProjects.find((item) => item.id === route.studioProjectId)
      return p?.title.trim() ? `Tarifs · ${p.title.trim()}` : 'Tarifs'
    }
    case 'trust':
      return 'Informations'
    default:
      return uiCopy.navHome
  }
}

export default function App() {
  const library = useLibraryState()
  const allWorks = useMemo(
    () => [...library.publishedStudioWorks, ...demoWorks],
    [library.publishedStudioWorks],
  )

  const [theme, setTheme] = useState<'dark' | 'light'>(readInitialTheme)
  const [menuOpen, setMenuOpen] = useState(false)

  const initialRoute = useMemo(
    () => parseRoute(allWorks, library.studioProjects),
    [allWorks, library.studioProjects],
  )
  const [page, setPage] = useState<Page>(initialRoute.page)
  const [selectedWorkId, setSelectedWorkId] = useState<string>(initialRoute.work?.id ?? demoWorks[0].id)
  const [readerStartPage, setReaderStartPage] = useState(1)
  const [readerChapterIndex, setReaderChapterIndex] = useState(0)
  const [creatorName, setCreatorName] = useState<string>(initialRoute.creatorName ?? '')
  const [trustTopic, setTrustTopic] = useState<TrustTopic>(initialRoute.trustTopic ?? 'terms')
  const [discoverGenre, setDiscoverGenre] = useState<string>(initialRoute.discoverGenre ?? 'all')
  const [studioProjectId, setStudioProjectId] = useState<string>(
    initialRoute.studioProjectId ?? library.studioProjects[0]?.id ?? '',
  )
  const [studioChapterId, setStudioChapterId] = useState<string>(
    initialRoute.studioChapterId ?? library.studioProjects[0]?.chapters[0]?.id ?? '',
  )
  const [checkoutWork, setCheckoutWork] = useState<Work | null>(null)
  const [routeEpoch, setRouteEpoch] = useState(0)

  // Synchronized in-app history store for dynamic context-aware Back navigation & scroll restoration
  const navHistory = useSyncExternalStore(subscribeNavHistory, getNavHistorySnapshot)
  useEffect(() => {
    initNavHistory(getRouteLabel(initialRoute, library.studioProjects))
  }, [initialRoute, library.studioProjects])

  const selectedWork = useMemo(
    () => allWorks.find((w) => w.id === selectedWorkId) ?? allWorks[0],
    [allWorks, selectedWorkId],
  )

  const activeStudioProject = useMemo(
    () => library.studioProjects.find((p) => p.id === studioProjectId) ?? null,
    [library.studioProjects, studioProjectId],
  )

  const activeStudioChapter = useMemo(() => {
    if (!activeStudioProject) return null
    return activeStudioProject.chapters.find((c) => c.id === studioChapterId) ?? null
  }, [activeStudioProject, studioChapterId])

  useEffect(() => {
    const metaScheme = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
    if (metaScheme) metaScheme.content = theme
    const metaThemeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (metaThemeColor) metaThemeColor.content = theme === 'dark' ? '#090B10' : '#F7F5EF'
    try {
      window.localStorage.setItem('afrocomics:theme:v2', theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

  useEffect(() => {
    const suffix = ' — Afrocomics'
    if (page === 'home') {
      document.title = 'Afrocomics — Récits illustrés & créations vérifiées'
    } else if (page === 'discover') {
      document.title = uiCopy.navSearch + suffix
    } else if (page === 'creators') {
      document.title = uiCopy.navCreators + suffix
    } else if (page === 'work' && selectedWork) {
      document.title = selectedWork.title + suffix
    } else if (page === 'reader' && selectedWork) {
      document.title = `Lecture · ${selectedWork.title}${suffix}`
    } else if (page === 'creator' && creatorName) {
      document.title = creatorName + suffix
    } else if (page === 'library') {
      document.title = uiCopy.libraryTitle + suffix
    } else if (page === 'studio-home') {
      document.title = `Mes œuvres · Espace créateur${suffix}`
    } else if (page === 'studio-rules') {
      document.title = `Règles créateurs${suffix}`
    } else if (page === 'studio-work' && activeStudioProject) {
      document.title = `Fiche · ${activeStudioProject.title || 'Nouvelle œuvre'}${suffix}`
    } else if (page === 'studio-chapters' && activeStudioProject) {
      document.title = `Chapitres · ${activeStudioProject.title || 'Nouvelle œuvre'}${suffix}`
    } else if (page === 'studio-chapter-editor' && activeStudioChapter) {
      document.title = `${activeStudioChapter.title || 'Chapitre'} · Éditeur${suffix}`
    } else if (page === 'studio-pricing' && activeStudioProject) {
      document.title = `Tarifs · ${activeStudioProject.title || 'Nouvelle œuvre'}${suffix}`
    } else if (page === 'trust') {
      document.title = uiCopy.footerInfo + suffix
    } else {
      document.title = '404' + suffix
    }
  }, [page, selectedWork, creatorName, activeStudioProject, activeStudioChapter])

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const next = parseRoute(allWorks, library.studioProjects)
      const restoreScrollY = syncNavHistoryOnPopState(
        event.state,
        getRouteLabel(next, library.studioProjects),
      )

      setPage(next.page)
      if (next.work) setSelectedWorkId(next.work.id)
      if (next.creatorName) setCreatorName(next.creatorName)
      if (next.trustTopic) setTrustTopic(next.trustTopic)
      if (next.discoverGenre) setDiscoverGenre(next.discoverGenre)
      if (next.studioProjectId) setStudioProjectId(next.studioProjectId)
      if (next.studioChapterId) setStudioChapterId(next.studioChapterId)
      setRouteEpoch((prev) => prev + 1)
      setMenuOpen(false)

      window.requestAnimationFrame(() => {
        window.scrollTo({ top: restoreScrollY, behavior: 'auto' })
      })
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [allWorks, library.studioProjects])

  const pushNavigation = useCallback((nextUrl: string, nextLabel: string) => {
    if (pushNavHistory(nextUrl, nextLabel)) {
      setRouteEpoch((epoch) => epoch + 1)
    }
  }, [])

  const goHome = useCallback(() => {
    setMenuOpen(false)
    setPage('home')
    pushNavigation('/', uiCopy.navHome)
  }, [pushNavigation])

  const goCreators = useCallback(() => {
    setMenuOpen(false)
    setPage('creators')
    pushNavigation(CREATORS_PATH, uiCopy.navCreators)
  }, [pushNavigation])

  const goDiscover = useCallback(
    (presetGenre = 'all') => {
      setMenuOpen(false)
      setDiscoverGenre(presetGenre)
      setPage('discover')
      const url = presetGenre !== 'all' ? `/decouvrir?genre=${encodeURIComponent(presetGenre)}` : '/decouvrir'
      pushNavigation(url, uiCopy.navSearch)
    },
    [pushNavigation],
  )

  const openWork = useCallback(
    (work: Work) => {
      setMenuOpen(false)
      setSelectedWorkId(work.id)
      setPage('work')
      pushNavigation(workPath(work), work.title)
    },
    [pushNavigation],
  )

  const openReader = useCallback(
    (work: Work, startPage = 1, chapterIndex = 0) => {
      setMenuOpen(false)
      setSelectedWorkId(work.id)
      setReaderStartPage(startPage)
      setReaderChapterIndex(chapterIndex)
      setPage('reader')
      pushNavigation(`/lire/${encodeURIComponent(work.id)}`, `Lecture · ${work.title}`)
    },
    [pushNavigation],
  )

  const switchReaderChapter = useCallback((nextChapterIndex: number) => {
    setReaderChapterIndex(nextChapterIndex)
    setReaderStartPage(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openCreator = useCallback(
    (name: string) => {
      setMenuOpen(false)
      setCreatorName(name)
      setPage('creator')
      pushNavigation(creatorPath(name), name)
    },
    [pushNavigation],
  )

  const goLibrary = useCallback(() => {
    setMenuOpen(false)
    setPage('library')
    pushNavigation('/bibliotheque', uiCopy.libraryTitle)
  }, [pushNavigation])

  const goStudioHome = useCallback(() => {
    setMenuOpen(false)
    setPage('studio-home')
    pushNavigation(STUDIO_HOME_PATH, 'Mes œuvres')
  }, [pushNavigation])

  const goStudioRules = useCallback(() => {
    setMenuOpen(false)
    setPage('studio-rules')
    pushNavigation(STUDIO_RULES_PATH, 'Règles créateurs')
  }, [pushNavigation])

  const goStudioWork = useCallback(
    (workId: string) => {
      const proj = library.studioProjects.find((p) => p.id === workId)
      const title = proj?.title.trim() ? `Fiche · ${proj.title.trim()}` : 'Fiche'
      setMenuOpen(false)
      setStudioProjectId(workId)
      setPage('studio-work')
      pushNavigation(studioWorkPath(workId), title)
    },
    [library.studioProjects, pushNavigation],
  )

  const goStudioChapters = useCallback(
    (workId: string) => {
      const proj = library.studioProjects.find((p) => p.id === workId)
      const title = proj?.title.trim() ? `Chapitres · ${proj.title.trim()}` : 'Chapitres'
      setMenuOpen(false)
      setStudioProjectId(workId)
      setPage('studio-chapters')
      pushNavigation(studioWorkChaptersPath(workId), title)
    },
    [library.studioProjects, pushNavigation],
  )

  const goStudioChapterEditor = useCallback(
    (workId: string, chapterId: string) => {
      const proj = library.studioProjects.find((p) => p.id === workId)
      const ch = proj?.chapters.find((c) => c.id === chapterId)
      setMenuOpen(false)
      setStudioProjectId(workId)
      setStudioChapterId(chapterId)
      setPage('studio-chapter-editor')
      pushNavigation(studioChapterEditorPath(workId, chapterId), ch?.title.trim() || 'Éditeur chapitre')
    },
    [library.studioProjects, pushNavigation],
  )

  const goStudioPricing = useCallback(
    (workId: string) => {
      const proj = library.studioProjects.find((p) => p.id === workId)
      const title = proj?.title.trim() ? `Tarifs · ${proj.title.trim()}` : 'Tarifs'
      setMenuOpen(false)
      setStudioProjectId(workId)
      setPage('studio-pricing')
      pushNavigation(studioWorkPricingPath(workId), title)
    },
    [library.studioProjects, pushNavigation],
  )

  const openTrust = useCallback(
    (topic: TrustTopic) => {
      setMenuOpen(false)
      setTrustTopic(topic)
      setPage('trust')
      pushNavigation(trustPaths[topic], 'Informations')
    },
    [pushNavigation],
  )

  // Dynamic BackTarget resolver: always returns to the true origin page if user navigated here in-app
  const previousEntry = navHistory.cursor > 0 ? navHistory.stack[navHistory.cursor - 1] : null

  const makeBackTarget = useCallback(
    (fallbackHref: string, fallbackOriginName: string, fallbackLabel: string, fallbackNav: () => void): BackTarget => {
      if (previousEntry) {
        return {
          href: previousEntry.url,
          originName: previousEntry.label,
          label: `Retour · ${previousEntry.label}`,
          onBack: () => window.history.back(),
        }
      }
      return {
        href: fallbackHref,
        originName: fallbackOriginName,
        label: fallbackLabel,
        onBack: fallbackNav,
      }
    },
    [previousEntry],
  )

  const t = uiCopy
  const libraryBadgeCount = library.favoriteIds.length + library.unlockedIds.length

  return (
    <div className={`site-shell ${theme === 'light' ? 'theme-light' : ''}`}>
      <a className="skip-link" href="#main-content">
        {t.skipToContent}
      </a>

      {page !== 'reader' && (
        <SiteHeader
          page={page}
          theme={theme}
          menuOpen={menuOpen}
          libraryCount={libraryBadgeCount}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          onCloseMenu={() => setMenuOpen(false)}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onGoHome={goHome}
          onGoDiscover={() => goDiscover('all')}
          onGoCreators={goCreators}
          onGoLibrary={goLibrary}
          onGoPublish={goStudioHome}
        />
      )}

      <main id="main-content" tabIndex={-1}>
        {page === 'home' && (
          <HomePage
            works={allWorks}
            unlockedIds={library.unlockedIds}
            onOpenWork={openWork}
            onReadPreview={(work) => openReader(work, 1)}
            onOpenDiscover={(genre) => goDiscover(genre ?? 'all')}
            onOpenCreators={goCreators}
            onOpenCreator={openCreator}
            onOpenPublish={goStudioHome}
            onOpenStudioRules={goStudioRules}
          />
        )}

        {page === 'discover' && (
          <DiscoverPage
            key={`discover-${routeEpoch}`}
            works={allWorks}
            unlockedIds={library.unlockedIds}
            initialGenre={discoverGenre}
            onOpenWork={openWork}
          />
        )}

        {page === 'creators' && (
          <CreatorsPage
            key={`creators-${routeEpoch}`}
            works={allWorks}
            followedCreators={library.followedCreators}
            onToggleFollow={library.toggleFollowCreator}
            onOpenCreator={openCreator}
            onOpenStudio={goStudioHome}
          />
        )}

        {page === 'work' && selectedWork && (
          <WorkDetailPage
            work={selectedWork}
            allWorks={allWorks}
            isFavorite={library.favoriteIds.includes(selectedWork.id)}
            isUnlocked={library.unlockedIds.includes(selectedWork.id)}
            progress={library.progressByWork[selectedWork.id]}
            back={makeBackTarget('/decouvrir', t.navSearch, t.backCatalog, () => goDiscover('all'))}
            onOpenReader={openReader}
            onOpenCheckout={(work) => setCheckoutWork(work)}
            onToggleFavorite={library.toggleFavorite}
            onOpenCreator={openCreator}
            onOpenWork={openWork}
          />
        )}

        {page === 'reader' && selectedWork && (
          <ReaderPage
            key={`${selectedWork.id}-${readerChapterIndex}-${readerStartPage}`}
            work={selectedWork}
            chapterIndex={readerChapterIndex}
            initialPage={readerStartPage}
            isUnlocked={library.unlockedIds.includes(selectedWork.id)}
            prefs={library.readerPrefs}
            back={makeBackTarget(workPath(selectedWork), selectedWork.title, `Retour · ${selectedWork.title}`, () =>
              openWork(selectedWork),
            )}
            onUpdatePrefs={library.updateReaderPrefs}
            onSaveProgress={library.saveProgress}
            onOpenNextChapter={switchReaderChapter}
            onOpenCheckout={(work) => setCheckoutWork(work)}
          />
        )}

        {page === 'creator' && (
          <CreatorProfilePage
            creatorName={creatorName}
            works={allWorks}
            isFollowing={library.followedCreators.includes(creatorName)}
            unlockedIds={library.unlockedIds}
            back={makeBackTarget(CREATORS_PATH, t.navCreators, t.backCreators, goCreators)}
            onToggleFollow={library.toggleFollowCreator}
            onOpenWork={openWork}
          />
        )}

        {page === 'library' && (
          <LibraryPage
            key={`library-${routeEpoch}`}
            works={allWorks}
            favoriteIds={library.favoriteIds}
            unlockedIds={library.unlockedIds}
            followedCreators={library.followedCreators}
            progressByWork={library.progressByWork}
            onOpenWork={openWork}
            onResumeWork={(work, startPage, chapterIndex) => openReader(work, startPage, chapterIndex)}
            onOpenCreator={openCreator}
            onGoDiscover={() => goDiscover('all')}
          />
        )}

        {/* DEDICATED CREATOR STUDIO PAGES (1 page = 1 function) */}
        {page === 'studio-home' && (
          <StudioDashboardPage
            projects={library.studioProjects}
            storageWarning={library.storageWarning}
            onCreateProject={library.createStudioProject}
            onOpenWorkEditor={goStudioWork}
            onOpenWorkChapters={goStudioChapters}
            onOpenWorkPricing={goStudioPricing}
            onOpenRules={goStudioRules}
            onOpenPublicWork={openWork}
          />
        )}

        {page === 'studio-rules' && (
          <StudioRulesPage
            back={makeBackTarget(STUDIO_HOME_PATH, 'Mes œuvres', 'Retour à mes œuvres', goStudioHome)}
            onCreateProjectAndOpen={() => {
              const created = library.createStudioProject()
              goStudioWork(created.id)
            }}
          />
        )}

        {page === 'studio-work' && activeStudioProject && (
          <StudioWorkDetailsPage
            key={activeStudioProject.id}
            project={activeStudioProject}
            canDelete={library.studioProjects.length > 1}
            storageWarning={library.storageWarning}
            onUpdateProject={library.updateStudioProject}
            onDeleteProject={library.deleteStudioProject}
            onGoDashboard={goStudioHome}
            onGoDetails={goStudioWork}
            onGoChapters={goStudioChapters}
            onGoPricing={goStudioPricing}
            onOpenPublicWork={openWork}
            onOpenReader={(work, startPage) => openReader(work, startPage ?? 1, 0)}
          />
        )}

        {page === 'studio-chapters' && activeStudioProject && (
          <StudioChaptersListPage
            key={activeStudioProject.id}
            project={activeStudioProject}
            onUpdateProject={library.updateStudioProject}
            onAddChapter={library.addChapter}
            onUpdateChapter={library.updateChapter}
            onDeleteChapter={library.deleteChapter}
            onMoveChapter={library.moveChapter}
            onGoDashboard={goStudioHome}
            onGoDetails={goStudioWork}
            onGoChapters={goStudioChapters}
            onGoPricing={goStudioPricing}
            onOpenChapterEditor={goStudioChapterEditor}
            onOpenPublicWork={openWork}
            onOpenReader={(work, startPage) => openReader(work, startPage ?? 1, 0)}
          />
        )}

        {page === 'studio-chapter-editor' && activeStudioProject && activeStudioChapter && (
          <StudioChapterEditorPage
            key={`${activeStudioProject.id}-${activeStudioChapter.id}`}
            project={activeStudioProject}
            chapter={activeStudioChapter}
            storageWarning={library.storageWarning}
            onUpdateProject={library.updateStudioProject}
            onUpdateChapter={library.updateChapter}
            onAddPlates={library.addPlatesToChapter}
            onMovePlate={library.movePlate}
            onDeletePlate={library.deletePlate}
            onGoDashboard={goStudioHome}
            onGoDetails={goStudioWork}
            onGoChapters={goStudioChapters}
            onGoPricing={goStudioPricing}
            onOpenChapterEditor={goStudioChapterEditor}
            onOpenPublicWork={openWork}
            onOpenReader={(work, startPage) => openReader(work, startPage ?? 1, 0)}
          />
        )}

        {page === 'studio-pricing' && activeStudioProject && (
          <StudioWorkPricingPage
            key={activeStudioProject.id}
            project={activeStudioProject}
            onUpdateProject={library.updateStudioProject}
            onRevisePricing={library.reviseProjectPricing}
            onGoDashboard={goStudioHome}
            onGoDetails={goStudioWork}
            onGoChapters={goStudioChapters}
            onGoPricing={goStudioPricing}
            onOpenPublicWork={openWork}
            onOpenReader={(work, startPage) => openReader(work, startPage ?? 1, 0)}
          />
        )}

        {page === 'trust' && (
          <TrustCenter
            topic={trustTopic}
            back={makeBackTarget('/', t.navHome, t.notFoundHome, goHome)}
          />
        )}

        {(page === 'not-found' ||
          ((page === 'studio-work' || page === 'studio-chapters' || page === 'studio-pricing') && !activeStudioProject) ||
          (page === 'studio-chapter-editor' && (!activeStudioProject || !activeStudioChapter))) && (
          <section className="not-found-page">
            <span className="section-kicker">{t.notFoundKicker}</span>
            <h1>{t.notFoundTitle}</h1>
            <p>{t.notFoundBody}</p>
            <a href="/" className="btn-primary" onClick={(e) => followInternalLink(e, goHome)}>
              <ArrowLeft size={16} aria-hidden="true" />
              {t.notFoundHome}
            </a>
          </section>
        )}
      </main>

      {page !== 'reader' && (
        <SiteFooter
          onGoHome={goHome}
          onGoDiscover={() => goDiscover('all')}
          onGoCreators={goCreators}
          onGoLibrary={goLibrary}
          onGoPublish={goStudioHome}
          onOpenTrust={openTrust}
        />
      )}

      <CheckoutModal
        work={checkoutWork}
        onClose={() => setCheckoutWork(null)}
        onConfirmUnlock={library.unlockWork}
      />
    </div>
  )
}
