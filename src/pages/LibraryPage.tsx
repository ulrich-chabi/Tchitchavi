import { ArrowRight, BookOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import { WorkCard } from '../components/WorkCard'
import type { Creator, Work } from '../data/demoWorks'
import { uiCopy } from '../data/i18n'
import { creatorPath, followInternalLink, replaceCurrentQuery, workPath } from '../lib/routing'
import type { ReadingProgressEntry } from '../state/useLibraryState'

type LibraryTab = 'continue' | 'unlocked' | 'favorites' | 'following'

const TAB_TO_SLUG: Record<LibraryTab, string> = {
  continue: 'en-cours',
  unlocked: 'debloques',
  favorites: 'favoris',
  following: 'suivis',
}

function readInitialLibraryTab(): LibraryTab {
  const raw = new URLSearchParams(window.location.search).get('onglet')
  if (raw === 'en-cours') return 'continue'
  if (raw === 'debloques') return 'unlocked'
  if (raw === 'suivis') return 'following'
  return 'favorites'
}

type LibraryPageProps = {
  works: Work[]
  creators: Creator[]
  isSignedIn: boolean
  favoriteIds: string[]
  unlockedIds: string[]
  followedCreators: string[]
  progressByWork: Record<string, ReadingProgressEntry>
  onOpenWork: (work: Work) => void
  onResumeWork: (work: Work, page: number, chapterIndex: number) => void
  onOpenCreator: (name: string) => void
  onGoDiscover: () => void
}

export function LibraryPage({
  works,
  creators,
  isSignedIn,
  favoriteIds,
  unlockedIds,
  followedCreators,
  progressByWork,
  onOpenWork,
  onResumeWork,
  onOpenCreator,
  onGoDiscover,
}: LibraryPageProps) {
  const t = uiCopy
  const [tab, setTab] = useState<LibraryTab>(readInitialLibraryTab)

  useEffect(() => {
    const params = new URLSearchParams()
    if (tab !== 'favorites') params.set('onglet', TAB_TO_SLUG[tab])
    replaceCurrentQuery(params)
  }, [tab])

  const continueItems = Object.entries(progressByWork)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
    .map(([workId, entry]) => ({ work: works.find((w) => w.id === workId), entry }))
    .filter((item): item is { work: Work; entry: ReadingProgressEntry } => Boolean(item.work))

  const unlockedWorks = unlockedIds
    .map((id) => works.find((w) => w.id === id))
    .filter((w): w is Work => Boolean(w))

  const favoriteWorks = favoriteIds
    .map((id) => works.find((w) => w.id === id))
    .filter((w): w is Work => Boolean(w))

  const creatorItems = followedCreators.map((name) => {
    const found = creators.find((c) => c.name === name)
    const count = works.filter((w) => w.creator === name).length
    return {
      name,
      bio: found?.bio ?? '',
      avatarArt: found?.avatarArt,
      count,
    }
  })

  return (
    <div style={{ paddingBottom: 72 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <h1>{t.libraryTitle}</h1>
          <p>{t.librarySub}</p>
          {!isSignedIn && (
            <div className="tc-dialog-notice" style={{ marginTop: 16, maxWidth: 680 }}>
              {t.libraryDemoNotice}
            </div>
          )}
        </div>
      </section>

      <div className="tc-container">
        <div className="tab-bar" role="tablist" aria-label={t.libraryTitle}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'continue'}
            className={`tab-btn ${tab === 'continue' ? 'is-active' : ''}`}
            onClick={() => setTab('continue')}
          >
            {t.libraryTabContinue} ({continueItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'unlocked'}
            className={`tab-btn ${tab === 'unlocked' ? 'is-active' : ''}`}
            onClick={() => setTab('unlocked')}
          >
            {t.libraryTabUnlocked} ({unlockedWorks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'favorites'}
            className={`tab-btn ${tab === 'favorites' ? 'is-active' : ''}`}
            onClick={() => setTab('favorites')}
          >
            {t.libraryTabFavorites} ({favoriteWorks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'following'}
            className={`tab-btn ${tab === 'following' ? 'is-active' : ''}`}
            onClick={() => setTab('following')}
          >
            {t.libraryTabFollowing} ({creatorItems.length})
          </button>
        </div>

        {tab === 'continue' &&
          (continueItems.length === 0 ? (
            <div className="empty-card">
              <p>{t.libraryEmptyContinue}</p>
              <button type="button" className="btn-primary" onClick={onGoDiscover}>
                {t.libraryExploreBtn}
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {continueItems.map(({ work, entry }) => {
                const pct = Math.min(100, Math.round((entry.page / Math.max(entry.totalPages, 1)) * 100))
                return (
                  <div key={work.id} className="progress-card">
                    <a
                      href={workPath(work)}
                      className="progress-card-thumb"
                      aria-label={work.title}
                      onClick={(e) => followInternalLink(e, () => onOpenWork(work))}
                    >
                      <img src={work.coverImage} alt="" width={136} height={204} />
                    </a>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <a
                        href={workPath(work)}
                        className="progress-card-title"
                        style={{ textDecoration: 'none' }}
                        onClick={(e) => followInternalLink(e, () => onOpenWork(work))}
                      >
                        {work.title}
                      </a>
                      <span className="progress-card-meta">
                        {work.creator} · Ch. {entry.chapter} · Page {entry.page} / {entry.totalPages}
                      </span>
                      <div className="progress-bar-track">
                        <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-primary progress-card-cta"
                      onClick={() => onResumeWork(work, entry.page, Math.max(0, entry.chapter - 1))}
                    >
                      <BookOpen size={16} aria-hidden="true" />
                      {t.resumeAtPage} {entry.page}
                    </button>
                  </div>
                )
              })}
            </div>
          ))}

        {tab === 'unlocked' &&
          (unlockedWorks.length === 0 ? (
            <div className="empty-card">
              <p>{t.libraryEmptyUnlocked}</p>
              <button type="button" className="btn-primary" onClick={onGoDiscover}>
                {t.libraryExploreBtn}
              </button>
            </div>
          ) : (
            <div className="work-grid work-grid--4">
              {unlockedWorks.map((work) => (
                <WorkCard key={work.id} work={work} unlocked eager onOpen={onOpenWork} />
              ))}
            </div>
          ))}

        {tab === 'favorites' &&
          (favoriteWorks.length === 0 ? (
            <div className="empty-card">
              <p>{t.libraryEmptyFavorites}</p>
              <button type="button" className="btn-primary" onClick={onGoDiscover}>
                {t.libraryExploreBtn}
              </button>
            </div>
          ) : (
            <div className="work-grid work-grid--4">
              {favoriteWorks.map((work) => (
                <WorkCard
                  key={work.id}
                  work={work}
                  unlocked={unlockedIds.includes(work.id)}
                  eager
                  onOpen={onOpenWork}
                />
              ))}
            </div>
          ))}

        {tab === 'following' &&
          (creatorItems.length === 0 ? (
            <div className="empty-card">
              <p>{t.libraryEmptyFollowing}</p>
              <button type="button" className="btn-primary" onClick={onGoDiscover}>
                {t.libraryExploreBtn}
              </button>
            </div>
          ) : (
            <div className="creator-spotlight-grid">
              {creatorItems.map((creator) => (
                <a
                  key={creator.name}
                  className="creator-spotlight-card"
                  href={creatorPath(creator.name)}
                  onClick={(e) => followInternalLink(e, () => onOpenCreator(creator.name))}
                >
                  <span className="creator-avatar" aria-hidden="true">
                    {creator.avatarArt ? (
                      <img src={creator.avatarArt} alt="" width={112} height={112} />
                    ) : (
                      creator.name.slice(0, 1)
                    )}
                  </span>
                  <span className="creator-spotlight-copy">
                    <strong>{creator.name}</strong>
                    {creator.bio && <p className="creator-spotlight-bio">{creator.bio}</p>}
                    <span className="creator-spotlight-count">
                      {creator.count} {creator.count === 1 ? t.creatorWorkSingular : t.creatorWorksPlural}
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </span>
                </a>
              ))}
            </div>
          ))}
      </div>
    </div>
  )
}
