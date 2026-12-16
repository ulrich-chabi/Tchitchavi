import { ArrowLeft, ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getReaderPlatesForWork, type Work } from '../data/demoWorks'
import { formatWorkPrice, uiCopy, type Language } from '../data/i18n'
import type { ReaderPrefs } from '../state/useLibraryState'

type ReaderPageProps = {
  work: Work
  language: Language
  initialPage?: number
  isUnlocked: boolean
  prefs: ReaderPrefs
  onUpdatePrefs: (patch: Partial<ReaderPrefs>) => void
  onSaveProgress: (workId: string, chapter: number, page: number, totalPages: number) => void
  onBackWork: () => void
  onOpenCheckout: (work: Work) => void
}

export function ReaderPage({
  work,
  language,
  initialPage = 1,
  isUnlocked,
  prefs,
  onUpdatePrefs,
  onSaveProgress,
  onBackWork,
  onOpenCheckout,
}: ReaderPageProps) {
  const t = uiCopy[language]
  const plates = useMemo(() => getReaderPlatesForWork(work), [work])
  const [currentPage, setCurrentPage] = useState(() => Math.min(Math.max(1, initialPage), plates.length))
  const [barsVisible, setBarsVisible] = useState(true)
  const [scrollRatio, setScrollRatio] = useState(0)

  const mode = prefs.mode
  const hasFullAccess = work.price <= 0 || isUnlocked

  // Save reading progress cleanly
  useEffect(() => {
    onSaveProgress(work.id, 1, currentPage, plates.length)
  }, [work.id, currentPage, plates.length, onSaveProgress])

  // Keyboard navigation in Single Page mode + Escape to show controls
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return
      }
      if (event.key === 'Escape') {
        setBarsVisible(true)
        return
      }
      if (mode === 'page') {
        if (event.key === 'ArrowLeft') setCurrentPage((p) => Math.max(1, p - 1))
        else if (event.key === 'ArrowRight' || event.key === ' ') {
          event.preventDefault()
          setCurrentPage((p) => Math.min(plates.length, p + 1))
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode, plates.length])

  // Track visible page & scroll fallback in continuous Scroll mode
  useEffect(() => {
    if (mode !== 'scroll') return
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reader-page]'))
    if (!nodes.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        const best = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        const num = Number((best?.target as HTMLElement | undefined)?.dataset.readerPage)
        if (Number.isFinite(num) && num > 0) setCurrentPage(num)
      },
      { threshold: [0.35, 0.6] },
    )
    nodes.forEach((n) => observer.observe(n))

    const supportsScrollTimeline = typeof CSS !== 'undefined' && CSS.supports('animation-timeline', 'scroll()')
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      setScrollRatio(scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0)
    }
    if (!supportsScrollTimeline) {
      window.addEventListener('scroll', onScroll, { passive: true })
      onScroll()
    }

    return () => {
      observer.disconnect()
      if (!supportsScrollTimeline) window.removeEventListener('scroll', onScroll)
    }
  }, [mode, plates.length])

  const visiblePlates = mode === 'page' ? [plates[currentPage - 1] ?? plates[0]] : plates
  const showEndCard = mode === 'scroll' || currentPage === plates.length
  const progressValue = mode === 'page' ? currentPage / Math.max(plates.length, 1) : scrollRatio

  return (
    <div className="reader-shell">
      {/* Flush 0px fixed top bar — ZERO gap when scrolling! */}
      <header className={`reader-fixed-top ${barsVisible ? '' : 'is-hidden'}`}>
        <div className="reader-fixed-top-inner">
          <button type="button" className="reader-back-btn" aria-label={t.readerBack} onClick={onBackWork}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t.readerBack}</span>
          </button>

          <div className="reader-top-title">
            <h1>{work.title}</h1>
            <span>
              CH. 01 · {currentPage} / {plates.length}
            </span>
          </div>

          <div className="reader-segmented" role="group" aria-label={language === 'fr' ? 'Mode de lecture' : 'Reading mode'}>
            <button
              type="button"
              className={mode === 'scroll' ? 'is-active' : ''}
              onClick={() => onUpdatePrefs({ mode: 'scroll' })}
            >
              {t.readerModeScroll}
            </button>
            <button
              type="button"
              className={mode === 'page' ? 'is-active' : ''}
              onClick={() => onUpdatePrefs({ mode: 'page' })}
            >
              {t.readerModePage}
            </button>
          </div>
        </div>

        {/* Flush hairline progress bar at bottom edge of header */}
        <div className="reader-progress-track" aria-hidden="true">
          <div
            className={`reader-progress-fill ${mode === 'scroll' ? 'reader-progress-fill--native-scroll' : ''}`}
            style={{ '--reader-progress': progressValue } as CSSProperties}
          />
        </div>
      </header>

      {/* Pure Image Canvas — ZERO text captions, ZERO banners under images! */}
      <div
        className={`reader-canvas ${mode === 'scroll' ? 'reader-canvas--scroll' : 'reader-canvas--page'}`}
        onClick={() => setBarsVisible((prev) => !prev)}
      >
        {visiblePlates.map((plate) => (
          <figure
            key={`${work.id}-plate-${plate.pageNumber}`}
            data-reader-page={plate.pageNumber}
            className="reader-plate"
          >
            <img
              src={plate.imageSrc}
              alt={`${work.title} — Page ${plate.pageNumber}`}
              width={720}
              height={1080}
              fetchPriority={plate.pageNumber === 1 ? 'high' : undefined}
              decoding={plate.pageNumber <= 2 ? 'sync' : 'async'}
            />
          </figure>
        ))}
      </div>

      {/* End-of-chapter / preview card */}
      {showEndCard && (
        <div className="reader-end-wrap">
          <section className="reader-end-card">
            <span className="section-kicker">{t.readerEndKicker}</span>
            <h2>{hasFullAccess ? t.readerEndUnlockedTitle : t.readerEndTitle}</h2>
            <p>{hasFullAccess ? t.readerEndUnlockedBody : t.readerEndBody}</p>
            <div className="hero-ctas" style={{ justifyContent: 'center' }}>
              {!hasFullAccess && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onOpenCheckout(work)}
                >
                  <ShoppingBag size={17} aria-hidden="true" />
                  {t.buyWork} · {formatWorkPrice(work.price, language)}
                </button>
              )}
              <button type="button" className="btn-secondary" onClick={onBackWork}>
                <ArrowLeft size={16} aria-hidden="true" />
                {t.readerBack}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Minimal Floating Bottom Dock for Single Page navigation (and tap hint in scroll mode) */}
      {mode === 'page' && (
        <nav
          className={`reader-floating-dock ${barsVisible ? '' : 'is-hidden'}`}
          aria-label={language === 'fr' ? 'Navigation des pages' : 'Page navigation'}
        >
          <button
            type="button"
            className="reader-dock-btn"
            aria-label={t.readerPrevPage}
            disabled={currentPage <= 1}
            onClick={() => {
              setCurrentPage((p) => Math.max(1, p - 1))
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <ChevronLeft size={18} aria-hidden="true" />
            <span>{t.readerPrevPage}</span>
          </button>

          <span className="reader-page-counter">
            {String(currentPage).padStart(2, '0')} / {String(plates.length).padStart(2, '0')}
          </span>

          <button
            type="button"
            className="reader-dock-btn"
            aria-label={t.readerNextPage}
            disabled={currentPage >= plates.length}
            onClick={() => {
              setCurrentPage((p) => Math.min(plates.length, p + 1))
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <span>{t.readerNextPage}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  )
}
