import { ArrowLeft, UserCheck, UserPlus } from 'lucide-react'
import { WorkCard } from '../components/WorkCard'
import { demoCreators, type Work } from '../data/demoWorks'
import { countryLabels, uiCopy, type Language } from '../data/i18n'
import { followInternalLink } from '../lib/routing'

type CreatorProfilePageProps = {
  creatorName: string
  works: Work[]
  language: Language
  isFollowing: boolean
  unlockedIds: string[]
  onToggleFollow: (name: string) => void
  onBackCatalog: () => void
  onOpenWork: (work: Work) => void
}

export function CreatorProfilePage({
  creatorName,
  works,
  language,
  isFollowing,
  unlockedIds,
  onToggleFollow,
  onBackCatalog,
  onOpenWork,
}: CreatorProfilePageProps) {
  const t = uiCopy[language]
  const creator = demoCreators.find((c) => c.name === creatorName)
  const creatorWorks = works.filter((w) => w.creator === creatorName)
  const country = creator?.country ?? creatorWorks[0]?.country ?? 'Bénin'

  return (
    <div style={{ paddingBottom: 72 }}>
      <section className="creator-banner">
        <div className="tc-container">
          <a
            href="/decouvrir"
            className="back-link"
            onClick={(e) => followInternalLink(e, onBackCatalog)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {t.backCatalog}
          </a>

          <div className="creator-banner-row">
            <div className="creator-banner-identity">
              <span className="creator-avatar creator-avatar--lg" aria-hidden="true">
                {creator?.avatarArt ? (
                  <img src={creator.avatarArt} alt="" width={168} height={168} />
                ) : (
                  creatorName.slice(0, 1)
                )}
              </span>

              <div>
                <div className="hero-badges" style={{ marginBottom: 6 }}>
                  <span className="section-kicker">{t.creatorProfileKicker}</span>
                  <span className="hero-country-pill">
                    {countryLabels[language][country] ?? country}
                  </span>
                </div>
                <h1>{creatorName}</h1>
                {creator && (
                  <p style={{ margin: '6px 0 0', maxWidth: 560, color: 'var(--ink-soft)' }}>
                    {language === 'fr' ? creator.bio : creator.bioEn}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              className={isFollowing ? 'btn-secondary' : 'btn-primary'}
              aria-pressed={isFollowing}
              onClick={() => onToggleFollow(creatorName)}
            >
              {isFollowing ? <UserCheck size={17} aria-hidden="true" /> : <UserPlus size={17} aria-hidden="true" />}
              {isFollowing ? t.creatorFollowing : t.creatorFollow}
            </button>
          </div>
        </div>
      </section>

      <section className="tc-section">
        <div className="tc-container">
          <div className="section-header" style={{ marginBottom: 24 }}>
            <div>
              <h2>
                {t.creatorWorksHeading} ({creatorWorks.length})
              </h2>
            </div>
          </div>

          <div className="work-grid work-grid--4">
            {creatorWorks.map((work) => (
              <WorkCard
                key={work.id}
                work={work}
                language={language}
                unlocked={unlockedIds.includes(work.id)}
                onOpen={onOpenWork}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
