import { ArrowLeft, BookOpen, CalendarClock, CheckCircle2, Heart, Layers, Lock, ShieldCheck, ShoppingBag } from 'lucide-react'
import type { CSSProperties } from 'react'
import { WorkCard, WorkCoverVisual } from '../components/WorkCard'
import type { Creator, Work } from '../data/demoWorks'
import { formatWorkPrice, uiCopy } from '../data/i18n'
import { getCadenceLabel } from '../data/studioTypes'
import { creatorPath, followInternalLink, genreClass, type BackTarget } from '../lib/routing'
import type { ReadingProgressEntry } from '../state/useLibraryState'

type WorkDetailPageProps = {
  work: Work
  allWorks: Work[]
  creators: Creator[]
  isFavorite: boolean
  isUnlocked: boolean
  unlockedIds: string[]
  progress?: ReadingProgressEntry
  back: BackTarget
  onOpenReader: (work: Work, startPage?: number, chapterIndex?: number) => void
  onOpenCheckout: (work: Work) => void
  onToggleFavorite: (workId: string) => void
  onOpenCreator: (name: string) => void
  onOpenWork: (work: Work) => void
}

export function WorkDetailPage({
  work,
  allWorks,
  creators,
  isFavorite,
  isUnlocked,
  unlockedIds,
  progress,
  back,
  onOpenReader,
  onOpenCheckout,
  onToggleFavorite,
  onOpenCreator,
  onOpenWork,
}: WorkDetailPageProps) {
  const t = uiCopy
  const creatorObj = creators.find((c) => c.name === work.creator)
  const isFree = work.price <= 0
  const hasFullAccess = isFree || isUnlocked

  const sameGenre = allWorks.filter((item) => item.id !== work.id && item.genre === work.genre)
  const fallbackOthers = allWorks.filter((item) => item.id !== work.id && item.genre !== work.genre)
  const similarWorks = [...sameGenre, ...fallbackOthers].slice(0, 4)

  const chapterRows = work.customChapters && work.customChapters.length > 0
    ? work.customChapters.map((ch, index) => {
        const isChapterFree = isFree || ch.isFree
        return {
          num: index + 1,
          chapterIndex: index,
          isChapterFree,
          canRead: isChapterFree || hasFullAccess,
          title: ch.title,
        }
      })
    : Array.from({ length: Math.min(Math.max(work.chapters, 1), 8) }, (_, index) => {
        const num = index + 1
        const isChapterFree = isFree || num === 1
        return {
          num,
          chapterIndex: index,
          isChapterFree,
          canRead: isChapterFree || hasFullAccess,
          title:
            work.chapters === 1
              ? 'Récit complet'
              : num === 1
                ? 'Chapitre 1 — Ouverture'
                : `Chapitre ${num}`,
        }
      })

  return (
    <div style={{ paddingBottom: 72 }}>
      <section
        className="detail-hero"
        style={{ '--hero-accent': work.accentHex ?? '#FF5336' } as CSSProperties}
      >
        <div className="hero-backdrop" aria-hidden="true">
          <img
            className="hero-backdrop-img"
            src={work.coverImage}
            alt=""
            width={720}
            height={1080}
          />
          <div className="hero-backdrop-overlay" />
        </div>

        <div className="tc-container" style={{ position: 'relative', zIndex: 2 }}>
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
                {isFree && <span className="work-card-unlocked-badge">{t.freeBadge}</span>}
                {work.is_demo && <span className="demo-stamp">{t.demoTag}</span>}
              </div>

              <h1>{work.title}</h1>

              <a
                href={creatorPath(work.creator)}
                className="detail-creator-chip"
                onClick={(e) => followInternalLink(e, () => onOpenCreator(work.creator))}
              >
                <span className="creator-avatar" aria-hidden="true">
                  {creatorObj?.avatarArt ? (
                    <img src={creatorObj.avatarArt} alt="" width={64} height={64} />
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
                  <strong>{work.chapters}</strong> {work.chapters === 1 ? t.chapterSingular : t.chaptersWord}
                </span>
                <span className="detail-stat-item">
                  <BookOpen size={14} aria-hidden="true" />
                  <strong>{work.pages}</strong> {t.pagesWord}
                </span>
                {work.verifiedByWebLabel && (
                  <span className="detail-stat-item detail-stat-item--verified">
                    <ShieldCheck size={14} aria-hidden="true" />
                    <strong>{t.workVerifiedLabel}</strong>
                  </span>
                )}
                {work.pricingModel === 'subscription' && work.price > 0 && (
                  <span className="detail-stat-item detail-stat-item--sub">
                    <CalendarClock size={14} aria-hidden="true" />
                    <strong>Abonnement · {getCadenceLabel(work.subscriptionCadence)}</strong>
                  </span>
                )}
              </div>

              {/* Clean Action Panel — ZERO payment methods listed prematurely! */}
              <div className="detail-action-panel">
                <div className="detail-action-row">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() =>
                      onOpenReader(
                        work,
                        progress?.page ?? 1,
                        progress ? Math.max(0, progress.chapter - 1) : 0,
                      )
                    }
                  >
                    <BookOpen size={17} aria-hidden="true" />
                    {progress && progress.page > 1
                      ? `${t.resumeAtPage} ${progress.page}`
                      : hasFullAccess
                        ? t.heroReadNow
                        : t.heroReadPreview}
                  </button>

                  {!isFree &&
                    (isUnlocked ? (
                      <span className="btn-secondary" style={{ cursor: 'default', borderColor: 'rgba(30, 210, 160, 0.5)' }}>
                        <CheckCircle2 size={17} style={{ color: '#1ED2A0' }} aria-hidden="true" />
                        {t.alreadyUnlocked}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn-gold"
                        onClick={() => onOpenCheckout(work)}
                      >
                        <ShoppingBag size={17} aria-hidden="true" />
                        {work.pricingModel === 'subscription'
                          ? `${t.subscribeWork} · ${formatWorkPrice(work.price)} / mois`
                          : `${t.buyWork} · ${formatWorkPrice(work.price)}`}
                      </button>
                    ))}

                  <button
                    type="button"
                    className="btn-ghost"
                    aria-pressed={isFavorite}
                    onClick={() => onToggleFavorite(work.id)}
                  >
                    <Heart
                      size={17}
                      fill={isFavorite ? 'currentColor' : 'none'}
                      style={{ color: isFavorite ? 'var(--accent)' : 'currentColor' }}
                      aria-hidden="true"
                    />
                    {isFavorite ? t.inFavorites : t.addToFavorites}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTERS LIST */}
      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="section-header" style={{ marginBottom: 20 }}>
            <div>
              <span className="section-kicker">{t.chaptersListTitle}</span>
              <h2>{work.title}</h2>
            </div>
          </div>

          <div className="chapters-list">
            {chapterRows.map((ch) => (
              <div key={ch.num} className="chapter-row">
                <div className="chapter-row-left">
                  <span className="chapter-num">CH.{String(ch.num).padStart(2, '0')}</span>
                  <div className="chapter-title-wrap">
                    <strong>{ch.title}</strong>
                  </div>
                </div>

                <div className="chapter-row-right">
                  {ch.isChapterFree ? (
                    <span className="chapter-badge-free">{t.freeChapterBadge}</span>
                  ) : hasFullAccess ? (
                    <span className="chapter-badge-free">{t.unlockedChapterBadge}</span>
                  ) : (
                    <span className="chapter-badge-locked">
                      <Lock size={12} aria-hidden="true" />
                      {t.lockedChapterBadge}
                    </span>
                  )}

                  {ch.canRead ? (
                    <button
                      type="button"
                      className="btn-secondary"
                      aria-label={`Lire le chapitre ${ch.num} — ${ch.title}`}
                      style={{ minHeight: 38, padding: '0 16px', fontSize: 13 }}
                      onClick={() => onOpenReader(work, 1, ch.chapterIndex)}
                    >
                      {t.readNow}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ minHeight: 38, padding: '0 16px', fontSize: 13 }}
                      onClick={() => onOpenCheckout(work)}
                    >
                      {work.pricingModel === 'subscription'
                        ? `${formatWorkPrice(work.price)}/mois`
                        : formatWorkPrice(work.price)}
                    </button>
                  )}
                </div>
              </div>
            ))}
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
