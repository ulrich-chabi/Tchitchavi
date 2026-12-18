import { ArrowLeft, MapPin, UserCheck, UserPlus } from 'lucide-react'
import { WorkCard } from '../components/WorkCard'
import { demoCreators, type Work } from '../data/demoWorks'
import { uiCopy } from '../data/i18n'
import { CREATORS_PATH, followInternalLink } from '../lib/routing'

type CreatorProfilePageProps = {
  creatorName: string
  works: Work[]
  isFollowing: boolean
  unlockedIds: string[]
  onToggleFollow: (name: string) => void
  onBackCreators: () => void
  onOpenWork: (work: Work) => void
}

export function CreatorProfilePage({
  creatorName,
  works,
  isFollowing,
  unlockedIds,
  onToggleFollow,
  onBackCreators,
  onOpenWork,
}: CreatorProfilePageProps) {
  const t = uiCopy
  const creator = demoCreators.find((c) => c.name === creatorName)
  const creatorWorks = works.filter((w) => w.creator === creatorName)

  return (
    <div style={{ paddingBottom: 72 }}>
      <section className="creator-banner">
        <div className="tc-container">
          <a
            href={CREATORS_PATH}
            className="back-link"
            onClick={(e) => followInternalLink(e, onBackCreators)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {t.backCreators}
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
                <span className="section-kicker">{t.creatorProfileKicker}</span>
                <h1>{creatorName}</h1>
                {creator && (
                  <p className="creator-location-line">
                    <MapPin size={14} aria-hidden="true" />
                    <span>
                      {creator.city}, {creator.country}
                    </span>
                  </p>
                )}
                {creator && (
                  <p style={{ margin: '8px 0 0', maxWidth: 560, color: 'var(--ink-soft)' }}>
                    {creator.bio}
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
                unlocked={unlockedIds.includes(work.id)}
                eager
                onOpen={onOpenWork}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
