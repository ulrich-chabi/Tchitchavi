import { ArrowLeft } from 'lucide-react'
import { Suspense, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { CheckoutModal, type CheckoutTarget } from './components/CheckoutModal'
import { CreatorPixelConsentBar } from './components/CreatorPixelConsentBar'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { ToastBanner, type ToastMessage } from './components/ToastBanner'
import type { TrustTopic } from './components/TrustCenter'
import { DEFAULT_PUBLIC_ORIGIN, findStaticSeoRoute } from './config/seoRoutes'
import { DEFAULT_COVER_SRC, type CustomChapterData, type Work } from './data/catalogTypes'
import { uiCopy } from './data/i18n'
import { studioProjectToWork, type StudioProject } from './data/studioTypes'
import type { PurchasedChapterRecord } from './lib/afrocomicsApi'
import { trackEvent } from './lib/analytics'
import {
  getCreatorPixelConsent,
  setCreatorPixelConsent,
  trackCreatorPixelEvent,
  type CreatorPixelConsentState,
} from './lib/creatorPixels'
import {
  getNavHistoryServerSnapshot,
  getNavHistorySnapshot,
  initNavHistory,
  pushNavHistory,
  subscribeNavHistory,
  syncNavHistoryOnPopState,
} from './lib/navHistory'
import {
  getSyncRouteModules,
  LazyAccountPage,
  LazyAdminModerationPage,
  LazyChapterSalesPage,
  LazyCreatorProfilePage,
  LazyCreatorsPage,
  LazyDiscoverPage,
  LazyLibraryPage,
  LazyReaderPage,
  LazyStudioChapterEditorPage,
  LazyStudioChaptersListPage,
  LazyStudioDashboardPage,
  LazyStudioRulesPage,
  LazyStudioWorkDetailsPage,
  LazyTrustCenter,
  LazyWorkDetailPage,
} from './lib/routeChunks'
import {
  ACCOUNT_PATH,
  ADMIN_PATH,
  chapterSalesPath,
  creatorPath,
  CREATORS_PATH,
  followInternalLink,
  readerPath,
  replaceCurrentQuery,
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
import { HomePage } from './pages/HomePage'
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

type PostAuthIntent =
  | { kind: 'checkout'; work: Work; chapter: CustomChapterData }
  | { kind: 'checkout-bundle'; work: Work; chapterCount: number }
  | { kind: 'studio' }
  | { kind: 'admin' }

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
  if (typeof window === 'undefined') return 'light'
  try {
    const saved = window.localStorage.getItem('afrocomics:theme:v2')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore storage errors
  }
  return 'light'
}

function parseRoute(overridePath?: string): ParsedRoute {
  let rawPath = '/'
  let rawSearch = ''
  if (typeof overridePath === 'string') {
    const qIdx = overridePath.indexOf('?')
    rawPath = qIdx >= 0 ? overridePath.slice(0, qIdx) : overridePath
    rawSearch = qIdx >= 0 ? overridePath.slice(qIdx) : ''
  } else if (typeof window !== 'undefined') {
    rawPath = window.location.pathname
    rawSearch = window.location.search
  }
  const path = rawPath.replace(/\/+$/, '') || '/'
  const params = new URLSearchParams(rawSearch)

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
    const chParam = Number(params.get('ch'))
    return {
      page: 'reader',
      workId: decodeURIComponent(readMatch[1]),
      chapterNumber: Number.isFinite(chParam) && chParam >= 1 ? Math.floor(chParam) : 1,
    }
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

type AppProps = {
  initialPath?: string
}

export default function App({ initialPath }: AppProps) {
  const library = useLibraryState()
  const allWorks = library.allWorks

  const [theme, setTheme] = useState<'dark' | 'light'>(readInitialTheme)
  const [menuOpen, setMenuOpen] = useState(false)

  const initialRoute = useMemo(() => parseRoute(initialPath), [initialPath])
  const [page, setPage] = useState<Page>(initialRoute.page)
  const [selectedWorkId, setSelectedWorkId] = useState<string>(initialRoute.workId ?? '')
  const [salesChapterNumber, setSalesChapterNumber] = useState<number>(initialRoute.chapterNumber ?? 1)
  const [ephemeralPreviewWork, setEphemeralPreviewWork] = useState<Work | null>(null)
  const [readerStartPage, setReaderStartPage] = useState(1)
  const [readerChapterNumber, setReaderChapterNumber] = useState<number>(
    initialRoute.page === 'reader' ? (initialRoute.chapterNumber ?? 1) : 1,
  )
  const [creatorName, setCreatorName] = useState<string>(initialRoute.creatorName ?? '')
  const [trustTopic, setTrustTopic] = useState<TrustTopic>(initialRoute.trustTopic ?? 'terms')
  const [discoverGenre, setDiscoverGenre] = useState<string>(initialRoute.discoverGenre ?? 'all')
  const [studioProjectId, setStudioProjectId] = useState<string>(initialRoute.studioProjectId ?? '')
  const [studioChapterId, setStudioChapterId] = useState<string>(initialRoute.studioChapterId ?? '')
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null)
  const [postAuthIntent, setPostAuthIntent] = useState<PostAuthIntent | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [routeEpoch, setRouteEpoch] = useState(0)
  const [pixelConsent, setPixelConsent] = useState<CreatorPixelConsentState>(() => getCreatorPixelConsent())

  const notify = useCallback((text: string, kind: 'info' | 'success' | 'warn' = 'success') => {
    setToast({ id: Date.now() + Math.random(), text, kind })
  }, [])

  const navHistory = useSyncExternalStore(
    subscribeNavHistory,
    getNavHistorySnapshot,
    getNavHistoryServerSnapshot,
  )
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

  const resolvedReaderChapterIndex = useMemo(() => {
    const chList = selectedWork?.customChapters ?? []
    if (chList.length === 0) return Math.max(0, readerChapterNumber - 1)
    const found = chList.findIndex((c) => c.chapterNumber === readerChapterNumber)
    if (found >= 0) return found
    return Math.min(Math.max(0, readerChapterNumber - 1), chList.length - 1)
  }, [selectedWork, readerChapterNumber])

  useEffect(() => {
    if (document.documentElement.dataset.theme !== theme) {
      document.documentElement.dataset.theme = theme
    }
    const metaScheme = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
    if (metaScheme && metaScheme.content !== theme) metaScheme.content = theme
    const metaThemeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const nextColor = theme === 'dark' ? '#0E1015' : '#F7F4EC'
    if (metaThemeColor && metaThemeColor.content !== nextColor) metaThemeColor.content = nextColor
    try {
      window.localStorage.setItem('afrocomics:theme:v2', theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

  useEffect(() => {
    const suffix = ' | Afrocomics'
    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'
    const staticSeo = findStaticSeoRoute(currentPath)
    let nextTitle = staticSeo?.title ?? 'Afrocomics | Vendez et lisez des BD chapitre par chapitre'
    let nextDesc =
      staticSeo?.description ??
      'Importez vos images ou PDF, fixez votre prix en F CFA, € ou $ et partagez un lien de vente direct. Lecture dans le navigateur sans PDF piratable.'

    if (!staticSeo) {
      if (page === 'work' && selectedWork) {
        nextTitle = `${selectedWork.title}${suffix}`
        nextDesc = (selectedWork.description || selectedWork.longDescription || nextDesc).slice(0, 155)
      } else if (page === 'chapter-sales' && selectedWork) {
        const ch = selectedWork.customChapters?.find((c) => c.chapterNumber === salesChapterNumber)
        nextTitle = `Chapitre ${salesChapterNumber} · ${selectedWork.title}${suffix}`
        nextDesc = (ch?.summary?.trim() || selectedWork.description || nextDesc).slice(0, 155)
      } else if (page === 'reader' && selectedWork) {
        nextTitle = `Lecture · ${selectedWork.title}${suffix}`
      } else if (page === 'creator' && creatorName) {
        nextTitle = `${creatorName}${suffix}`
        nextDesc = `Découvrez les séries et chapitres publiés par ${creatorName} sur Afrocomics.`
      } else if (page === 'library') {
        nextTitle = uiCopy.libraryTitle + suffix
      } else if (page === 'account') {
        nextTitle = 'Compte' + suffix
      } else if (page === 'admin') {
        nextTitle = 'Validation Web Label' + suffix
      } else if (page === 'studio-home') {
        nextTitle = `Mes séries · Espace créateur${suffix}`
      } else if (page === 'studio-work' && activeStudioProject) {
        nextTitle = `Fiche · ${activeStudioProject.title || 'Nouvelle série'}${suffix}`
      } else if (page === 'studio-chapters' && activeStudioProject) {
        nextTitle = `Chapitres & Ventes · ${activeStudioProject.title || 'Nouvelle série'}${suffix}`
      } else if (page === 'studio-chapter-editor' && activeStudioChapter) {
        nextTitle = `${activeStudioChapter.title || 'Chapitre'} · Éditeur${suffix}`
      } else {
        nextTitle = '404' + suffix
      }
    }

    document.title = nextTitle
    const descMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (descMeta) descMeta.content = nextDesc
    const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]')
    if (ogTitle) ogTitle.content = nextTitle
    const ogDesc = document.querySelector<HTMLMetaElement>('meta[property="og:description"]')
    if (ogDesc) ogDesc.content = nextDesc

    const origin = (import.meta.env.VITE_PUBLIC_SITE_URL?.trim() || DEFAULT_PUBLIC_ORIGIN).replace(/\/+$/, '')
    const canonicalHref = currentPath === '/' ? `${origin}/` : `${origin}${currentPath}`
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonicalLink) {
      canonicalLink = document.createElement('link')
      canonicalLink.rel = 'canonical'
      document.head.appendChild(canonicalLink)
    }
    canonicalLink.href = canonicalHref

    trackEvent('page_view', { page_kind: page })
  }, [page, selectedWork, salesChapterNumber, creatorName, activeStudioProject, activeStudioChapter, trustTopic, routeEpoch])

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const next = parseRoute()
      const restoreScrollY = syncNavHistoryOnPopState(
        event.state,
        getRouteLabel(next, allWorks, library.studioProjects),
      )

      setPage(next.page)
      if (next.workId) setSelectedWorkId(next.workId)
      if (next.page === 'chapter-sales' && next.chapterNumber) setSalesChapterNumber(next.chapterNumber)
      if (next.page === 'reader') {
        setReaderChapterNumber(next.chapterNumber ?? 1)
        setReaderStartPage(1)
      }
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
      trackEvent('view_item', { item_type: 'work', work_id: work.id, genre: work.genre })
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
      trackEvent('view_item', { item_type: 'chapter', work_id: work.id, chapter_number: chapterNum })
    },
    [pushNavigation],
  )

  const openReader = useCallback(
    (work: Work, startPage = 1, chapterIndex = 0) => {
      const chNum = work.customChapters?.[chapterIndex]?.chapterNumber ?? chapterIndex + 1
      setMenuOpen(false)
      setEphemeralPreviewWork(work)
      setSelectedWorkId(work.id)
      setReaderStartPage(startPage)
      setReaderChapterNumber(chNum)
      setPage('reader')
      pushNavigation(readerPath(work.id, chNum), `Lecture · ${work.title}`)
    },
    [pushNavigation],
  )

  const switchReaderChapter = useCallback(
    (nextChapterIndex: number) => {
      const chNum = selectedWork?.customChapters?.[nextChapterIndex]?.chapterNumber ?? nextChapterIndex + 1
      setReaderChapterNumber(chNum)
      setReaderStartPage(1)
      const params = new URLSearchParams()
      if (chNum > 1) params.set('ch', String(chNum))
      replaceCurrentQuery(params)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [selectedWork],
  )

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
    setCheckoutTarget({ kind: 'chapter', work, chapter })
    trackEvent('begin_checkout', {
      work_id: work.id,
      chapter_id: chapter.id,
      chapter_number: chapter.chapterNumber,
      currency: chapter.priceCurrency,
    })
    trackCreatorPixelEvent(
      'InitiateCheckout',
      {
        contentId: chapter.id,
        contentName: `${work.title} · Ch. ${chapter.chapterNumber}`,
        value: chapter.priceAmount,
        currency: chapter.priceCurrency,
      },
      work.metaPixelId,
      work.tiktokPixelId,
    )
  }, [])

  const openBundleCheckout = useCallback((work: Work, chapterCount: number) => {
    if (!work.bundleEnabled || !work.bundlePriceAmount || work.bundlePriceAmount <= 0) return
    const bundleCurrency = work.bundlePriceCurrency ?? 'XOF'
    setCheckoutTarget({
      kind: 'bundle',
      work,
      chapterCount,
      bundlePriceAmount: work.bundlePriceAmount,
      bundlePriceCurrency: bundleCurrency,
    })
    trackEvent('begin_checkout', {
      work_id: work.id,
      purchase_kind: 'bundle',
      currency: bundleCurrency,
    })
    trackCreatorPixelEvent(
      'InitiateCheckout',
      {
        contentId: `bundle:${work.id}`,
        contentName: `Pack Intégral · ${work.title}`,
        value: work.bundlePriceAmount,
        currency: bundleCurrency,
      },
      work.metaPixelId,
      work.tiktokPixelId,
    )
  }, [])

  useEffect(() => {
    if (pixelConsent !== 'granted') return
    if ((page !== 'work' && page !== 'chapter-sales') || !selectedWork) return
    if (!selectedWork.metaPixelId && !selectedWork.tiktokPixelId) return

    const ch =
      page === 'chapter-sales'
        ? selectedWork.customChapters?.find((c) => c.chapterNumber === salesChapterNumber)
        : undefined
    trackCreatorPixelEvent(
      'ViewContent',
      {
        contentId: ch ? ch.id : selectedWork.id,
        contentName: ch ? `${selectedWork.title} · Ch. ${ch.chapterNumber}` : selectedWork.title,
        value: ch ? ch.priceAmount : selectedWork.startingPriceAmount ?? selectedWork.price,
        currency: ch ? ch.priceCurrency : selectedWork.startingPriceCurrency ?? 'XOF',
      },
      selectedWork.metaPixelId,
      selectedWork.tiktokPixelId,
    )
  }, [pixelConsent, page, selectedWork, salesChapterNumber])

  const handleToggleFavorite = useCallback(
    (workId: string) => {
      const exists = library.favoriteIds.includes(workId)
      library.toggleFavorite(workId)
      notify(exists ? 'Retiré de vos favoris.' : 'Ajouté à vos favoris.', 'info')
    },
    [library, notify],
  )

  const handleToggleFollowCreator = useCallback(
    (name: string) => {
      const exists = library.followedCreators.includes(name)
      library.toggleFollowCreator(name)
      notify(exists ? `Vous ne suivez plus ${name}.` : `Vous suivez désormais ${name}.`, 'info')
    },
    [library, notify],
  )

  const handleRequireCheckoutAuth = useCallback(() => {
    if (checkoutTarget) {
      if (checkoutTarget.kind === 'bundle') {
        setPostAuthIntent({
          kind: 'checkout-bundle',
          work: checkoutTarget.work,
          chapterCount: checkoutTarget.chapterCount,
        })
      } else {
        setPostAuthIntent({ kind: 'checkout', work: checkoutTarget.work, chapter: checkoutTarget.chapter })
      }
    }
    setCheckoutTarget(null)
    goAccount()
  }, [checkoutTarget, goAccount])

  const handleRequireStudioAuth = useCallback(() => {
    setPostAuthIntent({ kind: 'studio' })
    goAccount()
  }, [goAccount])

  const handleRequireAdminAuth = useCallback(() => {
    setPostAuthIntent({ kind: 'admin' })
    goAccount()
  }, [goAccount])

  const handleConfirmChapterCheckout = useCallback(
    async (
      purchaseKind: 'chapter' | 'bundle',
      workId: string,
      chapterId: string | undefined,
      currency: 'XOF' | 'EUR' | 'USD',
      paymentMethod: 'card' | 'paypal' | 'apple' | 'google',
      waiveWithdrawal: boolean,
      promoCode?: string,
    ) => {
      const activeTarget = checkoutTarget
      const returnUrl =
        activeTarget?.kind === 'bundle'
          ? workPath(activeTarget.work)
          : activeTarget
            ? readerPath(activeTarget.work.id, activeTarget.chapter.chapterNumber)
            : '/'
      const res = await library.startChapterCheckout(
        purchaseKind,
        workId,
        chapterId,
        currency,
        paymentMethod,
        waiveWithdrawal,
        returnUrl,
        promoCode,
      )
      if (res.ok && !res.redirectUrl) {
        if (activeTarget) {
          trackCreatorPixelEvent(
            'Purchase',
            {
              contentId: activeTarget.kind === 'bundle' ? `bundle:${activeTarget.work.id}` : activeTarget.chapter.id,
              contentName:
                activeTarget.kind === 'bundle'
                  ? `Pack Intégral · ${activeTarget.work.title}`
                  : `${activeTarget.work.title} · Ch. ${activeTarget.chapter.chapterNumber}`,
              value:
                activeTarget.kind === 'bundle'
                  ? activeTarget.bundlePriceAmount
                  : activeTarget.chapter.priceAmount,
              currency,
            },
            activeTarget.work.metaPixelId,
            activeTarget.work.tiktokPixelId,
          )
        }
        setCheckoutTarget(null)
        if (activeTarget?.kind === 'bundle') {
          notify(`Pack Intégral « ${activeTarget.work.title} » débloqué. Bonne lecture !`, 'success')
        } else if (page === 'reader' && selectedWorkId === workId) {
          notify('Chapitre débloqué : lecture complète activée.', 'success')
        } else if (activeTarget) {
          const chList = activeTarget.work.customChapters ?? []
          const idx = chList.findIndex(
            (c) => c.id === activeTarget.chapter.id || c.chapterNumber === activeTarget.chapter.chapterNumber,
          )
          openReader(activeTarget.work, 1, idx >= 0 ? idx : Math.max(0, activeTarget.chapter.chapterNumber - 1))
          notify(`Chapitre ${activeTarget.chapter.chapterNumber} débloqué. Bonne lecture !`, 'success')
        }
      }
      return res
    },
    [checkoutTarget, library, page, selectedWorkId, notify, openReader],
  )

  useEffect(() => {
    if (!postAuthIntent || !library.isSignedIn || !library.profile || library.studioLoading) return
    const intent = postAuthIntent
    const signedProfile = library.profile
    const timer = window.setTimeout(() => {
      setPostAuthIntent(null)

      if (intent.kind === 'studio') {
        goStudioHome()
        notify('Vous êtes connecté. Bienvenue dans votre espace créateur.', 'success')
        return
      }
      if (intent.kind === 'admin') {
        goAdmin()
        return
      }
      if (intent.kind === 'checkout-bundle') {
        const liveWork = allWorks.find((w) => w.id === intent.work.id) ?? intent.work
        openWork(liveWork)
        if (
          liveWork.bundleEnabled &&
          liveWork.bundlePriceAmount &&
          liveWork.bundlePriceAmount > 0 &&
          !library.bundleUnlockedWorkIds.includes(liveWork.id)
        ) {
          setCheckoutTarget({
            kind: 'bundle',
            work: liveWork,
            chapterCount: intent.chapterCount,
            bundlePriceAmount: liveWork.bundlePriceAmount,
            bundlePriceCurrency: liveWork.bundlePriceCurrency ?? 'XOF',
          })
          notify('Vous êtes connecté. Vous pouvez finaliser l’achat du Pack Intégral.', 'success')
        }
        return
      }
      if (intent.kind === 'checkout') {
        const liveWork = allWorks.find((w) => w.id === intent.work.id) ?? intent.work
        const isCreatorOwner = Boolean(
          signedProfile.creatorId && liveWork.creatorId && liveWork.creatorId === signedProfile.creatorId,
        )
        const isAdminUser = signedProfile.role === 'admin'
        const alreadyOwned =
          isCreatorOwner ||
          isAdminUser ||
          library.bundleUnlockedWorkIds.includes(liveWork.id) ||
          intent.chapter.isFree ||
          intent.chapter.priceAmount <= 0 ||
          library.unlockedChapterIds.includes(intent.chapter.id)

        if (alreadyOwned) {
          const chList = liveWork.customChapters ?? []
          const idx = chList.findIndex(
            (c) => c.id === intent.chapter.id || c.chapterNumber === intent.chapter.chapterNumber,
          )
          openReader(liveWork, 1, idx >= 0 ? idx : Math.max(0, intent.chapter.chapterNumber - 1))
          notify('Ce chapitre est déjà accessible dans votre compte.', 'info')
        } else {
          openChapterSales(liveWork, intent.chapter.chapterNumber)
          setCheckoutTarget({ kind: 'chapter', work: liveWork, chapter: intent.chapter })
          notify('Vous êtes connecté. Vous pouvez finaliser votre achat.', 'success')
        }
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [
    postAuthIntent,
    library.isSignedIn,
    library.profile,
    library.studioLoading,
    library.bundleUnlockedWorkIds,
    library.unlockedChapterIds,
    allWorks,
    goStudioHome,
    goAdmin,
    openWork,
    openChapterSales,
    openReader,
    notify,
  ])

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
        coverImage: record.workCoverUrl || DEFAULT_COVER_SRC,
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
  const activeFavoriteCount = library.favoriteIds.filter((id) => allWorks.some((w) => w.id === id)).length
  const purchasedBadgeCount =
    library.purchasedChapters.length > 0 ? library.purchasedChapters.length : library.unlockedIds.length
  const libraryBadgeCount = activeFavoriteCount + purchasedBadgeCount
  const postAuthNotice = useMemo(() => {
    if (!postAuthIntent) return null
    if (postAuthIntent.kind === 'checkout') {
      return `Connectez-vous pour finaliser l’achat de CH.${String(postAuthIntent.chapter.chapterNumber).padStart(2, '0')} · ${postAuthIntent.work.title}.`
    }
    if (postAuthIntent.kind === 'checkout-bundle') {
      return `Connectez-vous pour finaliser l’achat du Pack Intégral · ${postAuthIntent.work.title}.`
    }
    if (postAuthIntent.kind === 'studio') {
      return 'Connectez-vous pour ouvrir votre espace créateur et gérer vos séries.'
    }
    return 'Connectez-vous avec votre compte administrateur Web Label pour accéder au bureau de modération.'
  }, [postAuthIntent])
  const isStudioSubpage =
    page === 'studio-work' || page === 'studio-chapters' || page === 'studio-chapter-editor'

  const isWaitingForData =
    (library.catalogLoading &&
      (page === 'work' || page === 'chapter-sales' || page === 'reader') &&
      !selectedWork) ||
    (isStudioSubpage && !activeStudioProject && (!library.authReady || library.studioLoading))

  const syncPages = getSyncRouteModules()
  const DiscoverView = syncPages.DiscoverPage ?? LazyDiscoverPage
  const CreatorsView = syncPages.CreatorsPage ?? LazyCreatorsPage
  const StudioRulesView = syncPages.StudioRulesPage ?? LazyStudioRulesPage
  const TrustView = syncPages.TrustCenter ?? LazyTrustCenter

  const handleToggleTheme = useCallback(() => {
    const next: 'dark' | 'light' = theme === 'dark' ? 'light' : 'dark'
    if (typeof document !== 'undefined') {
      const root = document.documentElement
      root.classList.add('is-theme-switching')
      root.dataset.theme = next
      const metaScheme = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
      if (metaScheme) metaScheme.content = next
      const metaThemeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      if (metaThemeColor) metaThemeColor.content = next === 'dark' ? '#0E1015' : '#F7F4EC'
      void root.offsetHeight
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          root.classList.remove('is-theme-switching')
        })
      })
    }
    try {
      window.localStorage.setItem('afrocomics:theme:v2', next)
    } catch {
      // Ignore storage errors
    }
    setTheme(next)
  }, [theme])

  return (
    <div className={`site-shell ${theme === 'light' ? 'theme-light' : 'theme-dark'}`}>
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
          onToggleTheme={handleToggleTheme}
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
            <span className="section-kicker">AFROCOMICS</span>
            <h1>Chargement en cours…</h1>
            <p>Récupération du catalogue en cours.</p>
          </section>
        ) : (
          <Suspense
            fallback={
              <section className="not-found-page">
                <span className="section-kicker">AFROCOMICS</span>
                <p>Chargement de la page…</p>
              </section>
            }
          >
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
              <DiscoverView
                key={`discover-${routeEpoch}`}
                works={allWorks}
                unlockedIds={library.unlockedIds}
                unlockedChapterIds={library.unlockedChapterIds}
                displayCurrency={library.profile?.preferredCurrency}
                initialGenre={discoverGenre}
                onOpenWork={openWork}
                onOpenPublish={goStudioHome}
              />
            )}

            {page === 'creators' && (
              <CreatorsView
                key={`creators-${routeEpoch}`}
                works={allWorks}
                creators={library.catalogCreators}
                followedCreators={library.followedCreators}
                onToggleFollow={handleToggleFollowCreator}
                onOpenCreator={openCreator}
                onOpenStudio={goStudioHome}
              />
            )}

            {page === 'work' && selectedWork && (
              <LazyWorkDetailPage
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
                bundleUnlockedWorkIds={library.bundleUnlockedWorkIds}
                unlockedChapterIds={library.unlockedChapterIds}
                displayCurrency={library.profile?.preferredCurrency}
                progress={library.progressByWork[selectedWork.id]}
                back={makeBackTarget('/decouvrir', t.navSearch, t.backCatalog, () => goDiscover('all'))}
                onOpenReader={openReader}
                onOpenChapterCheckout={openChapterCheckout}
                onOpenBundleCheckout={openBundleCheckout}
                onOpenChapterSales={openChapterSales}
                onToggleFavorite={handleToggleFavorite}
                onOpenCreator={openCreator}
                onOpenWork={openWork}
                onNotify={notify}
              />
            )}

            {page === 'chapter-sales' && selectedWork && (
              <LazyChapterSalesPage
                work={selectedWork}
                chapterNumber={salesChapterNumber}
                bundleUnlockedWorkIds={library.bundleUnlockedWorkIds}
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
                onOpenBundleCheckout={openBundleCheckout}
                onOpenWork={openWork}
                onOpenChapterSales={openChapterSales}
                onOpenCreator={openCreator}
                onNotify={notify}
              />
            )}

            {page === 'reader' && selectedWork && (
              <LazyReaderPage
                key={`${selectedWork.id}-${resolvedReaderChapterIndex}-${readerStartPage}`}
                work={selectedWork}
                chapterIndex={resolvedReaderChapterIndex}
                initialPage={readerStartPage}
                bundleUnlockedWorkIds={library.bundleUnlockedWorkIds}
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
              <LazyCreatorProfilePage
                creatorName={creatorName}
                works={allWorks}
                creators={library.catalogCreators}
                isFollowing={library.followedCreators.includes(creatorName)}
                unlockedIds={library.unlockedIds}
                unlockedChapterIds={library.unlockedChapterIds}
                displayCurrency={library.profile?.preferredCurrency}
                back={makeBackTarget(CREATORS_PATH, t.navCreators, t.backCreators, goCreators)}
                onToggleFollow={handleToggleFollowCreator}
                onOpenWork={openWork}
              />
            )}

            {page === 'library' && (
              <LazyLibraryPage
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
              <LazyAccountPage
                key={library.profile?.id ?? 'guest'}
                isSupabaseConfigured={library.isSupabaseConfigured}
                authReady={library.authReady}
                profile={library.profile}
                works={allWorks}
                purchasedChapters={library.purchasedChapters}
                postAuthNotice={postAuthNotice}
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
              <LazyAdminModerationPage
                authReady={library.authReady}
                profile={library.profile}
                back={makeBackTarget(ACCOUNT_PATH, 'Compte', 'Retour · Compte', goAccount)}
                onPreviewWork={(work, chapterIndex = 0) => openReader(work, 1, chapterIndex)}
                onOpenPublicWork={(workId) => {
                  const found = allWorks.find((w) => w.id === workId)
                  if (found) openWork(found)
                }}
                onRequireAdminAuth={handleRequireAdminAuth}
                onNotify={notify}
                onCatalogChanged={async () => {
                  await Promise.all([library.refreshCatalog(), library.refreshStudioProjects()])
                }}
              />
            )}

            {/* DEDICATED CREATOR STUDIO PAGES (1 page = 1 function, Chariow chapter model) */}
            {page === 'studio-home' && (
              <LazyStudioDashboardPage
                key={`${library.profile?.id ?? 'guest'}-${library.profile?.metaPixelId ?? ''}-${library.profile?.tiktokPixelId ?? ''}`}
                isSupabaseConfigured={library.isSupabaseConfigured}
                isSignedIn={library.isSignedIn}
                studioLoading={library.studioLoading}
                projects={library.studioProjects}
                metaPixelId={library.profile?.metaPixelId ?? ''}
                tiktokPixelId={library.profile?.tiktokPixelId ?? ''}
                promoCodes={library.promoCodes}
                storageWarning={library.storageWarning}
                onGoAccount={handleRequireStudioAuth}
                onCreateProject={async () => {
                  trackEvent('creator_start_series', { surface: 'studio_dashboard' })
                  return library.createStudioProject()
                }}
                onSavePixels={library.saveCreatorPixels}
                onCreatePromo={library.createPromoCode}
                onTogglePromo={library.togglePromoCode}
                onDeletePromo={library.deletePromoCode}
                onOpenWorkEditor={goStudioWork}
                onOpenWorkChapters={goStudioChapters}
                onOpenRules={goStudioRules}
                onOpenPublicWork={openWork}
                onNotify={notify}
              />
            )}

            {page === 'studio-rules' && (
              <StudioRulesView
                back={makeBackTarget(STUDIO_HOME_PATH, 'Mes séries', 'Retour à mes séries', goStudioHome)}
                onCreateProjectAndOpen={() => {
                  trackEvent('creator_start_series', { surface: 'studio_rules' })
                  if (library.isSupabaseConfigured && !library.isSignedIn) {
                    handleRequireStudioAuth()
                    return
                  }
                  void library.createStudioProject().then((created) => goStudioWork(created.id))
                }}
              />
            )}

            {page === 'studio-work' && activeStudioProject && (
              <LazyStudioWorkDetailsPage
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
              <LazyStudioChaptersListPage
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
                onNotify={notify}
              />
            )}

            {page === 'studio-chapter-editor' && activeStudioProject && activeStudioChapter && (
              <LazyStudioChapterEditorPage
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
                onNotify={notify}
              />
            )}

            {page === 'trust' && (
              <TrustView
                topic={trustTopic}
                back={makeBackTarget('/', t.navHome, t.notFoundHome, goHome)}
                onSelectTopic={openTrust}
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
          </Suspense>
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
        key={`${
          checkoutTarget?.kind === 'bundle'
            ? `bundle-${checkoutTarget.work.id}`
            : checkoutTarget?.chapter.id ?? 'none'
        }-${
          library.profile?.preferredCurrency ??
          (checkoutTarget?.kind === 'bundle'
            ? checkoutTarget.bundlePriceCurrency
            : checkoutTarget?.chapter.priceCurrency) ??
          'XOF'
        }`}
        target={checkoutTarget}
        defaultCurrency={
          library.profile?.preferredCurrency ??
          (checkoutTarget?.kind === 'bundle'
            ? checkoutTarget.bundlePriceCurrency
            : checkoutTarget?.chapter.priceCurrency) ??
          'XOF'
        }
        isSignedIn={library.isSignedIn}
        isSupabaseConfigured={library.isSupabaseConfigured}
        onClose={() => setCheckoutTarget(null)}
        onRequireAuth={handleRequireCheckoutAuth}
        onOpenRefunds={() => {
          setCheckoutTarget(null)
          openTrust('refunds')
        }}
        onValidatePromo={library.validatePromoCode}
        onConfirmCheckout={handleConfirmChapterCheckout}
      />

      {(page === 'work' || page === 'chapter-sales') &&
        selectedWork &&
        (selectedWork.metaPixelId || selectedWork.tiktokPixelId) &&
        pixelConsent === null && (
          <CreatorPixelConsentBar
            creatorName={selectedWork.creator}
            hasMeta={Boolean(selectedWork.metaPixelId)}
            hasTikTok={Boolean(selectedWork.tiktokPixelId)}
            onAccept={() => {
              setCreatorPixelConsent('granted')
              setPixelConsent('granted')
            }}
            onDecline={() => {
              setCreatorPixelConsent('denied')
              setPixelConsent('denied')
            }}
            onOpenCookiesPolicy={() => openTrust('cookies')}
          />
        )}

      <ToastBanner
        toast={toast}
        suppressed={Boolean(checkoutTarget)}
        onDismiss={() => setToast(null)}
      />
    </div>
  )
}
