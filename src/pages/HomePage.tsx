import { ArrowRight, BookOpen, ChevronRight, Link2, ShieldCheck, Sparkles } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { WorkCard } from '../components/WorkCard'
import type { Creator, Work } from '../data/catalogTypes'
import { formatChapterPrice, uiCopy, type Currency } from '../data/i18n'
import { CREATOR_PRICING_GRID, HOME_FAQ_ITEMS, HOME_LAUNCH_COPY } from '../data/marketingContent'
import { trackEvent } from '../lib/analytics'
import {
  chapterSalesPath,
  creatorPath,
  CREATORS_PATH,
  followInternalLink,
  genreClass,
  STUDIO_HOME_PATH,
  STUDIO_RULES_PATH,
  workPath,
} from '../lib/routing'

type HomePageProps = {
  works: Work[]
  creators: Creator[]
  unlockedIds: string[]
  unlockedChapterIds: string[]
  displayCurrency?: Currency
  onOpenWork: (work: Work) => void
  onOpenChapterSales: (work: Work, chapterNumber: number) => void
  onReadPreview: (work: Work) => void
  onOpenDiscover: (presetGenre?: string) => void
  onOpenCreators: () => void
  onOpenCreator: (name: string) => void
  onOpenPublish: () => void
  onOpenStudioRules: () => void
}

const GENRE_TILES = [
  { key: 'Action', color: '#CC361B' },
  { key: 'Fantasy', color: '#7C6AE6' },
  { key: 'Science-fiction', color: '#0E8AC0' },
  { key: 'Aventure', color: '#0F7659' },
  { key: 'Humour', color: '#C68600' },
  { key: 'Romance', color: '#C84B85' },
]

export function HomePage({
  works,
  creators,
  unlockedIds,
  unlockedChapterIds,
  displayCurrency,
  onOpenWork,
  onOpenChapterSales,
  onReadPreview,
  onOpenDiscover,
  onOpenCreators,
  onOpenCreator,
  onOpenPublish,
  onOpenStudioRules,
}: HomePageProps) {
  const t = uiCopy
  const featured = works.filter((w) => w.featured)
  const spotlightWorks = (featured.length > 0 ? featured : works).slice(0, 5)

  const [activeIndex, setActiveIndex] = useState(0)
  const safeActiveIndex = Math.min(activeIndex, Math.max(0, spotlightWorks.length - 1))
  const heroWork = spotlightWorks[safeActiveIndex] ?? works[0]

  const trendingWorks = works.slice(0, 5)
  const latestWorks = works.slice(5, 11)
  const spotlightCreators = creators
    .map((creator) => ({
      ...creator,
      count: works.filter((w) => w.creator === creator.name).length,
    }))
    .filter((creator) => creator.count > 0)
    .slice(0, 3)

  const heroFirstChapter = heroWork?.customChapters?.[0]
  const heroCh1Free = Boolean(
    heroWork &&
      (heroWork.price <= 0 ||
        (heroFirstChapter && (heroFirstChapter.isFree || heroFirstChapter.priceAmount <= 0))),
  )
  const heroCh1Owned = Boolean(
    heroFirstChapter && unlockedChapterIds.includes(heroFirstChapter.id),
  )
  const heroCh1HasPreview = Boolean(
    heroFirstChapter && !heroCh1Free && !heroCh1Owned && heroFirstChapter.freePreviewPages > 0,
  )
  const heroPrimaryLabel = !heroWork
    ? t.heroReadNow
    : heroWork.price <= 0 || heroCh1Owned
      ? t.heroReadNow
      : heroCh1Free
        ? 'Lire le Chapitre 1 gratuit'
        : heroCh1HasPreview
          ? 'Lire l’aperçu gratuit'
          : 'Découvrir le Chapitre 1'

  return (
    <>
      {/* 1. EDITORIAL SPOTLIGHT HERO (OR CLEAN COMMERCIAL LAUNCH HERO WHEN CATALOG IS FRESH) */}
      {heroWork ? (
        <section
          className="hero-spotlight"
          style={{ '--hero-accent': heroWork.accentHex ?? '#CC361B' } as CSSProperties}
        >
          <div className="tc-container">
            <div className="hero-grid">
              <div className="hero-copy">
                <span className="section-kicker">{t.heroKicker}</span>

                <div className="hero-badges">
                  <span className={genreClass(heroWork.genre)}>{heroWork.genre}</span>
                  {heroWork.price <= 0 && <span className="work-card-unlocked-badge">{t.freeBadge}</span>}
                </div>

                <h1 className="hero-title">{heroWork.title}</h1>
                <p className="hero-synopsis">{heroWork.longDescription}</p>

                <div className="hero-meta-row">
                  <span className="hero-meta-item">
                    {t.byWord} <strong>{heroWork.creator}</strong>
                  </span>
                  <span className="hero-meta-item">
                    <strong>{heroWork.chapters}</strong>{' '}
                    {heroWork.chapters === 1 ? t.chapterSingular : t.chaptersWord}
                  </span>
                  <strong className="hero-meta-price">
                    {heroWork.price <= 0
                      ? 'Gratuit'
                      : heroWork.hasMultiplePrices
                        ? `Dès ${formatChapterPrice(heroWork.startingPriceAmount ?? heroWork.price, heroWork.startingPriceCurrency ?? 'XOF', displayCurrency)}`
                        : `${formatChapterPrice(heroWork.startingPriceAmount ?? heroWork.price, heroWork.startingPriceCurrency ?? 'XOF', displayCurrency)} / ch.`}
                  </strong>
                </div>

                <div className="hero-ctas">
                  {!heroCh1Free && !heroCh1Owned && !heroCh1HasPreview && heroFirstChapter ? (
                    <a
                      href={chapterSalesPath(heroWork, heroFirstChapter.chapterNumber)}
                      className="btn-primary"
                      onClick={(e) =>
                        followInternalLink(e, () => onOpenChapterSales(heroWork, heroFirstChapter.chapterNumber))
                      }
                    >
                      <BookOpen size={17} aria-hidden="true" />
                      {heroPrimaryLabel}
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onReadPreview(heroWork)}
                    >
                      <BookOpen size={17} aria-hidden="true" />
                      {heroPrimaryLabel}
                    </button>
                  )}
                  <a
                    className="btn-secondary"
                    href={workPath(heroWork)}
                    onClick={(e) => followInternalLink(e, () => onOpenWork(heroWork))}
                  >
                    {t.heroViewWork}
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                </div>

                {spotlightWorks.length > 1 && (
                  <div className="hero-selector" role="region" aria-label={t.heroSelectSeries}>
                    <span className="hero-selector-label">
                      {t.heroSpotlightLabel} · {String(safeActiveIndex + 1).padStart(2, '0')} /{' '}
                      {String(spotlightWorks.length).padStart(2, '0')}
                    </span>
                    <div className="hero-thumbs">
                      {spotlightWorks.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`hero-thumb ${idx === safeActiveIndex ? 'is-active' : ''}`}
                          aria-label={item.title}
                          aria-pressed={idx === safeActiveIndex}
                          onClick={() => setActiveIndex(idx)}
                        >
                          <img
                            src={item.coverImage}
                            alt=""
                            width={132}
                            height={198}
                            fetchPriority={idx === safeActiveIndex ? undefined : 'low'}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="hero-stage">
                <a
                  href={workPath(heroWork)}
                  className="hero-cover-frame"
                  aria-label={heroWork.title}
                  onClick={(e) => followInternalLink(e, () => onOpenWork(heroWork))}
                >
                  <div className="hero-float-badge">
                    <span className={genreClass(heroWork.genre)}>{heroWork.genre}</span>
                  </div>
                  <img
                    src={heroWork.coverImage}
                    alt={heroWork.title}
                    width={720}
                    height={1080}
                    fetchPriority="high"
                  />
                  <div className="hero-cover-caption">
                    <div>
                      <strong>{heroWork.title}</strong>
                      <span>{heroWork.creator}</span>
                    </div>
                    <span className="hero-cover-index" aria-hidden="true">
                      N°{String(safeActiveIndex + 1).padStart(2, '0')}
                    </span>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="hero-spotlight home-launch-hero">
          <div className="tc-container">
            <div className="home-launch-grid">
              <div className="home-launch-copy">
                <span className="section-kicker">{HOME_LAUNCH_COPY.eyebrow}</span>
                <h1 className="hero-title">{HOME_LAUNCH_COPY.headline}</h1>
                <p className="hero-synopsis">{HOME_LAUNCH_COPY.subheadline}</p>
                <div className="hero-ctas">
                  <a
                    href={STUDIO_HOME_PATH}
                    className="btn-primary"
                    onClick={(e) => followInternalLink(e, onOpenPublish)}
                  >
                    <Sparkles size={17} aria-hidden="true" />
                    {HOME_LAUNCH_COPY.primaryCta}
                  </a>
                  <a
                    href={STUDIO_RULES_PATH}
                    className="btn-secondary"
                    onClick={(e) => followInternalLink(e, onOpenStudioRules)}
                  >
                    {HOME_LAUNCH_COPY.secondaryCta}
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                </div>
                <p className="hero-reassurance">{HOME_LAUNCH_COPY.reassurance}</p>
              </div>

              <div className="home-launch-pillars" aria-label="Fonctionnement de la vente par chapitre">
                <div className="home-launch-pillar">
                  <Link2 size={18} aria-hidden="true" />
                  <div>
                    <strong>{HOME_LAUNCH_COPY.pillars[0].title}</strong>
                    <span>{HOME_LAUNCH_COPY.pillars[0].body}</span>
                  </div>
                </div>
                <div className="home-launch-pillar">
                  <BookOpen size={18} aria-hidden="true" />
                  <div>
                    <strong>{HOME_LAUNCH_COPY.pillars[1].title}</strong>
                    <span>{HOME_LAUNCH_COPY.pillars[1].body}</span>
                  </div>
                </div>
                <div className="home-launch-pillar">
                  <ShieldCheck size={18} aria-hidden="true" />
                  <div>
                    <strong>{HOME_LAUNCH_COPY.pillars[2].title}</strong>
                    <span>{HOME_LAUNCH_COPY.pillars[2].body}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. EXPLORE BY GENRE STRIP */}
      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="section-header" style={{ marginBottom: 20 }}>
            <div>
              <h2>{t.genresHeading}</h2>
              <p>{t.genresSub}</p>
            </div>
          </div>

          <div className="genre-strip">
            {GENRE_TILES.map((tile) => {
              const count = works.filter((w) => w.genre === tile.key).length
              return (
                <a
                  key={tile.key}
                  href={`/decouvrir?genre=${encodeURIComponent(tile.key)}`}
                  className="format-tile"
                  style={{ '--tile-color': tile.color } as CSSProperties}
                  onClick={(e) => followInternalLink(e, () => onOpenDiscover(tile.key))}
                >
                  <div className="format-tile-copy">
                    <span className="format-tile-title">
                      <span className="format-tile-dot" aria-hidden="true" />
                      {tile.key}
                    </span>
                    <span className="format-tile-count">
                      {count > 0
                        ? `${count} ${count === 1 ? t.creatorWorkSingular : t.creatorWorksPlural}`
                        : 'Bientôt disponible'}
                    </span>
                  </div>
                  <ArrowRight size={19} className="format-tile-arrow" aria-hidden="true" />
                </a>
              )
            })}
          </div>
        </div>
      </section>

      {/* 3. TRENDING TOP 5 (RENDERED WHEN PUBLISHED WORKS EXIST) */}
      {trendingWorks.length > 0 && (
        <section className="tc-section">
          <div className="tc-container">
            <div className="section-header">
              <div>
                <span className="section-kicker">{t.trendingKicker}</span>
                <h2>{t.trendingTitle}</h2>
                <p>{t.trendingSub}</p>
              </div>
              <a
                className="section-link"
                href="/decouvrir"
                onClick={(e) => followInternalLink(e, () => onOpenDiscover())}
              >
                {t.seeFullCatalog}
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>

            <div className="work-grid">
              {trendingWorks.map((work, idx) => (
                <WorkCard
                  key={work.id}
                  work={work}
                  rank={idx + 1}
                  unlocked={unlockedIds.includes(work.id)}
                  unlockedChapterIds={unlockedChapterIds}
                  displayCurrency={displayCurrency}
                  eager
                  onOpen={onOpenWork}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. LATEST ILLUSTRATED RELEASES */}
      {latestWorks.length > 0 && (
        <section className="tc-section tc-section--alt">
          <div className="tc-container">
            <div className="section-header">
              <div>
                <span className="section-kicker">{t.latestKicker}</span>
                <h2>{t.latestTitle}</h2>
                <p>{t.latestSub}</p>
              </div>
              <a
                className="section-link"
                href="/decouvrir"
                onClick={(e) => followInternalLink(e, () => onOpenDiscover())}
              >
                {t.seeFullCatalog}
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>

            <div className="work-grid work-grid--6">
              {latestWorks.map((work) => (
                <WorkCard
                  key={work.id}
                  work={work}
                  unlocked={unlockedIds.includes(work.id)}
                  unlockedChapterIds={unlockedChapterIds}
                  displayCurrency={displayCurrency}
                  eager
                  onOpen={onOpenWork}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. CREATORS PREVIEW */}
      {spotlightCreators.length > 0 && (
        <section className="tc-section">
          <div className="tc-container">
            <div className="section-header">
              <div>
                <span className="section-kicker">{t.creatorsKicker}</span>
                <h2>{t.creatorsTitle}</h2>
                <p>{t.creatorsSub}</p>
              </div>
              <a
                className="section-link"
                href={CREATORS_PATH}
                onClick={(e) => followInternalLink(e, onOpenCreators)}
              >
                {t.seeAllCreators}
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>

            <div className="creator-spotlight-grid">
              {spotlightCreators.map((creator) => (
                <a
                  key={creator.id}
                  className="creator-spotlight-card"
                  href={creatorPath(creator.name)}
                  onClick={(e) => followInternalLink(e, () => onOpenCreator(creator.name))}
                >
                  <span className="creator-avatar" aria-hidden="true">
                    <img src={creator.avatarArt} alt="" width={112} height={112} loading="lazy" />
                  </span>
                  <span className="creator-spotlight-copy">
                    <strong>{creator.name}</strong>
                    <p className="creator-spotlight-bio">{creator.bio}</p>
                    <span className="creator-spotlight-count">
                      {creator.count} {creator.count === 1 ? t.creatorWorkSingular : t.creatorWorksPlural}
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5b. CREATOR COMMISSION & PAYOUT TRANSPARENCY */}
      <section className="tc-section tc-section--compact tc-section--deferred" aria-labelledby="home-pricing-heading">
        <div className="tc-container">
          <div className="section-header" style={{ marginBottom: 20 }}>
            <div>
              <span className="section-kicker">{CREATOR_PRICING_GRID.kicker}</span>
              <h2 id="home-pricing-heading">{CREATOR_PRICING_GRID.title}</h2>
              <p>{CREATOR_PRICING_GRID.subtitle}</p>
            </div>
            <a
              className="section-link"
              href={STUDIO_RULES_PATH}
              onClick={(e) => followInternalLink(e, onOpenStudioRules)}
            >
              Voir toutes les conditions
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>

          <div className="pricing-transparency-strip">
            {CREATOR_PRICING_GRID.cards.map((card) => (
              <article key={card.label} className="pricing-transparency-card">
                <strong className="pricing-transparency-value">{card.value}</strong>
                <span className="pricing-transparency-label">{card.label}</span>
                <p>{card.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. BLUF FAQ (COLD-TRAFFIC OBJECTIONS & AEO/GEO) */}
      <section className="tc-section tc-section--alt tc-section--deferred" aria-labelledby="home-faq-heading">
        <div className="tc-container">
          <div className="section-header" style={{ marginBottom: 24 }}>
            <div>
              <span className="section-kicker">{HOME_LAUNCH_COPY.faqKicker}</span>
              <h2 id="home-faq-heading">{HOME_LAUNCH_COPY.faqTitle}</h2>
              <p>{HOME_LAUNCH_COPY.faqSub}</p>
            </div>
          </div>

          <div className="faq-accordion">
            {HOME_FAQ_ITEMS.map((item) => (
              <details
                key={item.id}
                className="faq-item"
                onToggle={(e) => {
                  if (e.currentTarget.open) {
                    trackEvent('faq_toggle', { faq_id: item.id, page: 'home' })
                  }
                }}
              >
                <summary className="faq-summary">
                  <ChevronRight size={17} className="faq-chevron" aria-hidden="true" />
                  <span>{item.question}</span>
                </summary>
                <div className="faq-answer">
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CREATOR CALLOUT */}
      <section className="tc-section tc-section--bottom-callout tc-section--deferred">
        <div className="tc-container">
          <div className="publish-callout">
            <div className="publish-callout-top">
              <div>
                <span className="section-kicker">{t.publishBannerKicker}</span>
                <h2>{t.publishBannerTitle}</h2>
                <p className="publish-callout-sub">{t.publishBannerSub}</p>
              </div>
              <div className="publish-callout-actions">
                <a
                  href={STUDIO_HOME_PATH}
                  className="btn-gold"
                  onClick={(e) => followInternalLink(e, onOpenPublish)}
                >
                  <Sparkles size={17} aria-hidden="true" />
                  {t.publishCta}
                </a>
                <a
                  href={STUDIO_RULES_PATH}
                  className="btn-secondary"
                  onClick={(e) => followInternalLink(e, onOpenStudioRules)}
                >
                  Lire le guide créateurs
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
