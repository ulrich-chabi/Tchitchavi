import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { CheckoutModal, type CheckoutTarget } from './components/CheckoutModal'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { TrustCenter, type TrustTopic } from './components/TrustCenter'
import type { CustomChapterData, Work } from './data/demoWorks'
import { uiCopy } from './data/i18n'
import { studioProjectToWork, type StudioProject } from './data/studioTypes'
import type { PurchasedChapterRecord } from './lib/n2Api'
import {
  getNavHistorySnapshot,
  initNavHistory,
  pushNavHistory,
  subscribeNavHistory,
  syncNavHistoryOnPopState,
} from './lib/navHistory'
import {
  ACCOUNT_PATH,
  ADMIN_PATH,
  chapterSalesPath,
  creatorPath,
  CREATORS_PATH,
  followInternalLink,
  STUDIO_HOME_PATH,
  STUDIO_RULES_PATH,
  studioChapterEditorPath,
  studioWorkChaptersPath,
  studioWorkPath,
  trustPaths,
  trustTopicByPath,
  workPath,
  type BackTarget,
} from './lib/routing'
import { AccountPage } from './pages/AccountPage'
import { AdminModerationPage } from './pages/AdminModerationPage'
import { ChapterSalesPage } from './pages/ChapterSalesPage'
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
import { WorkDetailPage } from './pages/WorkDetailPage'
import { useLibraryState } from './state/useLibraryState'
import './App.css'

type Page =
  | 'home'
  | 'discover'
  | 'creators'
  | 'creator'
  | 'work'
  | 'chapter-sales'
  | 'reader'
  | 'library'
  | 'account'
  | 'admin'
  | 'studio-home'
  | 'studio-rules'
  | 'studio-work'
  | 'studio-chapters'
  | 'studio-chapter-editor'
  | 'trust'
  | 'not-found'

type ParsedRoute = {
  page: Page
  workId?: string
  chapterNumber?: number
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

function parseRoute(): ParsedRoute {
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
  if (path === ACCOUNT_PATH) return { page: 'account' }
  if (path === ADMIN_PATH) return { page: 'admin' }

  if (path === STUDIO_HOME_PATH || path === '/publier') {
    return { page: 'studio-home' }
  }

  if (path === STUDIO_RULES_PATH) {
    return { page: 'studio-rules' }
  }

  const studioChapterMatch = path.match(/^\/devenir-createur\/oeuvre\/([^/]+)\/chapitres\/([^/]+)$/)
  if (studioChapterMatch) {
    return {
      page: 'studio-chapter-editor',
      studioProjectId: decodeURIComponent(studioChapterMatch[1]),
      studioChapterId: decodeURIComponent(studioChapterMatch[2]),
    }
  }

  const studioChaptersMatch = path.match(/^\/devenir-createur\/oeuvre\/([^/]+)\/(?:chapitres|tarifs)$/)
  if (studioChaptersMatch) {
    return {
      page: 'studio-chapters',
      studioProjectId: decodeURIComponent(studioChaptersMatch[1]),
    }
  }

  const studioWorkMatch = path.match(/^\/devenir-createur\/oeuvre\/([^/]+)$/)
  if (studioWorkMatch) {
    return {
      page: 'studio-work',
      studioProjectId: decodeURIComponent(studioWorkMatch[1]),
    }
  }

  if (trustTopicByPath[path]) {
    return { page: 'trust', trustTopic: trustTopicByPath[path] }
  }

  const chapterSalesMatch = path.match(/^\/oeuvre\/[^/]+\/([^/]+)\/chapitre\/(\d+)$/)
  if (chapterSalesMatch) {
    return {
      page: 'chapter-sales',
      workId: decodeURIComponent(chapterSalesMatch[1]),
      chapterNumber: Math.max(1, Number(chapterSalesMatch[2]) || 1),
    }
  }

  const workMatch = path.match(/^\/oeuvre\/[^/]+\/([^/]+)$/)
  if (workMatch) {
    return { page: 'work', workId: decodeURIComponent(workMatch[1]) }
  }

  const readMatch = path.match(/^\/lire\/([^/]+)$/)
  if (readMatch) {
    return { page: 'reader', workId: decodeURIComponent(readMatch[1]) }
  }

  return { page: 'not-found' }
}

function getRouteLabel(route: ParsedRoute, works: Work[], studioProjects: StudioProject[]): string {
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
      return works.find((w) => w.id === route.workId)?.title || 'Série'
    case 'chapter-sales': {
      const w = works.find((item) => item.id === route.workId)
      return w ? `${w.title} · Ch. ${route.chapterNumber ?? 1}` : `Chapitre ${route.chapterNumber ?? 1}`
    }
    case 'reader': {
      const w = works.find((item) => item.id === route.workId)
      return w ? `Lecture · ${w.title}` : 'Lecture'
    }
    case 'library':
      return uiCopy.libraryTitle
    case 'account':
      return 'Compte'
    case 'admin':
      return 'Validation Web Label'
    case 'studio-home':
      return 'Mes séries'
    case 'studio-rules':
      return 'Guide créateurs'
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
    case 'trust':
      return 'Informations'
    default:
      return uiCopy.navHome
  }
}

export default function App() {
  const library = useLibraryState()
  const allWorks = library.allWorks

  const [theme, setTheme] = useState<'dark' | 'light'>(readInitialTheme)
  const [menuOpen, setMenuOpen] = useState(false)

  const initialRoute = useMemo(() => parseRoute(), [])
  const [page, setPage] = useState<Page>(initialRoute.page)
  const [selectedWorkId, setSelectedWorkId] = useState<string>(initialRoute.workId ?? '')
  const [salesChapterNumber, setSalesChapterNumber] = useState<number>(initialRoute.chapterNumber ?? 1)
  const [ephemeralPreviewWork, setEphemeralPreviewWork] = useState<Work | null>(null)
  const [readerStartPage, setReaderStartPage] = useState(1)
  const [readerChapterIndex, setReaderChapterIndex] = useState(0)
  const [creatorName, setCreatorName] = useState<string>(initialRoute.creatorName ?? '')
  const [trustTopic, setTrustTopic] = useState<TrustTopic>(initialRoute.trustTopic ?? 'terms')
  const [discoverGenre, setDiscoverGenre] = useState<string>(initialRoute.discoverGenre ?? 'all')
  const [studioProjectId, setStudioProjectId] = useState<string>(initialRoute.studioProjectId ?? '')
  const [studioChapterId, setStudioChapterId] = useState<string>(initialRoute.studioChapterId ?? '')
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null)
  const [routeEpoch, setRouteEpoch] = useState(0)

  const navHistory = useSyncExternalStore(subscribeNavHistory, getNavHistorySnapshot)
  useEffect(() => {
    initNavHistory(getRouteLabel(initialRoute, allWorks, library.studioProjects))
  }, [initialRoute, allWorks, library.studioProjects])

  const selectedWork = useMemo(() => {
    const publicMatch = allWorks.find((w) => w.id === selectedWorkId)
    if (publicMatch) return publicMatch
    if (ephemeralPreviewWork && ephemeralPreviewWork.id === selectedWorkId) return ephemeralPreviewWork
    const studioMatch = library.studioProjects.find((p) => p.id === selectedWorkId)
    if (studioMatch) return studioProjectToWork(studioMatch)
    return null
  }, [allWorks, selectedWorkId, ephemeralPreviewWork, library.studioProjects])

  const activeStudioProject = useMemo(
    () => library.studioProjects.find((p) => p.id === studioProjectId) ?? null,
    [library.studioProjects, studioProjectId],
  )

  const activeStudioChapter = useMemo(() => {
    if (!activeStudioProject) return null
    return activeStudioProject.chapters.find((c) => c.id === studioChapterId) ?? null
  }, [activeStudioProject, studioChapterId])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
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
    } else if (page === 'chapter-sales' && selectedWork) {
      document.title = `Chapitre ${salesChapterNumber} · ${selectedWork.title}${suffix}`
    } else if (page === 'reader' && selectedWork) {
      document.title = `Lecture · ${selectedWork.title}${suffix}`
    } else if (page === 'creator' && creatorName) {
      document.title = creatorName + suffix
    } else if (page === 'library') {
      document.title = uiCopy.libraryTitle + suffix
    } else if (page === 'account') {
      document.title = 'Compte' + suffix
    } else if (page === 'admin') {
      document.title = 'Validation Web Label' + suffix
    } else if (page === 'studio-home') {
      document.title = `Mes séries · Espace créateur${suffix}`
    } else if (page === 'studio-rules') {
      document.title = `Guide créateurs${suffix}`
    } else if (page === 'studio-work' && activeStudioProject) {
      document.title = `Fiche · ${activeStudioProject.title || 'Nouvelle série'}${suffix}`
    } else if (page === 'studio-chapters' && activeStudioProject) {
      document.title = `Chapitres & Ventes · ${activeStudioProject.title || 'Nouvelle série'}${suffix}`
    } else if (page === 'studio-chapter-editor' && activeStudioChapter) {
      document.title = `${activeStudioChapter.title || 'Chapitre'} · Éditeur${suffix}`
    } else if (page === 'trust') {
      document.title = uiCopy.footerInfo + suffix
    } else {
      document.title = '404' + suffix
    }
  }, [page, selectedWork, salesChapterNumber, creatorName, activeStudioProject, activeStudioChapter])

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const next = parseRoute()
      const restoreScrollY = syncNavHistoryOnPopState(
        event.state,
        getRouteLabel(next, allWorks, library.studioProjects),
      )

      setPage(next.page)
      if (next.workId) setSelectedWorkId(next.workId)
      if (next.chapterNumber) setSalesChapterNumber(next.chapterNumber)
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
      setEphemeralPreviewWork(work)
      setSelectedWorkId(work.id)
      setPage('work')
      pushNavigation(workPath(work), work.title)
    },
    [pushNavigation],
  )

  const openChapterSales = useCallback(
    (work: Work, chapterNum: number) => {
      setMenuOpen(false)
      setEphemeralPreviewWork(work)
      setSelectedWorkId(work.id)
      setSalesChapterNumber(chapterNum)
      setPage('chapter-sales')
      pushNavigation(chapterSalesPath(work, chapterNum), `${work.title} · Ch. ${chapterNum}`)
    },
    [pushNavigation],
  )

  const openReader = useCallback(
    (work: Work, startPage = 1, chapterIndex = 0) => {
      setMenuOpen(false)
      setEphemeralPreviewWork(work)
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

  const goAccount = useCallback(() => {
    setMenuOpen(false)
    setPage('account')
    pushNavigation(ACCOUNT_PATH, 'Compte')
  }, [pushNavigation])

  const goAdmin = useCallback(() => {
    setMenuOpen(false)
    setPage('admin')
    pushNavigation(ADMIN_PATH, 'Validation Web Label')
  }, [pushNavigation])

  const goStudioHome = useCallback(() => {
    setMenuOpen(false)
    setPage('studio-home')
    pushNavigation(STUDIO_HOME_PATH, 'Mes séries')
  }, [pushNavigation])

  const goStudioRules = useCallback(() => {
    setMenuOpen(false)
    setPage('studio-rules')
    pushNavigation(STUDIO_RULES_PATH, 'Guide créateurs')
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

  const openTrust = useCallback(
    (topic: TrustTopic) => {
      setMenuOpen(false)
      setTrustTopic(topic)
      setPage('trust')
      pushNavigation(trustPaths[topic], 'Informations')
    },
    [pushNavigation],
  )

  const openChapterCheckout = useCallback((work: Work, chapter: CustomChapterData) => {
    setCheckoutTarget({ work, chapter })
  }, [])

  const openPurchasedChapter = useCallback(
    (record: PurchasedChapterRecord) => {
      const existingWork = allWorks.find((w) => w.id === record.workId)
      if (existingWork) {
        const chIdx = record.chapterId
          ? Math.max(
              0,
              (existingWork.customChapters ?? []).findIndex((c) => c.id === record.chapterId),
            )
          : Math.max(0, (record.chapterNumber ?? 1) - 1)
        openReader(existingWork, 1, chIdx)
        return
      }
      const chNum = record.chapterNumber ?? 1
      const fallbackWork: Work = {
        id: record.workId,
        slug: record.workSlug,
        title: record.workTitle ?? 'Série Afrocomics',
        creator: record.workCreator ?? 'Créateur Afrocomics',
        country: '',
        genre: 'Série',
        format: 'Série',
        language: 'Français',
        price: 0,
        chapters: 1,
        pages: 1,
        description: '',
        longDescription: '',
        art: 'coral',
        mark: '✦',
        coverImage: record.workCoverUrl || '/artworks/cover-niani.jpg',
        is_demo: false,
        customChapters: [
          {
            id: record.chapterId ?? `${record.workId}-ch-${chNum}`,
            chapterNumber: chNum,
            title: record.chapterTitle ?? `Chapitre ${chNum}`,
            isFree: false,
            priceAmount: record.amountMinor,
            priceCurrency: record.currency,
            freePreviewPages: 0,
            plates: [],
          },
        ],
      }
      openReader(fallbackWork, 1, 0)
    },
    [allWorks, openReader],
  )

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
  const isStudioSubpage =
    page === 'studio-work' || page === 'studio-chapters' || page === 'studio-chapter-editor'

  const isWaitingForData =
    (library.catalogLoading &&
      ((page === 'home' && allWorks.length === 0) ||
        ((page === 'work' || page === 'chapter-sales' || page === 'reader') && !selectedWork))) ||
    (isStudioSubpage && !activeStudioProject && (!library.authReady || library.studioLoading))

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
          profile={library.profile}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          onCloseMenu={() => setMenuOpen(false)}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onGoHome={goHome}
          onGoDiscover={() => goDiscover('all')}
          onGoCreators={goCreators}
          onGoLibrary={goLibrary}
          onGoPublish={goStudioHome}
          onGoAccount={goAccount}
          onGoAdmin={goAdmin}
        />
      )}

      <main id="main-content" tabIndex={-1}>
        {isWaitingForData ? (
          <section className="not-found-page">
            <span className="section-kicker">AFROCOMICS · SUPABASE N2</span>
            <h1>Chargement en cours…</h1>
            <p>Récupération des données en temps réel.</p>
          </section>
        ) : (
          <>
            {page === 'home' && (
              <HomePage
                works={allWorks}
                creators={library.catalogCreators}
                unlockedIds={library.unlockedIds}
                unlockedChapterIds={library.unlockedChapterIds}
                displayCurrency={library.profile?.preferredCurrency}
                onOpenWork={openWork}
                onOpenChapterSales={openChapterSales}
                onReadPreview={(work) => openReader(work, 1, 0)}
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
                unlockedChapterIds={library.unlockedChapterIds}
                displayCurrency={library.profile?.preferredCurrency}
                initialGenre={discoverGenre}
                onOpenWork={openWork}
              />
            )}

            {page === 'creators' && (
              <CreatorsPage
                key={`creators-${routeEpoch}`}
                works={allWorks}
                creators={library.catalogCreators}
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
                creators={library.catalogCreators}
                isFavorite={library.favoriteIds.includes(selectedWork.id)}
                isCreatorOwner={Boolean(
                  library.profile?.creatorId &&
                    selectedWork.creatorId &&
                    selectedWork.creatorId === library.profile.creatorId,
                )}
                isAdmin={library.profile?.role === 'admin'}
                unlockedIds={library.unlockedIds}
                unlockedChapterIds={library.unlockedChapterIds}
                displayCurrency={library.profile?.preferredCurrency}
                progress={library.progressByWork[selectedWork.id]}
                back={makeBackTarget('/decouvrir', t.navSearch, t.backCatalog, () => goDiscover('all'))}
                onOpenReader={openReader}
                onOpenChapterCheckout={openChapterCheckout}
                onOpenChapterSales={openChapterSales}
                onToggleFavorite={library.toggleFavorite}
                onOpenCreator={openCreator}
                onOpenWork={openWork}
              />
            )}

            {page === 'chapter-sales' && selectedWork && (
              <ChapterSalesPage
                work={selectedWork}
                chapterNumber={salesChapterNumber}
                unlockedChapterIds={library.unlockedChapterIds}
                isCreatorOwner={Boolean(
                  library.profile?.creatorId &&
                    selectedWork.creatorId &&
                    selectedWork.creatorId === library.profile.creatorId,
                )}
                isAdmin={library.profile?.role === 'admin'}
                displayCurrency={library.profile?.preferredCurrency}
                back={makeBackTarget(workPath(selectedWork), selectedWork.title, `Retour · ${selectedWork.title}`, () =>
                  openWork(selectedWork),
                )}
                onOpenReader={openReader}
                onOpenChapterCheckout={openChapterCheckout}
                onOpenWork={openWork}
                onOpenChapterSales={openChapterSales}
                onOpenCreator={openCreator}
              />
            )}

            {page === 'reader' && selectedWork && (
              <ReaderPage
                key={`${selectedWork.id}-${readerChapterIndex}-${readerStartPage}`}
                work={selectedWork}
                chapterIndex={readerChapterIndex}
                initialPage={readerStartPage}
                unlockedChapterIds={library.unlockedChapterIds}
                displayCurrency={library.profile?.preferredCurrency}
                prefs={library.readerPrefs}
                back={makeBackTarget(workPath(selectedWork), selectedWork.title, `Retour · ${selectedWork.title}`, () =>
                  openWork(selectedWork),
                )}
                onUpdatePrefs={library.updateReaderPrefs}
                onSaveProgress={library.saveProgress}
                onOpenNextChapter={switchReaderChapter}
                onOpenChapterCheckout={openChapterCheckout}
              />
            )}

            {page === 'creator' && (
              <CreatorProfilePage
                creatorName={creatorName}
                works={allWorks}
                creators={library.catalogCreators}
                isFollowing={library.followedCreators.includes(creatorName)}
                unlockedIds={library.unlockedIds}
                unlockedChapterIds={library.unlockedChapterIds}
                displayCurrency={library.profile?.preferredCurrency}
                back={makeBackTarget(CREATORS_PATH, t.navCreators, t.backCreators, goCreators)}
                onToggleFollow={library.toggleFollowCreator}
                onOpenWork={openWork}
              />
            )}

            {page === 'library' && (
              <LibraryPage
                key={`library-${routeEpoch}`}
                works={allWorks}
                creators={library.catalogCreators}
                isSignedIn={library.isSignedIn}
                favoriteIds={library.favoriteIds}
                unlockedIds={library.unlockedIds}
                unlockedChapterIds={library.unlockedChapterIds}
                purchasedChapters={library.purchasedChapters}
                displayCurrency={library.profile?.preferredCurrency}
                followedCreators={library.followedCreators}
                progressByWork={library.progressByWork}
                onOpenWork={openWork}
                onResumeWork={(work, startPage, chapterIndex) => openReader(work, startPage, chapterIndex)}
                onOpenPurchasedChapter={openPurchasedChapter}
                onOpenCreator={openCreator}
                onGoDiscover={() => goDiscover('all')}
              />
            )}

            {page === 'account' && (
              <AccountPage
                key={library.profile?.id ?? 'guest'}
                isSupabaseConfigured={library.isSupabaseConfigured}
                authReady={library.authReady}
                profile={library.profile}
                works={allWorks}
                purchasedChapters={library.purchasedChapters}
                back={makeBackTarget('/', t.navHome, t.notFoundHome, goHome)}
                onSignIn={library.signIn}
                onSignUp={library.signUp}
                onSignOut={library.signOut}
                onSaveProfile={library.saveProfile}
                onGoLibrary={goLibrary}
                onGoStudio={goStudioHome}
                onGoAdmin={goAdmin}
                onOpenWork={openWork}
                onOpenChapterSales={openChapterSales}
                onOpenPurchasedChapter={openPurchasedChapter}
              />
            )}

            {page === 'admin' && (
              <AdminModerationPage
                authReady={library.authReady}
                profile={library.profile}
                back={makeBackTarget(ACCOUNT_PATH, 'Compte', 'Retour · Compte', goAccount)}
                onPreviewWork={(work) => openReader(work, 1, 0)}
                onCatalogChanged={async () => {
                  await Promise.all([library.refreshCatalog(), library.refreshStudioProjects()])
                }}
              />
            )}

            {/* DEDICATED CREATOR STUDIO PAGES (1 page = 1 function, Chariow chapter model) */}
            {page === 'studio-home' && (
              <StudioDashboardPage
                isSupabaseConfigured={library.isSupabaseConfigured}
                isSignedIn={library.isSignedIn}
                studioLoading={library.studioLoading}
                projects={library.studioProjects}
                storageWarning={library.storageWarning}
                onGoAccount={goAccount}
                onCreateProject={library.createStudioProject}
                onOpenWorkEditor={goStudioWork}
                onOpenWorkChapters={goStudioChapters}
                onOpenRules={goStudioRules}
                onOpenPublicWork={openWork}
              />
            )}

            {page === 'studio-rules' && (
              <StudioRulesPage
                back={makeBackTarget(STUDIO_HOME_PATH, 'Mes séries', 'Retour à mes séries', goStudioHome)}
                onCreateProjectAndOpen={() => {
                  if (library.isSupabaseConfigured && !library.isSignedIn) {
                    goAccount()
                    return
                  }
                  void library.createStudioProject().then((created) => goStudioWork(created.id))
                }}
              />
            )}

            {page === 'studio-work' && activeStudioProject && (
              <StudioWorkDetailsPage
                key={activeStudioProject.id}
                project={activeStudioProject}
                canDelete={library.isSignedIn || library.studioProjects.length > 1}
                storageWarning={library.storageWarning}
                onUpdateProject={library.updateStudioProject}
                onDeleteProject={library.deleteStudioProject}
                onGoDashboard={goStudioHome}
                onGoDetails={goStudioWork}
                onGoChapters={goStudioChapters}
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
                onOpenChapterEditor={goStudioChapterEditor}
                onOpenPublicWork={openWork}
                onOpenChapterSales={openChapterSales}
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
                onReviseChapterPricing={library.reviseChapterPricing}
                onAddPlates={library.addPlatesToChapter}
                onMovePlate={library.movePlate}
                onDeletePlate={library.deletePlate}
                onGoDashboard={goStudioHome}
                onGoDetails={goStudioWork}
                onGoChapters={goStudioChapters}
                onOpenChapterEditor={goStudioChapterEditor}
                onOpenPublicWork={openWork}
                onOpenChapterSales={openChapterSales}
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
              ((page === 'work' || page === 'chapter-sales' || page === 'reader') && !selectedWork) ||
              ((page === 'studio-work' || page === 'studio-chapters') && !activeStudioProject) ||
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
          </>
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
        key={`${checkoutTarget?.chapter.id ?? 'none'}-${library.profile?.preferredCurrency ?? checkoutTarget?.chapter.priceCurrency ?? 'XOF'}`}
        target={checkoutTarget}
        defaultCurrency={library.profile?.preferredCurrency ?? checkoutTarget?.chapter.priceCurrency ?? 'XOF'}
        isSignedIn={library.isSignedIn}
        isSupabaseConfigured={library.isSupabaseConfigured}
        onClose={() => setCheckoutTarget(null)}
        onRequireAuth={goAccount}
        onConfirmCheckout={library.completeChapterCheckout}
      />
    </div>
  )
}
