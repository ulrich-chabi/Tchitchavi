import { BookOpen, CheckCircle2 } from 'lucide-react'
import type { Work } from '../data/demoWorks'
import { formatChapterPrice, uiCopy, type Currency } from '../data/i18n'
import { followInternalLink, genreClass, workPath } from '../lib/routing'

type WorkCardProps = {
  work: Work
  onOpen: (work: Work) => void
  rank?: number
  unlocked?: boolean
  unlockedChapterIds?: string[]
  displayCurrency?: Currency
  priority?: boolean
  eager?: boolean
}

export function WorkCoverVisual({
  work,
  priority = false,
  eager = false,
}: {
  work: Work
  priority?: boolean
  eager?: boolean
}) {
  return (
    <img
      className="work-card-img"
      src={work.coverImage}
      alt={work.title}
      width={720}
      height={1080}
      loading={priority || eager ? undefined : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding={priority || eager ? 'sync' : 'async'}
    />
  )
}

export function WorkCard({
  work,
  onOpen,
  rank,
  unlocked = false,
  unlockedChapterIds,
  displayCurrency,
  priority = false,
  eager = false,
}: WorkCardProps) {
  const t = uiCopy
  const isFree = work.price <= 0
  const baseAmount = work.startingPriceAmount ?? work.price
  const baseCurrency = work.startingPriceCurrency ?? 'XOF'
  const priceLabel = isFree
    ? 'Gratuit'
    : work.hasMultiplePrices
      ? `Dès ${formatChapterPrice(baseAmount, baseCurrency, displayCurrency)}`
      : `${formatChapterPrice(baseAmount, baseCurrency, displayCurrency)} / ch.`

  const paidChapters = (work.customChapters ?? []).filter((c) => !c.isFree && c.priceAmount > 0)
  const ownedPaidCount = unlockedChapterIds
    ? paidChapters.filter((c) => unlockedChapterIds.includes(c.id)).length
    : unlocked
      ? paidChapters.length
      : 0
  const isFullyUnlocked =
    paidChapters.length > 0 ? ownedPaidCount >= paidChapters.length : unlocked && !isFree
  const isPartiallyUnlocked = !isFullyUnlocked && ownedPaidCount > 0 && paidChapters.length > 0

  return (
    <a
      className="work-card"
      href={workPath(work)}
      onClick={(event) => followInternalLink(event, () => onOpen(work))}
    >
      <div className="work-card-media">
        <WorkCoverVisual work={work} priority={priority} eager={eager} />

        <div className="work-card-top-badges">
          <span className={genreClass(work.genre)}>{work.genre}</span>
          {isFullyUnlocked ? (
            <span className="work-card-unlocked-badge">
              <CheckCircle2 size={11} aria-hidden="true" />
              {t.unlockedBadge}
            </span>
          ) : isPartiallyUnlocked ? (
            <span className="work-card-unlocked-badge">
              <CheckCircle2 size={11} aria-hidden="true" />
              {ownedPaidCount}/{paidChapters.length} ch.
            </span>
          ) : isFree ? (
            <span className="work-card-unlocked-badge">{t.freeBadge}</span>
          ) : (
            work.is_demo && <span className="demo-stamp">{t.demoTag}</span>
          )}
        </div>

        {typeof rank === 'number' && (
          <span className="work-card-rank" aria-label={`#${rank}`}>
            #{String(rank).padStart(2, '0')}
          </span>
        )}

        <span className="work-card-hover-cta" aria-hidden="true">
          <BookOpen size={14} />
          {isFree || isFullyUnlocked || isPartiallyUnlocked ? t.readNow : t.quickPreview}
        </span>
      </div>

      <div className="work-card-body">
        <h3 className="work-card-title">{work.title}</h3>
        <span className="work-card-creator">{work.creator}</span>
        <div className="work-card-meta">
          <span>
            {work.chapters} {work.chapters === 1 ? t.chapterSingular : t.chaptersWord}
          </span>
          <span className={`work-card-price ${isFree ? 'is-free' : ''}`}>
            {priceLabel}
          </span>
        </div>
      </div>
    </a>
  )
}
