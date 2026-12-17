import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckoutModal } from './components/CheckoutModal'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { TrustCenter, type TrustTopic } from './components/TrustCenter'
import { demoWorks, type Work } from './data/demoWorks'
import { uiCopy } from './data/i18n'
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

function readInitialTheme(): 'dark' | 'light' {
  try {
    const saved =
      window.localStorage.getItem('afrocomics:theme') ??
      window.localStorage.getItem('weblabel:theme') ??
      window.localStorage.getItem('tchitchavi:theme')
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
  discoverGenre?: string
} {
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
  const allWorks = useMemo(
    () => [...library.publishedStudioWorks, ...demoWorks],
    [library.publishedStudioWorks],
  )

  const [theme, setTheme] = useState<'dark' | 'light'>(readInitialTheme)
  const [menuOpen, setMenuOpen] = useState(false)

  const initialRoute = useMemo(() => parseRoute(allWorks), [allWorks])
  const [page, setPage] = useState<Page>(initialRoute.page)
  const [selectedWorkId, setSelectedWorkId] = useState<string>(initialRoute.work?.id ?? demoWorks[0].id)
  const [readerStartPage, setReaderStartPage] = useState(1)
  const [readerChapterIndex, setReaderChapterIndex] = useState(0)
  const [creatorName, setCreatorName] = useState<string>(initialRoute.creatorName ?? '')
  const [trustTopic, setTrustTopic] = useState<TrustTopic>(initialRoute.trustTopic ?? 'terms')
  const [discoverGenre, setDiscoverGenre] = useState<string>(initialRoute.discoverGenre ?? 'all')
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
      window.localStorage.setItem('afrocomics:theme', theme)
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
    } else if (page === 'work' && selectedWork) {
      document.title = selectedWork.title + suffix
    } else if (page === 'reader' && selectedWork) {
      document.title = `Lecture · ${selectedWork.title}${suffix}`
    } else if (page === 'creator' && creatorName) {
      document.title = creatorName + suffix
    } else if (page === 'library') {
      document.title = uiCopy.libraryTitle + suffix
    } else if (page === 'publish') {
      document.title = uiCopy.navPublish + suffix
    } else if (page === 'trust') {
      document.title = uiCopy.footerInfo + suffix
    } else {
      document.title = '404' + suffix
    }
  }, [page, selectedWork, creatorName])

  useEffect(() => {
    const onPopState = () => {
      const next = parseRoute(allWorks)
      setPage(next.page)
      if (next.work) setSelectedWorkId(next.work.id)
      if (next.creatorName) setCreatorName(next.creatorName)
      if (next.trustTopic) setTrustTopic(next.trustTopic)
      if (next.discoverGenre) setDiscoverGenre(next.discoverGenre)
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

  const goDiscover = useCallback((presetGenre = 'all') => {
    setMenuOpen(false)
    setDiscoverGenre(presetGenre)
    setPage('discover')
    pushPath(presetGenre !== 'all' ? `/decouvrir?genre=${encodeURIComponent(presetGenre)}` : '/decouvrir')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openWork = useCallback((work: Work) => {
    setMenuOpen(false)
    setSelectedWorkId(work.id)
    setPage('work')
    pushPath(workPath(work))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openReader = useCallback((work: Work, startPage = 1, chapterIndex = 0) => {
    setMenuOpen(false)
    setSelectedWorkId(work.id)
    setReaderStartPage(startPage)
    setReaderChapterIndex(chapterIndex)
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
            unlockedIds={library.unlockedIds}
            onOpenWork={openWork}
            onReadPreview={(work) => openReader(work, 1)}
            onOpenDiscover={(genre) => goDiscover(genre ?? 'all')}
            onOpenCreator={openCreator}
            onOpenPublish={goPublish}
          />
        )}

        {page === 'discover' && (
          <DiscoverPage
            key={discoverGenre}
            works={allWorks}
            unlockedIds={library.unlockedIds}
            initialGenre={discoverGenre}
            onOpenWork={openWork}
          />
        )}

        {page === 'work' && selectedWork && (
          <WorkDetailPage
            work={selectedWork}
            allWorks={allWorks}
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
            key={`${selectedWork.id}-${readerChapterIndex}-${readerStartPage}`}
            work={selectedWork}
            chapterIndex={readerChapterIndex}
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
            projects={library.studioProjects}
            storageWarning={library.storageWarning}
            onCreateProject={library.createStudioProject}
            onUpdateProject={library.updateStudioProject}
            onDeleteProject={library.deleteStudioProject}
            onAddChapter={library.addChapter}
            onUpdateChapter={library.updateChapter}
            onDeleteChapter={library.deleteChapter}
            onMoveChapter={library.moveChapter}
            onAddPlates={library.addPlatesToChapter}
            onMovePlate={library.movePlate}
            onDeletePlate={library.deletePlate}
            onOpenWork={openWork}
            onOpenReader={(work, startPage) => openReader(work, startPage ?? 1, 0)}
          />
        )}

        {page === 'trust' && <TrustCenter topic={trustTopic} onBack={goHome} />}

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
        onClose={() => setCheckoutWork(null)}
        onConfirmUnlock={library.unlockWork}
      />
    </div>
  )
}
