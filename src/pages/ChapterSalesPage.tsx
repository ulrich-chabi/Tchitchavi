import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Layers,
  Lock,
  Package,
  ShoppingBag,
} from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { WorkCoverVisual } from '../components/WorkCard'
import type { CustomChapterData, Work } from '../data/catalogTypes'
import { amountToXof, formatChapterPrice, uiCopy, type Currency } from '../data/i18n'
import { CHAPTER_SALES_REASSURANCE } from '../data/marketingContent'
import { trackEvent } from '../lib/analytics'
import {
  chapterSalesPath,
  chapterShareUrl,
  creatorPath,
  followInternalLink,
  genreClass,
  workPath,
  type BackTarget,
} from '../lib/routing'

type ChapterSalesPageProps = {
  work: Work
  chapterNumber: number
  bundleUnlockedWorkIds?: string[]
  unlockedChapterIds: string[]
  isCreatorOwner?: boolean
  isAdmin?: boolean
  displayCurrency?: Currency
  back: BackTarget
  onOpenReader: (work: Work, startPage?: number, chapterIndex?: number) => void
  onOpenChapterCheckout: (work: Work, chapter: CustomChapterData) => void
  onOpenBundleCheckout?: (work: Work, chapterCount: number) => void
  onOpenWork: (work: Work) => void
  onOpenChapterSales: (work: Work, chapterNumber: number) => void
  onOpenCreator: (name: string) => void
  onNotify?: (text: string, kind?: 'info' | 'success' | 'warn') => void
}

export function ChapterSalesPage({
  work,
  chapterNumber,
  bundleUnlockedWorkIds = [],
  unlockedChapterIds,
  isCreatorOwner = false,
  isAdmin = false,
  displayCurrency,
  back,
  onOpenReader,
  onOpenChapterCheckout,
  onOpenBundleCheckout,
  onOpenWork,
  onOpenChapterSales,
  onOpenCreator,
  onNotify,
}: ChapterSalesPageProps) {
  const t = uiCopy
  const [copied, setCopied] = useState(false)

  const chapters = work.customChapters ?? []
  const chapterIndex = Math.max(
    0,
    chapters.findIndex((c) => c.chapterNumber === chapterNumber),
  )
  const chapter: CustomChapterData = chapters[chapterIndex] ?? {
    id: `${work.id}-ch-${chapterNumber}`,
    chapterNumber,
    title: `Chapitre ${chapterNumber}`,
    summary: work.longDescription,
    isFree: work.price <= 0,
    priceAmount: work.startingPriceAmount ?? work.price,
    priceCurrency: work.startingPriceCurrency ?? 'XOF',
    freePreviewPages: 0,
    plateCount: Math.max(1, Math.round(work.pages / Math.max(work.chapters, 1))),
    plates: [],
  }

  const isFree = chapter.isFree || chapter.priceAmount <= 0
  const isBundleOwned = bundleUnlockedWorkIds.includes(work.id)
  const hasFullOwnerAccess = isCreatorOwner || isAdmin || isBundleOwned
  const isOwned = hasFullOwnerAccess || isFree || unlockedChapterIds.includes(chapter.id)
  const paidChapters = chapters.filter((c) => !c.isFree && c.priceAmount > 0)
  const allPaidOwned =
    hasFullOwnerAccess || (paidChapters.length > 0 && paidChapters.every((c) => unlockedChapterIds.includes(c.id)))
  const bundleAvailable = Boolean(
    work.bundleEnabled &&
      work.bundlePriceAmount &&
      work.bundlePriceAmount > 0 &&
      paidChapters.length >= 2 &&
      !allPaidOwned &&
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
  const priceLabel = isFree
    ? 'Gratuit'
    : formatChapterPrice(chapter.priceAmount, chapter.priceCurrency, displayCurrency)
  const hasFreePreview = !isOwned && chapter.freePreviewPages > 0

  const handleCopyShare = async () => {
    const url = chapterShareUrl(work, chapter.chapterNumber)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      trackEvent('share_chapter_link', { work_id: work.id, chapter_number: chapter.chapterNumber, surface: 'chapter_sales' })
      onNotify?.(`Lien de vente du chapitre ${chapter.chapterNumber} copié.`, 'success')
      window.setTimeout(() => setCopied(false), 2200)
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
          <a href={back.href} className="back-link" onClick={(e) => followInternalLink(e, back.onBack)}>
            <ArrowLeft size={16} aria-hidden="true" />
            {back.label}
          </a>

          <div className="detail-layout">
            <div className="detail-cover-box">
              <WorkCoverVisual work={work} priority />
            </div>

            <div className="detail-info">
              <div className="hero-badges">
                <span className="chapter-num chapter-num-pill">
                  CHAPITRE {String(chapter.chapterNumber).padStart(2, '0')}
                </span>
                <span className={genreClass(work.genre)}>{work.genre}</span>
                {isCreatorOwner ? (
                  <span className="work-card-unlocked-badge">Votre série</span>
                ) : isFree ? (
                  <span className="work-card-unlocked-badge">{t.freeBadge}</span>
                ) : (
                  isOwned && (
                    <span className="work-card-unlocked-badge">
                      <CheckCircle2 size={11} aria-hidden="true" />
                      {t.unlockedChapterBadge}
                    </span>
                  )
                )}
              </div>

              <h1>{chapter.title}</h1>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <a
                  href={workPath(work)}
                  className="detail-creator-chip"
                  onClick={(e) => followInternalLink(e, () => onOpenWork(work))}
                >
                  Série : <strong>{work.title}</strong>
                </a>
                <a
                  href={creatorPath(work.creator)}
                  className="detail-creator-chip"
                  onClick={(e) => followInternalLink(e, () => onOpenCreator(work.creator))}
                >
                  {t.byWord} <strong>{work.creator}</strong>
                </a>
              </div>

              <p className="detail-synopsis">{chapter.summary?.trim() || work.longDescription}</p>

              <div className="detail-stats">
                <span className="detail-stat-item">
                  <BookOpen size={14} aria-hidden="true" />
                  <strong>{chapter.plateCount || Math.max(1, Math.round(work.pages / Math.max(work.chapters, 1)))}</strong>{' '}
                  {t.pagesWord}
                </span>
                <span className="detail-stat-item">
                  <Layers size={14} aria-hidden="true" />
                  <strong>{priceLabel}</strong>
                </span>
              </div>

              <div className="detail-action-panel">
                <div className="detail-action-row">
                  {isOwned ? (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onOpenReader(work, 1, chapterIndex)}
                    >
                      <BookOpen size={17} aria-hidden="true" />
                      {isCreatorOwner ? 'Lire (mode créateur)' : 'Lire ce chapitre maintenant'}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => onOpenChapterCheckout(work, chapter)}
                      >
                        <ShoppingBag size={17} aria-hidden="true" />
                        {t.buyChapter} · {priceLabel}
                      </button>
                      {hasFreePreview && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => onOpenReader(work, 1, chapterIndex)}
                        >
                          <Eye size={17} aria-hidden="true" />
                          Aperçu gratuit ({chapter.freePreviewPages} planches)
                        </button>
                      )}
                    </>
                  )}

                  <button
                    type="button"
                    className={`btn-ghost ${copied ? 'is-confirmed' : ''}`}
                    onClick={() => void handleCopyShare()}
                  >
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    {copied ? 'Lien copié' : 'Partager'}
                  </button>
                </div>
                <p className="sales-reassurance-line">
                  {isFree || isOwned ? CHAPTER_SALES_REASSURANCE.inlineFree : CHAPTER_SALES_REASSURANCE.inlinePaid}
                </p>
                {!isOwned && !isFree && (
                  <ul className="sales-guarantee-list" aria-label="Conditions de lecture de ce chapitre">
                    {CHAPTER_SALES_REASSURANCE.guarantees.map((point) => (
                      <li key={point}>
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONTINUITÉ DE LA SÉRIE */}
      {chapters.length > 1 && (
        <section className="tc-section tc-section--compact">
          <div className="tc-container">
            <div className="section-header" style={{ marginBottom: 20 }}>
              <div>
                <span className="section-kicker">CONTINUITÉ DE LA SÉRIE</span>
                <h2>Tous les chapitres de {work.title}</h2>
              </div>
              <a
                href={workPath(work)}
                className="section-link"
                onClick={(e) => followInternalLink(e, () => onOpenWork(work))}
              >
                Voir la fiche série
              </a>
            </div>

            {bundleAvailable && work.bundlePriceAmount && work.bundlePriceCurrency && (
              <div className="bundle-offer-card">
                <div className="bundle-offer-copy">
                  <span className="section-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Package size={13} aria-hidden="true" />
                    PACK INTÉGRAL DE LA SÉRIE
                    {bundleSavingsPct > 0 && <span className="bundle-savings-pill">-{bundleSavingsPct} %</span>}
                  </span>
                  <h3>Achetez les {chapters.length} chapitres en une seule fois</h3>
                  <p>Débloquez toute la série disponible au tarif pack, sans abonnement.</p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onOpenBundleCheckout?.(work, chapters.length)}
                >
                  <ShoppingBag size={16} aria-hidden="true" />
                  Pack Intégral · {formatChapterPrice(work.bundlePriceAmount, work.bundlePriceCurrency, displayCurrency)}
                </button>
              </div>
            )}

            <div className="chapters-list">
              {chapters.map((item, idx) => {
                const itemFree = item.isFree || item.priceAmount <= 0
                const itemOwned = hasFullOwnerAccess || itemFree || unlockedChapterIds.includes(item.id)
                const isCurrent = item.id === chapter.id
                const itemPrice = formatChapterPrice(item.priceAmount, item.priceCurrency, displayCurrency)
                return (
                  <div
                    key={item.id}
                    className="chapter-row"
                    style={isCurrent ? { borderColor: 'var(--accent)', background: 'var(--bg-card)' } : undefined}
                  >
                    <div className="chapter-row-left">
                      <span className="chapter-num">CH.{String(item.chapterNumber).padStart(2, '0')}</span>
                      <div className="chapter-title-wrap">
                        <strong>
                          <a
                            href={chapterSalesPath(work, item.chapterNumber)}
                            style={{ textDecoration: 'none', color: 'inherit' }}
                            onClick={(e) => followInternalLink(e, () => onOpenChapterSales(work, item.chapterNumber))}
                          >
                            {item.title}
                          </a>
                        </strong>
                      </div>
                    </div>

                    <div className="chapter-row-right">
                      {itemFree ? (
                        <span className="chapter-badge-free">{t.freeChapterBadge}</span>
                      ) : itemOwned ? (
                        <span className="chapter-badge-free">{t.unlockedChapterBadge}</span>
                      ) : (
                        <span className="chapter-badge-locked">
                          <Lock size={12} aria-hidden="true" />
                          {itemPrice}
                        </span>
                      )}

                      <div className="chapter-row-buttons">
                        {itemOwned ? (
                          <button
                            type="button"
                            className="btn-secondary chapter-action-btn"
                            onClick={() => onOpenReader(work, 1, idx)}
                          >
                            {t.readNow}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn-primary chapter-action-btn"
                            onClick={() => onOpenChapterCheckout(work, item)}
                          >
                            Acheter
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
