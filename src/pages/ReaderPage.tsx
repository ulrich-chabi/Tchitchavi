import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getReaderPlatesForWork, type Work } from '../data/demoWorks'
import { formatWorkPrice, uiCopy } from '../data/i18n'
import type { BackTarget } from '../lib/routing'
import type { ReaderPrefs } from '../state/useLibraryState'

type ReaderPageProps = {
  work: Work
  chapterIndex?: number
  initialPage?: number
  isUnlocked: boolean
  prefs: ReaderPrefs
  back: BackTarget
  onUpdatePrefs: (patch: Partial<ReaderPrefs>) => void
  onSaveProgress: (workId: string, chapter: number, page: number, totalPages: number) => void
  onOpenNextChapter?: (nextChapterIndex: number) => void
  onOpenCheckout: (work: Work) => void
}

export function ReaderPage({
  work,
  chapterIndex = 0,
  initialPage = 1,
  isUnlocked,
  prefs,
  back,
  onUpdatePrefs,
  onSaveProgress,
  onOpenNextChapter,
  onOpenCheckout,
}: ReaderPageProps) {
  const t = uiCopy
  const plates = useMemo(() => getReaderPlatesForWork(work, chapterIndex), [work, chapterIndex])
  const [currentPage, setCurrentPage] = useState(() => Math.min(Math.max(1, initialPage), plates.length))
  const [barsVisible, setBarsVisible] = useState(true)
  const [scrollRatio, setScrollRatio] = useState(0)

  const mode = prefs.mode
  const hasFullAccess = work.price <= 0 || isUnlocked
  const totalChapters =
    work.customChapters && work.customChapters.length > 0
      ? work.customChapters.length
      : Math.min(Math.max(work.chapters, 1), 8)
  const nextChapterIndex = chapterIndex + 1
  const nextCustomChapter = work.customChapters?.[nextChapterIndex]
  const canReadNextChapter =
    nextChapterIndex < totalChapters && (hasFullAccess || Boolean(nextCustomChapter?.isFree))

  useEffect(() => {
    onSaveProgress(work.id, chapterIndex + 1, currentPage, plates.length)
  }, [work.id, chapterIndex, currentPage, plates.length, onSaveProgress])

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
      <header className={`reader-fixed-top ${barsVisible ? '' : 'is-hidden'}`}>
        <div className="reader-fixed-top-inner">
          <button
            type="button"
            className="reader-back-btn"
            aria-label={back.label}
            title={back.label}
            onClick={back.onBack}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t.readerBack}</span>
          </button>

          <div className="reader-top-title">
            <h1>{work.title}</h1>
            <span>
              CH. {String(chapterIndex + 1).padStart(2, '0')} · {currentPage} / {plates.length}
            </span>
          </div>

          <div className="reader-segmented" role="group" aria-label="Mode de lecture">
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

        <div className="reader-progress-track" aria-hidden="true">
          <div
            className={`reader-progress-fill ${mode === 'scroll' ? 'reader-progress-fill--native-scroll' : ''}`}
            style={{ '--reader-progress': progressValue } as CSSProperties}
          />
        </div>
      </header>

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

      {showEndCard && (
        <div className="reader-end-wrap">
          <section className="reader-end-card">
            <span className="section-kicker">
              {canReadNextChapter ? `FIN DU CHAPITRE ${chapterIndex + 1}` : t.readerEndKicker}
            </span>
            <h2>
              {canReadNextChapter
                ? 'Poursuivre avec le chapitre suivant'
                : hasFullAccess
                  ? t.readerEndUnlockedTitle
                  : t.readerEndTitle}
            </h2>
            <p>
              {canReadNextChapter
                ? (nextCustomChapter?.title ?? `Chapitre ${nextChapterIndex + 1}`)
                : hasFullAccess
                  ? t.readerEndUnlockedBody
                  : t.readerEndBody}
            </p>
            <div className="hero-ctas" style={{ justifyContent: 'center' }}>
              {canReadNextChapter && onOpenNextChapter && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onOpenNextChapter(nextChapterIndex)}
                >
                  Chapitre {nextChapterIndex + 1}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              )}
              {!hasFullAccess && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onOpenCheckout(work)}
                >
                  <ShoppingBag size={17} aria-hidden="true" />
                  {work.pricingModel === 'subscription'
                    ? `${t.subscribeWork} · ${formatWorkPrice(work.price)} / mois`
                    : `${t.buyWork} · ${formatWorkPrice(work.price)}`}
                </button>
              )}
              <button type="button" className="btn-secondary" onClick={back.onBack}>
                <ArrowLeft size={16} aria-hidden="true" />
                {back.label}
              </button>
            </div>
          </section>
        </div>
      )}

      {mode === 'page' && (
        <nav
          className={`reader-floating-dock ${barsVisible ? '' : 'is-hidden'}`}
          aria-label="Navigation des pages"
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
