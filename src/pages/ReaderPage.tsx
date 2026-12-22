import { AlertTriangle, ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Lock, RefreshCw, ShoppingBag } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getReaderPlatesForWork, type ReaderPlate, type Work } from '../data/demoWorks'
import { formatWorkPrice, uiCopy } from '../data/i18n'
import { fetchSecureChapterPages } from '../lib/n2Api'
import type { BackTarget } from '../lib/routing'
import { isSupabaseConfigured } from '../lib/supabaseClient'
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

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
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
  const useRemotePages = isSupabaseConfigured && isUuid(work.id)
  const targetChapterNumber = work.customChapters?.[chapterIndex]?.chapterNumber ?? chapterIndex + 1

  const localFallbackPlates = useMemo(
    () => (useRemotePages ? [] : getReaderPlatesForWork(work, chapterIndex)),
    [useRemotePages, work, chapterIndex],
  )

  const [retryNonce, setRetryNonce] = useState(0)
  const [remoteState, setRemoteState] = useState<{
    loading: boolean
    allowed: boolean
    plates: ReaderPlate[]
    error: string | null
  }>({
    loading: useRemotePages,
    allowed: true,
    plates: [],
    error: null,
  })

  useEffect(() => {
    if (!useRemotePages) return
    let cancelled = false

    void fetchSecureChapterPages(work.id, targetChapterNumber)
      .then((res) => {
        if (cancelled) return
        setRemoteState({
          loading: false,
          allowed: res.allowed,
          plates: res.pages.map((p) => ({ pageNumber: p.pageNumber, imageSrc: p.imageSrc })),
          error: res.error,
        })
      })
      .catch(() => {
        if (cancelled) return
        setRemoteState({
          loading: false,
          allowed: false,
          plates: [],
          error: 'Connexion interrompue pendant le chargement des planches.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [useRemotePages, work.id, targetChapterNumber, isUnlocked, retryNonce])

  const plates = useRemotePages ? remoteState.plates : localFallbackPlates
  const [currentPage, setCurrentPage] = useState(() => Math.max(1, initialPage))
  const [barsVisible, setBarsVisible] = useState(true)
  const [scrollRatio, setScrollRatio] = useState(0)

  const safeCurrentPage = plates.length > 0 ? Math.min(currentPage, plates.length) : 1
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
    if (plates.length > 0 && remoteState.allowed) {
      onSaveProgress(work.id, targetChapterNumber, safeCurrentPage, plates.length)
    }
  }, [work.id, targetChapterNumber, safeCurrentPage, plates.length, remoteState.allowed, onSaveProgress])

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
      if (mode === 'page' && plates.length > 0) {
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
    if (mode !== 'scroll' || plates.length === 0) return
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

  const visiblePlates = mode === 'page' && plates.length > 0 ? [plates[safeCurrentPage - 1] ?? plates[0]] : plates
  const showEndCard = !remoteState.loading && remoteState.allowed && (mode === 'scroll' || safeCurrentPage === plates.length)
  const progressValue = mode === 'page' ? safeCurrentPage / Math.max(plates.length, 1) : scrollRatio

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
              CH. {String(targetChapterNumber).padStart(2, '0')} · {plates.length > 0 ? `${safeCurrentPage} / ${plates.length}` : '…'}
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

      {remoteState.loading ? (
        <div className="reader-end-wrap" style={{ paddingTop: 120 }}>
          <section className="reader-end-card">
            <span className="section-kicker">LECTEUR SÉCURISÉ N2</span>
            <h2>Chargement des planches…</h2>
            <p>Vérification de vos droits de lecture et signature sécurisée des planches en cours.</p>
          </section>
        </div>
      ) : remoteState.error ? (
        <div className="reader-end-wrap" style={{ paddingTop: 120 }}>
          <section className="reader-end-card">
            <AlertTriangle size={28} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <span className="section-kicker">CHARGEMENT INTERROMPU</span>
            <h2>Impossible de charger ce chapitre</h2>
            <p>{remoteState.error}</p>
            <div className="hero-ctas" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setRemoteState((prev) => ({ ...prev, loading: true, error: null }))
                  setRetryNonce((n) => n + 1)
                }}
              >
                <RefreshCw size={16} aria-hidden="true" />
                Réessayer
              </button>
              <button type="button" className="btn-secondary" onClick={back.onBack}>
                <ArrowLeft size={16} aria-hidden="true" />
                {back.label}
              </button>
            </div>
          </section>
        </div>
      ) : !remoteState.allowed ? (
        <div className="reader-end-wrap" style={{ paddingTop: 120 }}>
          <section className="reader-end-card">
            <Lock size={28} style={{ color: '#F5B82E' }} aria-hidden="true" />
            <span className="section-kicker">CHAPITRE RÉSERVÉ</span>
            <h2>Débloquez la suite pour lire ce chapitre</h2>
            <p>L’accès aux planches privées est vérifié côté serveur avant toute signature d’image.</p>
            <div className="hero-ctas" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn-primary" onClick={() => onOpenCheckout(work)}>
                <ShoppingBag size={17} aria-hidden="true" />
                {work.pricingModel === 'subscription'
                  ? `${t.subscribeWork} · ${formatWorkPrice(work.price)} / mois`
                  : `${t.buyWork} · ${formatWorkPrice(work.price)}`}
              </button>
              <button type="button" className="btn-secondary" onClick={back.onBack}>
                <ArrowLeft size={16} aria-hidden="true" />
                {back.label}
              </button>
            </div>
          </section>
        </div>
      ) : (
        <div
          className={`reader-canvas ${mode === 'scroll' ? 'reader-canvas--scroll' : 'reader-canvas--page'}`}
          onClick={() => setBarsVisible((prev) => !prev)}
        >
          {visiblePlates.map((plate) => (
            <figure
              key={`${work.id}-ch${targetChapterNumber}-plate-${plate.pageNumber}`}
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
      )}

      {showEndCard && (
        <div className="reader-end-wrap">
          <section className="reader-end-card">
            <span className="section-kicker">
              {canReadNextChapter ? `FIN DU CHAPITRE ${targetChapterNumber}` : t.readerEndKicker}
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
                  ? 'Vous avez atteint la fin des chapitres publiés pour cette œuvre.'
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

      {mode === 'page' && plates.length > 0 && remoteState.allowed && (
        <nav
          className={`reader-floating-dock ${barsVisible ? '' : 'is-hidden'}`}
          aria-label="Navigation des pages"
        >
          <button
            type="button"
            className="reader-dock-btn"
            aria-label={t.readerPrevPage}
            disabled={safeCurrentPage <= 1}
            onClick={() => {
              setCurrentPage((p) => Math.max(1, p - 1))
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <ChevronLeft size={18} aria-hidden="true" />
            <span>{t.readerPrevPage}</span>
          </button>

          <span className="reader-page-counter">
            {String(safeCurrentPage).padStart(2, '0')} / {String(plates.length).padStart(2, '0')}
          </span>

          <button
            type="button"
            className="reader-dock-btn"
            aria-label={t.readerNextPage}
            disabled={safeCurrentPage >= plates.length}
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
