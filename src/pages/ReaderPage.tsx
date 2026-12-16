import { ArrowLeft, ChevronLeft, ChevronRight, Eye, EyeOff, Unlock, Wifi } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getPreviewPagesForWork, type PreviewStoryPage, type Work } from '../data/demoWorks'
import { demoPricesByCurrency, uiCopy, type Language } from '../data/i18n'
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
  const pages = useMemo(() => getPreviewPagesForWork(work), [work])
  const [currentPage, setCurrentPage] = useState(() => Math.min(Math.max(1, initialPage), pages.length))
  const [chromeHidden, setChromeHidden] = useState(false)
  const [scrollRatio, setScrollRatio] = useState(0)

  const effectiveMode: 'webtoon' | 'page' = prefs.dataSaver ? 'page' : prefs.mode

  // Persist reading progress cleanly
  useEffect(() => {
    onSaveProgress(work.id, 1, currentPage, pages.length)
  }, [work.id, currentPage, pages.length, onSaveProgress])

  // Keyboard navigation in page mode + H to toggle distraction-free mode
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return
      }
      if (event.key === 'h' || event.key === 'H') {
        setChromeHidden((prev) => !prev)
        return
      }
      if (effectiveMode === 'page') {
        if (event.key === 'ArrowLeft') setCurrentPage((p) => Math.max(1, p - 1))
        else if (event.key === 'ArrowRight') setCurrentPage((p) => Math.min(pages.length, p + 1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [effectiveMode, pages.length])

  // Track visible page & scroll fallback when in vertical Webtoon mode
  useEffect(() => {
    if (effectiveMode !== 'webtoon') return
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
  }, [effectiveMode, pages.length])

  const visiblePages = effectiveMode === 'page' ? [pages[currentPage - 1] ?? pages[0]] : pages
  const showEndCard = effectiveMode === 'webtoon' || currentPage === pages.length
  const pageEffectClass =
    effectiveMode === 'page' && prefs.effectsEnabled && work.reader_effect && work.reader_effect !== 'none'
      ? `reader-effect-${work.reader_effect}`
      : ''

  const progressValue = effectiveMode === 'page' ? currentPage / Math.max(pages.length, 1) : scrollRatio

  const frameClass = (page: PreviewStoryPage) => {
    if (page.layout === 'full-page') return 'reader-panel-frame reader-panel-frame--full'
    if (page.layout === 'action-split') return 'reader-panel-frame reader-panel-frame--split'
    return 'reader-panel-frame reader-panel-frame--cinematic'
  }

  return (
    <div
      className="reader-shell"
      style={{ '--reader-text-scale': prefs.textScale } as CSSProperties}
    >
      {/* Progress Track (Native CSS scroll-timeline in Webtoon mode, discrete ratio in Page mode) */}
      <div className="reader-progress-track" aria-hidden="true">
        <div
          className={`reader-progress-fill ${effectiveMode === 'webtoon' ? 'reader-progress-fill--native-scroll' : ''}`}
          style={{ '--reader-progress': progressValue } as CSSProperties}
        />
      </div>

      {/* Sticky Top Chrome */}
      <div className={`reader-topbar ${chromeHidden ? 'is-hidden' : ''}`}>
        <div className="reader-topbar-inner">
          <div className="reader-title-group">
            <button
              type="button"
              className="reader-pill-btn"
              onClick={onBackWork}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              {t.readerBack}
            </button>
            <div style={{ minWidth: 0 }}>
              <h1>{work.title}</h1>
              <span>
                CH. 01 · {language === 'fr' ? 'Aperçu gratuit' : 'Free preview'} · {currentPage}/{pages.length}
              </span>
            </div>
          </div>

          <div className="reader-toolbar">
            <div className="reader-segmented" role="group" aria-label={language === 'fr' ? 'Mode de lecture' : 'Reading mode'}>
              <button
                type="button"
                className={effectiveMode === 'webtoon' ? 'is-active' : ''}
                onClick={() => onUpdatePrefs({ mode: 'webtoon', dataSaver: false })}
              >
                {t.readerModeWebtoon}
              </button>
              <button
                type="button"
                className={effectiveMode === 'page' ? 'is-active' : ''}
                onClick={() => onUpdatePrefs({ mode: 'page' })}
              >
                {t.readerModePage}
              </button>
            </div>

            <button
              type="button"
              className={`reader-pill-btn ${prefs.dataSaver ? 'is-active' : ''}`}
              aria-pressed={prefs.dataSaver}
              onClick={() => onUpdatePrefs({ dataSaver: !prefs.dataSaver })}
            >
              <Wifi size={14} aria-hidden="true" />
              {t.readerDataSaver}
            </button>

            <div className="reader-segmented" role="group" aria-label={t.readerTextSize}>
              {([
                [1, t.readerTextNormal],
                [1.15, t.readerTextLarge],
                [1.3, t.readerTextXL],
              ] as const).map(([scale, label]) => (
                <button
                  key={scale}
                  type="button"
                  className={prefs.textScale === scale ? 'is-active' : ''}
                  aria-pressed={prefs.textScale === scale}
                  onClick={() => onUpdatePrefs({ textScale: scale })}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="reader-pill-btn"
              onClick={() => setChromeHidden(true)}
            >
              <EyeOff size={14} aria-hidden="true" />
              {t.readerFocusToggle}
            </button>
          </div>
        </div>
      </div>

      {/* Floating button to restore chrome when in Focus mode */}
      {chromeHidden && (
        <button
          type="button"
          className="reader-pill-btn"
          style={{ position: 'fixed', top: 14, right: 16, zIndex: 80 }}
          onClick={() => setChromeHidden(false)}
        >
          <Eye size={14} aria-hidden="true" />
          {language === 'fr' ? 'Afficher les contrôles' : 'Show controls'}
        </button>
      )}

      {/* Main Reading Stage */}
      <div className="reader-stage">
        {effectiveMode === 'page' && (
          <div className="reader-pager-bar">
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 40, padding: '0 14px' }}
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              {t.readerPrevPage}
            </button>

            <span className="reader-page-counter">
              {String(currentPage).padStart(2, '0')} / {String(pages.length).padStart(2, '0')}
            </span>

            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 40, padding: '0 14px' }}
              disabled={currentPage >= pages.length}
              onClick={() => setCurrentPage((p) => Math.min(pages.length, p + 1))}
            >
              {t.readerNextPage}
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {visiblePages.map((page) => (
          <article
            key={`${work.id}-p-${page.pageNumber}`}
            data-reader-page={page.pageNumber}
            className={`reader-panel-card ${pageEffectClass}`}
          >
            <div className="reader-panel-header">
              <span>{language === 'fr' ? page.panelLabelFr : page.panelLabelEn}</span>
              <span>
                {String(page.pageNumber).padStart(2, '0')} / {String(pages.length).padStart(2, '0')}
              </span>
            </div>

            <div
              className={frameClass(page)}
              onClick={() => setChromeHidden((prev) => !prev)}
            >
              {page.imageSrc && (
                <img
                  src={page.imageSrc}
                  alt={`${work.title} — ${language === 'fr' ? page.panelLabelFr : page.panelLabelEn}`}
                  width={720}
                  height={1080}
                  style={page.cropPosition ? { objectPosition: page.cropPosition } : undefined}
                  fetchPriority={page.pageNumber === 1 ? 'high' : undefined}
                />
              )}
            </div>

            <div className="reader-panel-script">
              <p className="reader-narration">
                {language === 'fr' ? page.narrationFr : page.narrationEn}
              </p>
              {page.dialogueFr && (
                <blockquote className="reader-dialogue">
                  {page.dialogueSpeaker && <strong>{page.dialogueSpeaker}</strong>}
                  {language === 'fr' ? page.dialogueFr : page.dialogueEn}
                </blockquote>
              )}
            </div>
          </article>
        ))}

        {effectiveMode === 'page' && (
          <div className="reader-pager-bar">
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 40, padding: '0 14px' }}
              disabled={currentPage <= 1}
              onClick={() => {
                setCurrentPage((p) => Math.max(1, p - 1))
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              {t.readerPrevPage}
            </button>

            <span style={{ fontSize: 12, color: '#9ca4b5', textAlign: 'center' }}>{t.readerKeyboardHint}</span>

            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 40, padding: '0 14px' }}
              disabled={currentPage >= pages.length}
              onClick={() => {
                setCurrentPage((p) => Math.min(pages.length, p + 1))
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              {t.readerNextPage}
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Only displayed once the reader reaches the end (never prematurely on Page 1!) */}
        {showEndCard && (
          <section className="reader-end-card">
            <span className="section-kicker">{t.readerEndKicker}</span>
            <h2>{isUnlocked ? t.readerEndUnlockedTitle : t.readerEndTitle}</h2>
            <p>{isUnlocked ? t.readerEndUnlockedBody : t.readerEndBody}</p>
            <div className="hero-ctas" style={{ justifyContent: 'center' }}>
              {!isUnlocked && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onOpenCheckout(work)}
                >
                  <Unlock size={17} aria-hidden="true" />
                  {t.unlockFullWork} · {demoPricesByCurrency(work.price, 'XOF')}
                </button>
              )}
              <button
                type="button"
                className="btn-secondary"
                onClick={onBackWork}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                {t.readerBack}
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
