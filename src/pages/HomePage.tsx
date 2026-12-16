import { ArrowRight, BookOpen, Flame, Sparkles } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { WorkCard } from '../components/WorkCard'
import { demoCreators, HERO_SPOTLIGHT_IDS, type Work } from '../data/demoWorks'
import { formatLabels, formatWorkPrice, genreLabels, uiCopy, type Language } from '../data/i18n'
import { creatorPath, followInternalLink, formatClass, workPath } from '../lib/routing'

type HomePageProps = {
  works: Work[]
  language: Language
  unlockedIds: string[]
  onOpenWork: (work: Work) => void
  onReadPreview: (work: Work) => void
  onOpenDiscover: (presetFormat?: string) => void
  onOpenCreator: (name: string) => void
  onOpenPublish: () => void
}

const FORMAT_TILES = [
  { key: 'Scans', color: '#FF5336' },
  { key: 'Manhua', color: '#1ED2A0' },
  { key: 'Comics', color: '#9280FF' },
  { key: 'One-Shot', color: '#F5B82E' },
]

export function HomePage({
  works,
  language,
  unlockedIds,
  onOpenWork,
  onReadPreview,
  onOpenDiscover,
  onOpenCreator,
  onOpenPublish,
}: HomePageProps) {
  const t = uiCopy[language]
  const spotlightWorks = HERO_SPOTLIGHT_IDS
    .map((id) => works.find((w) => w.id === id))
    .filter((w): w is Work => Boolean(w))

  const [activeIndex, setActiveIndex] = useState(0)
  const heroWork = spotlightWorks[activeIndex] ?? works[0]

  const trendingWorks = works.slice(0, 5)
  const latestWorks = works.slice(5, 11)
  const spotlightCreators = demoCreators.slice(0, 6).map((creator) => ({
    ...creator,
    count: works.filter((w) => w.creator === creator.name).length,
  }))

  const heroIsFreeOrUnlocked = heroWork && (heroWork.price <= 0 || unlockedIds.includes(heroWork.id))

  return (
    <>
      {/* 1. CINEMA SPOTLIGHT HERO */}
      {heroWork && (
        <section
          className="hero-spotlight"
          style={{ '--hero-accent': heroWork.accentHex ?? '#FF5336' } as CSSProperties}
        >
          <div className="hero-backdrop" aria-hidden="true">
            <img
              className="hero-backdrop-img"
              src={heroWork.coverImage}
              alt=""
              width={720}
              height={1080}
            />
            <div className="hero-backdrop-overlay" />
          </div>

          <div className="tc-container">
            <div className="hero-grid">
              <div className="hero-copy">
                <span className="section-kicker">{t.heroKicker}</span>

                <div className="hero-badges">
                  <span className={formatClass(heroWork.format)}>
                    {formatLabels[language][heroWork.format] ?? heroWork.format}
                  </span>
                  <span className="hero-genre-pill">
                    {genreLabels[language][heroWork.genre] ?? heroWork.genre}
                  </span>
                  {heroWork.is_demo && <span className="demo-stamp">{t.demoTag}</span>}
                </div>

                <h1 className="hero-title">{heroWork.title}</h1>
                <p className="hero-synopsis">
                  {language === 'en' ? heroWork.longDescriptionEn ?? heroWork.longDescription : heroWork.longDescription}
                </p>

                <div className="hero-meta-row">
                  <span>
                    {t.byWord} <strong>{heroWork.creator}</strong>
                  </span>
                  <span>·</span>
                  <span>
                    <strong>{heroWork.chapters}</strong>{' '}
                    {heroWork.chapters === 1 ? t.chapterSingular : t.chaptersWord}
                  </span>
                  <span>·</span>
                  <strong className="hero-meta-price">
                    {formatWorkPrice(heroWork.price, language)}
                  </strong>
                </div>

                <div className="hero-ctas">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => onReadPreview(heroWork)}
                  >
                    <BookOpen size={17} aria-hidden="true" />
                    {heroIsFreeOrUnlocked ? t.heroReadNow : t.heroReadPreview}
                  </button>
                  <a
                    className="btn-secondary"
                    href={workPath(heroWork)}
                    onClick={(e) => followInternalLink(e, () => onOpenWork(heroWork))}
                  >
                    {t.heroViewWork}
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                </div>

                <div className="hero-selector" role="region" aria-label={t.heroSelectSeries}>
                  <span className="hero-selector-label">{t.heroSpotlightLabel}</span>
                  <div className="hero-thumbs">
                    {spotlightWorks.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`hero-thumb ${idx === activeIndex ? 'is-active' : ''}`}
                        aria-label={item.title}
                        aria-pressed={idx === activeIndex}
                        onClick={() => setActiveIndex(idx)}
                      >
                        <img
                          src={item.coverImage}
                          alt=""
                          width={132}
                          height={198}
                          fetchPriority={idx === activeIndex ? undefined : 'low'}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="hero-stage">
                <a
                  href={workPath(heroWork)}
                  className="hero-cover-frame"
                  aria-label={heroWork.title}
                  onClick={(e) => followInternalLink(e, () => onOpenWork(heroWork))}
                >
                  <div className="hero-float-badge">
                    <span className={formatClass(heroWork.format)}>
                      {formatLabels[language][heroWork.format] ?? heroWork.format}
                    </span>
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
                    <Flame size={20} style={{ color: '#F5B82E', flexShrink: 0 }} aria-hidden="true" />
                  </div>
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. EXPLORE BY FORMAT STRIP */}
      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="section-header" style={{ marginBottom: 20 }}>
            <div>
              <h2>{t.formatsHeading}</h2>
              <p>{t.formatsSub}</p>
            </div>
          </div>

          <div className="format-strip">
            {FORMAT_TILES.map((tile) => {
              const count = works.filter((w) => w.format === tile.key).length
              return (
                <a
                  key={tile.key}
                  href={`/decouvrir?format=${encodeURIComponent(tile.key)}`}
                  className="format-tile"
                  style={{ '--tile-color': tile.color } as CSSProperties}
                  onClick={(e) => followInternalLink(e, () => onOpenDiscover(tile.key))}
                >
                  <div>
                    <span className="format-tile-title">
                      {formatLabels[language][tile.key] ?? tile.key}
                    </span>
                    <span className="format-tile-count">
                      {count} {count === 1 ? t.creatorWorkSingular : t.creatorWorksPlural}
                    </span>
                  </div>
                  <ArrowRight size={19} className="format-tile-arrow" aria-hidden="true" />
                </a>
              )
            })}
          </div>
        </div>
      </section>

      {/* 3. TRENDING TOP 5 */}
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
                language={language}
                rank={idx + 1}
                unlocked={unlockedIds.includes(work.id)}
                eager
                onOpen={onOpenWork}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. LATEST ILLUSTRATED RELEASES */}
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
                language={language}
                unlocked={unlockedIds.includes(work.id)}
                eager
                onOpen={onOpenWork}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 5. CREATORS SPOTLIGHT — sober, zero screaming country banner */}
      <section className="tc-section" id="creators">
        <div className="tc-container">
          <div className="section-header">
            <div>
              <span className="section-kicker">{t.creatorsKicker}</span>
              <h2>{t.creatorsTitle}</h2>
              <p>{t.creatorsSub}</p>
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
                  <p className="creator-spotlight-bio">
                    {language === 'fr' ? creator.bio : creator.bioEn}
                  </p>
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

      {/* 6. CREATOR CALLOUT — clean, zero premature payment method strip */}
      <section className="tc-section tc-section--bottom-callout">
        <div className="tc-container">
          <div className="publish-callout">
            <div className="publish-callout-top">
              <div>
                <span className="section-kicker">{t.publishBannerKicker}</span>
                <h2>{t.publishBannerTitle}</h2>
                <p className="publish-callout-sub">{t.publishBannerSub}</p>
              </div>
              <a
                href="/publier"
                className="btn-gold"
                onClick={(e) => followInternalLink(e, onOpenPublish)}
              >
                <Sparkles size={17} aria-hidden="true" />
                {t.publishCta}
              </a>
            </div>

            <div className="publish-steps">
              <article className="publish-step">
                <span className="publish-step-num">01</span>
                <h3>{t.publishStep1Title}</h3>
                <p>{t.publishStep1Body}</p>
              </article>
              <article className="publish-step">
                <span className="publish-step-num">02</span>
                <h3>{t.publishStep2Title}</h3>
                <p>{t.publishStep2Body}</p>
              </article>
              <article className="publish-step">
                <span className="publish-step-num">03</span>
                <h3>{t.publishStep3Title}</h3>
                <p>{t.publishStep3Body}</p>
              </article>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
