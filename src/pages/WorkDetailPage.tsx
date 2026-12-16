import { ArrowLeft, BookOpen, CheckCircle2, Globe2, Heart, Layers, Lock, Unlock } from 'lucide-react'
import type { CSSProperties } from 'react'
import { WorkCard, WorkCoverVisual } from '../components/WorkCard'
import { demoCreators, type Work } from '../data/demoWorks'
import { countryLabels, demoPricesByCurrency, formatLabels, genreLabels, uiCopy, workLanguageLabels, type Language } from '../data/i18n'
import { creatorPath, followInternalLink, formatClass } from '../lib/routing'
import type { ReadingProgressEntry } from '../state/useLibraryState'

type WorkDetailPageProps = {
  work: Work
  allWorks: Work[]
  language: Language
  isFavorite: boolean
  isUnlocked: boolean
  progress?: ReadingProgressEntry
  onBackCatalog: () => void
  onOpenReader: (work: Work, startPage?: number) => void
  onOpenCheckout: (work: Work) => void
  onToggleFavorite: (workId: string) => void
  onOpenCreator: (name: string) => void
  onOpenWork: (work: Work) => void
}

export function WorkDetailPage({
  work,
  allWorks,
  language,
  isFavorite,
  isUnlocked,
  progress,
  onBackCatalog,
  onOpenReader,
  onOpenCheckout,
  onToggleFavorite,
  onOpenCreator,
  onOpenWork,
}: WorkDetailPageProps) {
  const t = uiCopy[language]
  const creatorObj = demoCreators.find((c) => c.name === work.creator)

  const similarWorks = allWorks
    .filter((item) => item.id !== work.id && (item.genre === work.genre || item.format === work.format))
    .slice(0, 4)

  const chapterCount = Math.min(Math.max(work.chapters, 3), 8)
  const chapterRows = Array.from({ length: chapterCount }, (_, index) => {
    const num = index + 1
    const isFree = num === 1
    return {
      num,
      isFree,
      canRead: isFree || isUnlocked,
      title:
        num === 1
          ? language === 'fr'
            ? 'Chapitre 1 — Ouverture'
            : 'Chapter 1 — Opening'
          : language === 'fr'
            ? `Chapitre ${num}`
            : `Chapter ${num}`,
    }
  })

  return (
    <div style={{ paddingBottom: 72 }}>
      <section
        className="detail-hero"
        style={{ '--hero-accent': work.accentHex } as CSSProperties}
      >
        <div className="hero-backdrop" aria-hidden="true">
          {work.coverImage && (
            <img
              className="hero-backdrop-img"
              src={work.coverImage}
              alt=""
              width={720}
              height={1080}
            />
          )}
          <div className="hero-backdrop-overlay" />
        </div>

        <div className="tc-container" style={{ position: 'relative', zIndex: 2 }}>
          <a
            href="/decouvrir"
            className="back-link"
            onClick={(e) => followInternalLink(e, onBackCatalog)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {t.backCatalog}
          </a>

          <div className="detail-layout">
            <div className="detail-cover-box">
              <WorkCoverVisual work={work} priority />
            </div>

            <div className="detail-info">
              <div className="hero-badges">
                <span className={formatClass(work.format)}>
                  {formatLabels[language][work.format] ?? work.format}
                </span>
                <span className="hero-country-pill">
                  {genreLabels[language][work.genre] ?? work.genre}
                </span>
                <span className="hero-country-pill">
                  {countryLabels[language][work.country] ?? work.country}
                </span>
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

              <p className="detail-synopsis">
                {language === 'en' ? work.longDescriptionEn ?? work.longDescription : work.longDescription}
              </p>

              <div className="detail-stats">
                <span className="detail-stat-item">
                  <Layers size={14} aria-hidden="true" />
                  <strong>{work.chapters}</strong> {t.chaptersWord}
                </span>
                <span className="detail-stat-item">
                  <BookOpen size={14} aria-hidden="true" />
                  <strong>{work.pages}</strong> {t.pagesWord}
                </span>
                <span className="detail-stat-item">
                  <Globe2 size={14} aria-hidden="true" />
                  <strong>{workLanguageLabels[language][work.language] ?? work.language}</strong>
                </span>
              </div>

              <div className="detail-action-panel">
                <div className="detail-action-row">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => onOpenReader(work, progress?.page ?? 1)}
                  >
                    <BookOpen size={17} aria-hidden="true" />
                    {progress && progress.page > 1
                      ? `${t.resumeAtPage} ${progress.page}`
                      : isUnlocked
                        ? t.readNow
                        : t.heroReadPreview}
                  </button>

                  {isUnlocked ? (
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
                      <Unlock size={17} aria-hidden="true" />
                      {t.unlockFullWork} · {demoPricesByCurrency(work.price, 'XOF')}
                    </button>
                  )}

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

                <p className="detail-payment-note">{t.paymentNoteShort}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTERS LIST — perfectly aligned to .tc-container */}
      <section className="tc-section" style={{ paddingBottom: 24 }}>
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
                    <span>
                      {ch.isFree
                        ? language === 'fr'
                          ? '4 planches illustrées accessibles librement'
                          : '4 illustrated pages open to everyone'
                        : isUnlocked
                          ? language === 'fr'
                            ? 'Débloqué dans votre bibliothèque (Prototype N1)'
                            : 'Unlocked in your library (N1 Prototype)'
                          : language === 'fr'
                            ? 'Débloquez l’œuvre pour lire ce chapitre'
                            : 'Unlock this series to read this chapter'}
                    </span>
                  </div>
                </div>

                <div className="chapter-row-right" style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                  {ch.isFree ? (
                    <span className="chapter-badge-free">{t.freeChapterBadge}</span>
                  ) : isUnlocked ? (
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
                      style={{ minHeight: 38, padding: '0 14px', fontSize: 13 }}
                      onClick={() => onOpenReader(work, 1)}
                    >
                      {t.readNow}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ minHeight: 38, padding: '0 14px', fontSize: 13 }}
                      onClick={() => onOpenCheckout(work)}
                    >
                      {demoPricesByCurrency(work.price, 'XOF')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SIMILAR WORKS — aligned to the exact same .tc-container */}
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
                  language={language}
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
