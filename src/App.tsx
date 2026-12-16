import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckoutModal } from './components/CheckoutModal'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { TrustCenter, type TrustTopic } from './components/TrustCenter'
import { demoWorks, type Work } from './data/demoWorks'
import { uiCopy, type Language } from './data/i18n'
import { creatorPath, followInternalLink, trustPaths, trustTopicByPath, workPath } from './lib/routing'
import { CreatorProfilePage } from './pages/CreatorProfilePage'
import { DiscoverPage } from './pages/DiscoverPage'
import { HomePage } from './pages/HomePage'
import { LibraryPage } from './pages/LibraryPage'
import { PublishPage } from './pages/PublishPage'
import { ReaderPage } from './pages/ReaderPage'
import { WorkDetailPage } from './pages/WorkDetailPage'
import { useLibraryState } from './state/useLibraryState'
import './App.css'

type Page = 'home' | 'discover' | 'work' | 'reader' | 'creator' | 'library' | 'publish' | 'trust' | 'not-found'

function readInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem('tchitchavi:lang')
    if (saved === 'fr' || saved === 'en') return saved
  } catch {
    // Ignore storage errors
  }
  return 'fr'
}

function readInitialTheme(): 'dark' | 'light' {
  try {
    const saved = window.localStorage.getItem('tchitchavi:theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore storage errors
  }
  return 'dark'
}

function parseRoute(allWorks: Work[]): {
  page: Page
  work?: Work
  creatorName?: string
  trustTopic?: TrustTopic
  discoverFormat?: string
} {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const params = new URLSearchParams(window.location.search)

  const creatorParam = params.get('createur')
  if (creatorParam) {
    return { page: 'creator', creatorName: creatorParam }
  }

  if (path === '/') return { page: 'home' }

  if (path === '/decouvrir') {
    return { page: 'discover', discoverFormat: params.get('format') || 'all' }
  }

  if (path === '/bibliotheque') return { page: 'library' }
  if (path === '/publier') return { page: 'publish' }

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

export default function App() {
  const library = useLibraryState()
  const allWorks = useMemo(() => [...library.draftWorks, ...demoWorks], [library.draftWorks])

  const [language, setLanguage] = useState<Language>(readInitialLanguage)
  const [theme, setTheme] = useState<'dark' | 'light'>(readInitialTheme)
  const [menuOpen, setMenuOpen] = useState(false)

  const initialRoute = useMemo(() => parseRoute(allWorks), [allWorks])
  const [page, setPage] = useState<Page>(initialRoute.page)
  const [selectedWorkId, setSelectedWorkId] = useState<string>(initialRoute.work?.id ?? demoWorks[0].id)
  const [readerStartPage, setReaderStartPage] = useState(1)
  const [creatorName, setCreatorName] = useState<string>(initialRoute.creatorName ?? '')
  const [trustTopic, setTrustTopic] = useState<TrustTopic>(initialRoute.trustTopic ?? 'terms')
  const [discoverFormat, setDiscoverFormat] = useState<string>(initialRoute.discoverFormat ?? 'all')
  const [checkoutWork, setCheckoutWork] = useState<Work | null>(null)

  const selectedWork = useMemo(
    () => allWorks.find((w) => w.id === selectedWorkId) ?? allWorks[0],
    [allWorks, selectedWorkId],
  )

  useEffect(() => {
    const metaScheme = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
    if (metaScheme) metaScheme.content = theme
    const metaThemeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (metaThemeColor) metaThemeColor.content = theme === 'dark' ? '#090B10' : '#F7F5EF'
    try {
      window.localStorage.setItem('tchitchavi:theme', theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = language
    try {
      window.localStorage.setItem('tchitchavi:lang', language)
    } catch {
      // Ignore storage errors
    }
  }, [language])

  useEffect(() => {
    const suffix = ' — Tchitchavi'
    if (page === 'home') {
      document.title =
        language === 'fr'
          ? 'Tchitchavi — Scans, Manhuas & Comics'
          : 'Tchitchavi — Scans, Manhuas & Comics'
    } else if (page === 'discover') {
      document.title = uiCopy[language].navSearch + suffix
    } else if (page === 'work' && selectedWork) {
      document.title = selectedWork.title + suffix
    } else if (page === 'reader' && selectedWork) {
      document.title = (language === 'fr' ? `Lecture · ${selectedWork.title}` : `Reading · ${selectedWork.title}`) + suffix
    } else if (page === 'creator' && creatorName) {
      document.title = creatorName + suffix
    } else if (page === 'library') {
      document.title = uiCopy[language].libraryTitle + suffix
    } else if (page === 'publish') {
      document.title = uiCopy[language].navPublish + suffix
    } else if (page === 'trust') {
      document.title = uiCopy[language].footerInfo + suffix
    } else {
      document.title = '404' + suffix
    }
  }, [page, language, selectedWork, creatorName])

  useEffect(() => {
    const onPopState = () => {
      const next = parseRoute(allWorks)
      setPage(next.page)
      if (next.work) setSelectedWorkId(next.work.id)
      if (next.creatorName) setCreatorName(next.creatorName)
      if (next.trustTopic) setTrustTopic(next.trustTopic)
      if (next.discoverFormat) setDiscoverFormat(next.discoverFormat)
      setMenuOpen(false)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [allWorks])

  const pushPath = (url: string) => {
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState({}, '', url)
    }
  }

  const goHome = useCallback(() => {
    setMenuOpen(false)
    setPage('home')
    pushPath('/')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const goCreators = useCallback(() => {
    setMenuOpen(false)
    setPage('home')
    pushPath('/#creators')
    window.requestAnimationFrame(() => {
      document.getElementById('creators')?.scrollIntoView({ behavior: 'smooth' })
    })
  }, [])

  const goDiscover = useCallback((presetFormat = 'all') => {
    setMenuOpen(false)
    setDiscoverFormat(presetFormat)
    setPage('discover')
    pushPath(presetFormat !== 'all' ? `/decouvrir?format=${encodeURIComponent(presetFormat)}` : '/decouvrir')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openWork = useCallback((work: Work) => {
    setMenuOpen(false)
    setSelectedWorkId(work.id)
    setPage('work')
    pushPath(workPath(work))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openReader = useCallback((work: Work, startPage = 1) => {
    setMenuOpen(false)
    setSelectedWorkId(work.id)
    setReaderStartPage(startPage)
    setPage('reader')
    pushPath(`/lire/${encodeURIComponent(work.id)}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openCreator = useCallback((name: string) => {
    setMenuOpen(false)
    setCreatorName(name)
    setPage('creator')
    pushPath(creatorPath(name))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const goLibrary = useCallback(() => {
    setMenuOpen(false)
    setPage('library')
    pushPath('/bibliotheque')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const goPublish = useCallback(() => {
    setMenuOpen(false)
    setPage('publish')
    pushPath('/publier')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openTrust = useCallback((topic: TrustTopic) => {
    setMenuOpen(false)
    setTrustTopic(topic)
    setPage('trust')
    pushPath(trustPaths[topic])
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const t = uiCopy[language]
  const libraryBadgeCount = library.favoriteIds.length + library.unlockedIds.length

  return (
    <div className={`site-shell ${theme === 'light' ? 'theme-light' : ''}`}>
      <a className="skip-link" href="#main-content">
        {t.skipToContent}
      </a>

      {page !== 'reader' && (
        <SiteHeader
          page={page}
          language={language}
          theme={theme}
          menuOpen={menuOpen}
          libraryCount={libraryBadgeCount}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          onToggleLanguage={() => setLanguage((prev) => (prev === 'fr' ? 'en' : 'fr'))}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onGoHome={goHome}
          onGoDiscover={() => goDiscover('all')}
          onGoCreators={goCreators}
          onGoLibrary={goLibrary}
          onGoPublish={goPublish}
        />
      )}

      <main id="main-content" tabIndex={-1}>
        {page === 'home' && (
          <HomePage
            works={allWorks}
            language={language}
            unlockedIds={library.unlockedIds}
            onOpenWork={openWork}
            onReadPreview={(work) => openReader(work, 1)}
            onOpenDiscover={(fmt) => goDiscover(fmt ?? 'all')}
            onOpenCreator={openCreator}
            onOpenPublish={goPublish}
          />
        )}

        {page === 'discover' && (
          <DiscoverPage
            key={discoverFormat}
            works={allWorks}
            language={language}
            unlockedIds={library.unlockedIds}
            initialFormat={discoverFormat}
            onOpenWork={openWork}
          />
        )}

        {page === 'work' && selectedWork && (
          <WorkDetailPage
            work={selectedWork}
            allWorks={allWorks}
            language={language}
            isFavorite={library.favoriteIds.includes(selectedWork.id)}
            isUnlocked={library.unlockedIds.includes(selectedWork.id)}
            progress={library.progressByWork[selectedWork.id]}
            onBackCatalog={() => goDiscover('all')}
            onOpenReader={openReader}
            onOpenCheckout={(work) => setCheckoutWork(work)}
            onToggleFavorite={library.toggleFavorite}
            onOpenCreator={openCreator}
            onOpenWork={openWork}
          />
        )}

        {page === 'reader' && selectedWork && (
          <ReaderPage
            key={`${selectedWork.id}-${readerStartPage}`}
            work={selectedWork}
            language={language}
            initialPage={readerStartPage}
            isUnlocked={library.unlockedIds.includes(selectedWork.id)}
            prefs={library.readerPrefs}
            onUpdatePrefs={library.updateReaderPrefs}
            onSaveProgress={library.saveProgress}
            onBackWork={() => openWork(selectedWork)}
            onOpenCheckout={(work) => setCheckoutWork(work)}
          />
        )}

        {page === 'creator' && (
          <CreatorProfilePage
            creatorName={creatorName}
            works={allWorks}
            language={language}
            isFollowing={library.followedCreators.includes(creatorName)}
            unlockedIds={library.unlockedIds}
            onToggleFollow={library.toggleFollowCreator}
            onBackCatalog={() => goDiscover('all')}
            onOpenWork={openWork}
          />
        )}

        {page === 'library' && (
          <LibraryPage
            works={allWorks}
            language={language}
            favoriteIds={library.favoriteIds}
            unlockedIds={library.unlockedIds}
            followedCreators={library.followedCreators}
            progressByWork={library.progressByWork}
            onOpenWork={openWork}
            onResumeWork={(work, startPage) => openReader(work, startPage)}
            onOpenCreator={openCreator}
            onGoDiscover={() => goDiscover('all')}
          />
        )}

        {page === 'publish' && (
          <PublishPage
            language={language}
            onCreateDraft={library.addDraftWork}
            onOpenWork={openWork}
          />
        )}

        {page === 'trust' && <TrustCenter language={language} topic={trustTopic} onBack={goHome} />}

        {page === 'not-found' && (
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
          language={language}
          onGoHome={goHome}
          onGoDiscover={() => goDiscover('all')}
          onGoCreators={goCreators}
          onGoLibrary={goLibrary}
          onGoPublish={goPublish}
          onOpenTrust={openTrust}
        />
      )}

      <CheckoutModal
        work={checkoutWork}
        language={language}
        onClose={() => setCheckoutWork(null)}
        onConfirmUnlock={library.unlockWork}
      />
    </div>
  )
}
