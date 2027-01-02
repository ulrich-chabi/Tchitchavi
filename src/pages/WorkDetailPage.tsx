import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Eye,
  Heart,
  Layers,
  Lock,
  Package,
  ShoppingBag,
} from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { WorkCard, WorkCoverVisual } from '../components/WorkCard'
import type { Creator, CustomChapterData, Work } from '../data/catalogTypes'
import { amountToXof, formatChapterPrice, uiCopy, type Currency } from '../data/i18n'
import {
  chapterSalesPath,
  chapterShareUrl,
  creatorPath,
  followInternalLink,
  genreClass,
  type BackTarget,
} from '../lib/routing'
import type { ReadingProgressEntry } from '../state/useLibraryState'

type WorkDetailPageProps = {
  work: Work
  allWorks: Work[]
  creators: Creator[]
  isFavorite: boolean
  isCreatorOwner?: boolean
  isAdmin?: boolean
  unlockedIds: string[]
  bundleUnlockedWorkIds?: string[]
  unlockedChapterIds: string[]
  displayCurrency?: Currency
  progress?: ReadingProgressEntry
  back: BackTarget
  onOpenReader: (work: Work, startPage?: number, chapterIndex?: number) => void
  onOpenChapterCheckout: (work: Work, chapter: CustomChapterData) => void
  onOpenBundleCheckout?: (work: Work, chapterCount: number) => void
  onOpenChapterSales: (work: Work, chapterNumber: number) => void
  onToggleFavorite: (workId: string) => void
  onOpenCreator: (name: string) => void
  onOpenWork: (work: Work) => void
  onNotify?: (text: string, kind?: 'info' | 'success' | 'warn') => void
}

export function WorkDetailPage({
  work,
  allWorks,
  creators,
  isFavorite,
  isCreatorOwner = false,
  isAdmin = false,
  unlockedIds,
  bundleUnlockedWorkIds = [],
  unlockedChapterIds,
  displayCurrency,
  progress,
  back,
  onOpenReader,
  onOpenChapterCheckout,
  onOpenBundleCheckout,
  onOpenChapterSales,
  onToggleFavorite,
  onOpenCreator,
  onOpenWork,
  onNotify,
}: WorkDetailPageProps) {
  const t = uiCopy
  const [copiedChapterId, setCopiedChapterId] = useState<string | null>(null)
  const creatorObj = creators.find((c) => c.name === work.creator)

  const sameGenre = allWorks.filter((item) => item.id !== work.id && item.genre === work.genre)
  const fallbackOthers = allWorks.filter((item) => item.id !== work.id && item.genre !== work.genre)
  const similarWorks = [...sameGenre, ...fallbackOthers].slice(0, 4)

  const chapters: CustomChapterData[] =
    work.customChapters && work.customChapters.length > 0
      ? work.customChapters
      : Array.from({ length: Math.min(Math.max(work.chapters, 1), 8) }, (_, index) => {
          const num = index + 1
          const isFree = work.price <= 0 || num === 1
          return {
            id: `${work.id}-ch-${num}`,
            chapterNumber: num,
            title: num === 1 ? 'Chapitre 1 : Ouverture' : `Chapitre ${num}`,
            isFree,
            priceAmount: isFree ? 0 : work.startingPriceAmount ?? work.price,
            priceCurrency: work.startingPriceCurrency ?? 'XOF',
            freePreviewPages: isFree ? 0 : 2,
            plates: [],
          }
        })

  const firstChapter = chapters[0]
  const isBundleOwned = bundleUnlockedWorkIds.includes(work.id)
  const hasFullOwnerAccess = isCreatorOwner || isAdmin || isBundleOwned
  const firstIsOwned = Boolean(
    firstChapter &&
      (hasFullOwnerAccess ||
        firstChapter.isFree ||
        firstChapter.priceAmount <= 0 ||
        unlockedChapterIds.includes(firstChapter.id)),
  )
  const isWholeWorkFree = chapters.every((c) => c.isFree || c.priceAmount <= 0)
  const paidChapters = chapters.filter((c) => !c.isFree && c.priceAmount > 0)
  const allPaidChaptersOwned =
    hasFullOwnerAccess ||
    (paidChapters.length > 0 && paidChapters.every((c) => unlockedChapterIds.includes(c.id)))
  const bundleAvailable = Boolean(
    work.bundleEnabled &&
      work.bundlePriceAmount &&
      work.bundlePriceAmount > 0 &&
      paidChapters.length >= 2 &&
      !allPaidChaptersOwned &&
      onOpenBundleCheckout,
  )
  const totalPaidXof = paidChapters.reduce((sum, ch) => sum + amountToXof(ch.priceAmount, ch.priceCurrency), 0)
  const bundleXof =
    work.bundlePriceAmount && work.bundlePriceCurrency
      ? amountToXof(work.bundlePriceAmount, work.bundlePriceCurrency)
      : 0
  const bundleSavingsPct =
    totalPaidXof > 0 && bundleXof > 0 && bundleXof < totalPaidXof
      ? Math.round(((totalPaidXof - bundleXof) / totalPaidXof) * 100)
      : 0

  const handleCopyChapterUrl = async (ch: CustomChapterData) => {
    try {
      await navigator.clipboard.writeText(chapterShareUrl(work, ch.chapterNumber))
      setCopiedChapterId(ch.id)
      onNotify?.(`Lien du chapitre ${ch.chapterNumber} copié.`, 'success')
      window.setTimeout(() => setCopiedChapterId((curr) => (curr === ch.id ? null : curr)), 2200)
    } catch {
      // Ignore clipboard restriction
    }
  }

  return (
    <div style={{ paddingBottom: 72 }}>
      <section
        className="detail-hero"
        style={{ '--hero-accent': work.accentHex ?? '#CC361B' } as CSSProperties}
      >
        <div className="tc-container">
          <a
            href={back.href}
            className="back-link"
            onClick={(e) => followInternalLink(e, back.onBack)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {back.label}
          </a>

          <div className="detail-layout">
            <div className="detail-cover-box">
              <WorkCoverVisual work={work} priority />
            </div>

            <div className="detail-info">
              <div className="hero-badges">
                <span className={genreClass(work.genre)}>{work.genre}</span>
                {isCreatorOwner && <span className="work-card-unlocked-badge">Votre série</span>}
                {!isCreatorOwner && isBundleOwned && (
                  <span className="work-card-unlocked-badge">Pack Intégral débloqué</span>
                )}
                {isWholeWorkFree && <span className="work-card-unlocked-badge">{t.freeBadge}</span>}
              </div>

              <h1>{work.title}</h1>

              <a
                href={creatorPath(work.creator)}
                className="detail-creator-chip"
                onClick={(e) => followInternalLink(e, () => onOpenCreator(work.creator))}
              >
                <span className="detail-creator-dot" aria-hidden="true">
                  {creatorObj?.avatarArt ? (
                    <img src={creatorObj.avatarArt} alt="" width={26} height={26} />
                  ) : (
                    work.creator.slice(0, 1)
                  )}
                </span>
                <span>
                  {t.byWord} <strong>{work.creator}</strong>
                </span>
              </a>

              <p className="detail-synopsis">{work.longDescription}</p>

              <div className="detail-stats">
                <span className="detail-stat-item">
                  <Layers size={14} aria-hidden="true" />
                  <strong>{chapters.length}</strong> {chapters.length === 1 ? t.chapterSingular : t.chaptersWord}
                </span>
                <span className="detail-stat-item">
                  <BookOpen size={14} aria-hidden="true" />
                  <strong>{work.pages}</strong> {t.pagesWord}
                </span>
              </div>

              {/* Action Panel — 100 % Chapter-by-Chapter */}
              <div className="detail-action-panel">
                <div className="detail-action-row">
                  {progress && progress.page > 1 ? (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        const resumeIdx = Math.max(
                          0,
                          chapters.findIndex((c) => c.chapterNumber === progress.chapter),
                        )
                        onOpenReader(work, progress.page, resumeIdx)
                      }}
                    >
                      <BookOpen size={17} aria-hidden="true" />
                      {t.resumeAtPage} {progress.page} (Ch. {progress.chapter})
                    </button>
                  ) : firstIsOwned ? (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onOpenReader(work, 1, 0)}
                    >
                      <BookOpen size={17} aria-hidden="true" />
                      {isCreatorOwner ? 'Lire (mode créateur)' : 'Lire le Chapitre 1'}
                    </button>
                  ) : firstChapter ? (
                    <>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => onOpenChapterCheckout(work, firstChapter)}
                      >
                        <ShoppingBag size={17} aria-hidden="true" />
                        Acheter Ch. 1 ·{' '}
                        {formatChapterPrice(firstChapter.priceAmount, firstChapter.priceCurrency, displayCurrency)}
                      </button>
                      {firstChapter.freePreviewPages > 0 && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => onOpenReader(work, 1, 0)}
                        >
                          <Eye size={17} aria-hidden="true" />
                          Aperçu gratuit ({firstChapter.freePreviewPages} planches)
                        </button>
                      )}
                    </>
                  ) : null}

                  <button
                    type="button"
                    className={`btn-ghost btn-favorite ${isFavorite ? 'is-favorited' : ''}`}
                    aria-pressed={isFavorite}
                    aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    onClick={() => onToggleFavorite(work.id)}
                  >
                    <Heart
                      size={17}
                      fill={isFavorite ? 'currentColor' : 'none'}
                      style={{ color: isFavorite ? 'var(--accent)' : 'currentColor' }}
                      aria-hidden="true"
                    />
                    {t.addToFavorites}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTERS LIST (EACH WITH ITS OWN PRICE & DIRECT SALES PAGE) */}
      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="section-header" style={{ marginBottom: 20 }}>
            <div>
              <span className="section-kicker">{t.chaptersListTitle}</span>
              <h2>{work.title}</h2>
            </div>
          </div>

          {bundleAvailable && work.bundlePriceAmount && work.bundlePriceCurrency && (
            <div className="bundle-offer-card">
              <div className="bundle-offer-copy">
                <span className="section-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Package size={13} aria-hidden="true" />
                  PACK INTÉGRAL DE LA SÉRIE
                  {bundleSavingsPct > 0 && (
                    <span className="bundle-savings-pill">-{bundleSavingsPct} %</span>
                  )}
                </span>
                <h3>Débloquez les {chapters.length} chapitres en un seul achat</h3>
                <p>
                  Lisez toute la série publiée sans acheter chaque épisode séparément. Accès permanent dans votre
                  Bibliothèque Afrocomics.
                </p>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() => onOpenBundleCheckout?.(work, chapters.length)}
              >
                <ShoppingBag size={16} aria-hidden="true" />
                Acheter le pack · {formatChapterPrice(work.bundlePriceAmount, work.bundlePriceCurrency, displayCurrency)}
              </button>
            </div>
          )}

          <div className="chapters-list">
            {chapters.map((ch, idx) => {
              const isChapterFree = ch.isFree || ch.priceAmount <= 0
              const isChapterOwned = hasFullOwnerAccess || isChapterFree || unlockedChapterIds.includes(ch.id)
              const priceLabel = formatChapterPrice(ch.priceAmount, ch.priceCurrency, displayCurrency)
              const isCopied = copiedChapterId === ch.id

              return (
                <div key={ch.id} className="chapter-row">
                  <div className="chapter-row-left">
                    <span className="chapter-num">CH.{String(ch.chapterNumber).padStart(2, '0')}</span>
                    <div className="chapter-title-wrap">
                      <strong>
                        <a
                          href={chapterSalesPath(work, ch.chapterNumber)}
                          style={{ textDecoration: 'none', color: 'inherit' }}
                          onClick={(e) => followInternalLink(e, () => onOpenChapterSales(work, ch.chapterNumber))}
                        >
                          {ch.title}
                        </a>
                      </strong>
                      {!isChapterOwned && ch.freePreviewPages > 0 && (
                        <span style={{ display: 'block', fontSize: 12, color: 'var(--ink-muted)' }}>
                          Aperçu gratuit de {ch.freePreviewPages} planches inclus
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="chapter-row-right">
                    {isChapterFree ? (
                      <span className="chapter-badge-free">{t.freeChapterBadge}</span>
                    ) : isCreatorOwner ? (
                      <span className="chapter-badge-free">Votre série · {priceLabel}</span>
                    ) : isChapterOwned ? (
                      <span className="chapter-badge-free">{t.unlockedChapterBadge}</span>
                    ) : (
                      <span className="chapter-badge-locked">
                        <Lock size={12} aria-hidden="true" />
                        {priceLabel}
                      </span>
                    )}

                    <div className="chapter-row-buttons">
                      <button
                        type="button"
                        className={`btn-ghost chapter-action-icon ${isCopied ? 'is-confirmed' : ''}`}
                        aria-label={`Copier le lien du chapitre ${ch.chapterNumber}`}
                        onClick={() => void handleCopyChapterUrl(ch)}
                      >
                        {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      </button>

                      {isChapterOwned ? (
                        <button
                          type="button"
                          className="btn-secondary chapter-action-btn"
                          aria-label={`Lire le chapitre ${ch.chapterNumber} : ${ch.title}`}
                          onClick={() => onOpenReader(work, 1, idx)}
                        >
                          {t.readNow}
                        </button>
                      ) : (
                        <>
                          {ch.freePreviewPages > 0 && (
                            <button
                              type="button"
                              className="btn-ghost chapter-action-btn"
                              onClick={() => onOpenReader(work, 1, idx)}
                            >
                              Aperçu
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-primary chapter-action-btn"
                            onClick={() => onOpenChapterCheckout(work, ch)}
                          >
                            Acheter
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* SIMILAR WORKS */}
      {similarWorks.length > 0 && (
        <section className="tc-section">
          <div className="tc-container">
            <div className="section-header" style={{ marginBottom: 22 }}>
              <div>
                <span className="section-kicker">{t.similarKicker}</span>
                <h2>{t.similarWorksTitle}</h2>
              </div>
            </div>

            <div className="work-grid work-grid--4">
              {similarWorks.map((item) => (
                <WorkCard
                  key={item.id}
                  work={item}
                  unlocked={unlockedIds.includes(item.id)}
                  unlockedChapterIds={unlockedChapterIds}
                  displayCurrency={displayCurrency}
                  onOpen={onOpenWork}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
