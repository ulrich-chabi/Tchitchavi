import { BookOpen, CheckCircle2 } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { Work } from '../data/demoWorks'
import { countryLabels, demoPricesByCurrency, formatLabels, genreLabels, uiCopy, type Language } from '../data/i18n'
import { followInternalLink, formatClass, workPath } from '../lib/routing'

type WorkCardProps = {
  work: Work
  language: Language
  onOpen: (work: Work) => void
  rank?: number
  unlocked?: boolean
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
  if (work.coverImage) {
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

  return (
    <div
      className="graphic-cover"
      style={{ '--card-accent': work.accentHex ?? '#FF5336' } as CSSProperties}
      aria-hidden="true"
    >
      <span className="graphic-cover-mark">{work.mark}</span>
      <span className="graphic-cover-title">{work.title}</span>
      <span className="graphic-cover-author">{work.creator}</span>
    </div>
  )
}

export function WorkCard({ work, language, onOpen, rank, unlocked = false, priority = false, eager = false }: WorkCardProps) {
  const t = uiCopy[language]

  return (
    <a
      className="work-card"
      href={workPath(work)}
      onClick={(event) => followInternalLink(event, () => onOpen(work))}
    >
      <div className="work-card-media">
        <WorkCoverVisual work={work} priority={priority} eager={eager} />

        <div className="work-card-top-badges">
          <span className={formatClass(work.format)}>
            {formatLabels[language][work.format] ?? work.format}
          </span>
          {unlocked ? (
            <span className="work-card-unlocked-badge">
              <CheckCircle2 size={11} aria-hidden="true" />
              {t.unlockedBadge}
            </span>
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
          {t.quickPreview}
        </span>
      </div>

      <div className="work-card-body">
        <h3 className="work-card-title">{work.title}</h3>
        <span className="work-card-creator">
          {work.creator} · {countryLabels[language][work.country] ?? work.country}
        </span>
        <div className="work-card-meta">
          <span>{genreLabels[language][work.genre] ?? work.genre}</span>
          <span className="work-card-price">{demoPricesByCurrency(work.price, 'XOF')}</span>
        </div>
      </div>
    </a>
  )
}
